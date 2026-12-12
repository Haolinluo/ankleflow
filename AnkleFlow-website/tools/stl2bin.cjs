// Convert the v7.2 prototype STLs (assembly coordinates, mm) into one compact file for the site's 3D viewer.
// Output: model/v72.json = bounds, per-part offsets and material, and `data`: base64 of
//         [Uint16 quantised xyz for all parts][Uint16 local indices for all parts].
// Usage: node tools/stl2bin.cjs <stl root> <out dir>
const fs = require('fs'), path = require('path');
const [root, out] = process.argv.slice(2);
const MAT = n => /^T_/.test(n) ? 'rubber'
  : /拉钮|快拆扳手|锁紧钮/.test(n) ? 'volt'
  : /脚板|分度板|电机座|PF轴承座|PF轴承压圈|电机安装环|PF过渡环|INV轴承压块|PF限位块|滚轮|齿条/.test(n) ? 'alu'
  : /撑腿/.test(n) ? 'steel'
  : /INV输出盘/.test(n) ? 'disc'
  : /鞋托|跟杯/.test(n) ? 'cup'
  : /摇篮侧扇|减重腔盖/.test(n) ? 'carbon'
  : 'shell';
const files = ['stl_PA12', 'stl_TPU'].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.stl')).sort().map(f => path.join(root, d, f)));
const parts = files.map(f => {
  const b = fs.readFileSync(f), n = b.readUInt32LE(80), tri = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) tri[i * 9 + k] = b.readFloatLE(84 + i * 50 + 12 + k * 4);
  return { name: path.basename(f, '.stl'), tri };
});
const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
for (const p of parts) for (let i = 0; i < p.tri.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k], p.tri[i]); hi[k] = Math.max(hi[k], p.tri[i]); }
const S = hi.map((h, k) => (h - lo[k]) / 65535);
const pos = [], idx = [], meta = [];
for (const p of parts) {
  const map = new Map(), v = [], ix = [];
  for (let i = 0; i < p.tri.length; i += 3) {
    const q = [0, 1, 2].map(k => Math.round((p.tri[i + k] - lo[k]) / S[k])), key = q.join(',');
    let j = map.get(key); if (j === undefined) { j = v.length / 3; map.set(key, j); v.push(...q); }
    ix.push(j);
  }
  // drop triangles collapsed by quantisation
  const keep = [];
  for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  if (v.length / 3 > 65535) throw new Error(p.name + ' has too many vertices');
  meta.push({ name: p.name, mat: MAT(p.name), v0: pos.length / 3, vn: v.length / 3, i0: idx.length, in: keep.length });
  for (const x of v) pos.push(x); for (const x of keep) idx.push(x);
}
const buf = Buffer.alloc(pos.length * 2 + idx.length * 2);
pos.forEach((x, i) => buf.writeUInt16LE(x, i * 2));
idx.forEach((x, i) => buf.writeUInt16LE(x, pos.length * 2 + i * 2));
// one JSON file (the artifact host serves .json, not .bin): geometry as base64
fs.writeFileSync(path.join(out, 'v72.json'), JSON.stringify({ lo, hi, nv: pos.length / 3, ni: idx.length, parts: meta, data: buf.toString('base64') }));
console.log('verts', pos.length / 3, 'tris', idx.length / 3, 'bytes', buf.length);
const c = {}; meta.forEach(m => c[m.mat] = (c[m.mat] || []).concat(m.name)); console.log(c);
