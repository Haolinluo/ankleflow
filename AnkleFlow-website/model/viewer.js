/* AnkleFlow v7.2 3D viewer: plain WebGL2, no library.
   mountViewer(canvas, {src:'model/v72', onLoad}) -> {setAngle(deg), destroy()}
   Model coords (mm, from Fusion): ankle (PF axis) at x=0,z=230, axis along y; the 0° rocker face is the plane x=-179. */
(function () {
  const ANK = [0, -44, 230], R = 179;
  const MATS = {
    shell: [0.016, 0.017, 0.018, 0.35], carbon: [0.045, 0.048, 0.052, 0.6], alu: [0.42, 0.44, 0.46, 0.9],
    steel: [0.16, 0.17, 0.18, 0.8], disc: [0.09, 0.095, 0.10, 0.7], cup: [0.025, 0.026, 0.028, 0.3],
    volt: [0.60, 0.88, 0.045, 0.5], rubber: [0.006, 0.006, 0.006, 0.1], calf: [0.60, 0.40, 0.25, 0.15]
  };
  const VS = `#version 300 es
in vec3 a;uniform vec3 lo,hi,ank;uniform float c,s;uniform mat4 vp;out vec3 w;
void main(){vec3 m=lo+a*(hi-lo)-ank;float x=m.x*c+m.z*s,z=-m.x*s+m.z*c;w=vec3(z,x+${R}.,m.y);gl_Position=vp*vec4(w,1.);}`;
  const FS = `#version 300 es
precision highp float;in vec3 w;uniform vec4 col;uniform vec3 eye;out vec4 o;
void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));vec3 v=normalize(eye-w);if(dot(n,v)<0.)n=-n;
vec3 L1=normalize(vec3(-.5,.9,.6)),L2=normalize(vec3(.7,.3,-.5));
float d=max(dot(n,L1),0.)*.85+max(dot(n,L2),0.)*.3;float hemi=.32+.18*n.y;
float sp=pow(max(dot(reflect(-L1,n),v),0.),24.)*col.a*.55;float rim=pow(1.-max(dot(n,v),0.),3.)*.18;
vec3 c=col.rgb*(hemi+d)+sp+rim;o=vec4(pow(c,vec3(1./2.2)),1.);}`;
  const GVS = `#version 300 es
in vec2 a;uniform mat4 vp;uniform vec3 ctr;uniform vec2 rad;out vec2 q;
void main(){q=a;gl_Position=vp*vec4(ctr.x+a.x*rad.x,0.,ctr.z+a.y*rad.y,1.);}`;
  const GFS = `#version 300 es
precision highp float;in vec2 q;uniform float k;out vec4 o;void main(){float r=length(q);o=vec4(0.,0.,0.,k*smoothstep(1.,.15,r));}`;

  function prog(gl, v, f) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p); const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
    return { p, u };
  }
  const persp = (f, a, n, z) => { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]; };
  function look(e, t) {
    const z = norm(sub(e, t)), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  }
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };

  window.mountViewer = function (cv, opt) {
    const gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
    if (!gl) { opt.onError && opt.onError('webgl2'); return null; }
    const P = prog(gl, VS, FS), G = prog(gl, GVS, GFS);
    const calf = (() => { const N = 40, v = [], ix = [], z0 = 245, z1 = 600, cx = 8, cy = -44;
      for (let j = 0; j <= 1; j++) for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, r = j ? 60 : 47; v.push(cx + r * Math.cos(a), cy + r * Math.sin(a), j ? z1 : z0); }
      for (let i = 0; i < N; i++) { const a = i, b = (i + 1) % N; ix.push(a, b, N + a, b, N + b, N + a); }
      v.push(cx, cy, z0, cx, cy, z1); for (let i = 0; i < N; i++) ix.push(2 * N, (i + 1) % N, i, 2 * N + 1, N + i, N + (i + 1) % N);
      return { v: new Float32Array(v), i: new Uint16Array(ix) }; })();
    let cvb, cib;
    let meta = null, vbo, ibo, gbo, phi = 30, target = 30, yaw = +(opt.yaw ?? -0.62), pitch = 0.32, dist = 1380, auto = !matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0, dirty = true, alive = true, visible = true;
    const draw = () => {
      raf = 0; if (!meta || !alive) return;
      const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (Math.abs(target - phi) > .05) { phi += (target - phi) * .12; dirty = true; } else phi = target;
      if (auto && visible) { yaw += .0035; dirty = true; }
      if (!dirty) return; dirty = false;
      const ph = phi * Math.PI / 180, c = Math.cos(ph), s = Math.sin(ph);
      const tgt = [30 * c - 40 * s, 175 + 70 * s, -44], eye = [tgt[0] + dist * Math.cos(pitch) * Math.sin(yaw), tgt[1] + dist * Math.sin(pitch), tgt[2] + dist * Math.cos(pitch) * Math.cos(yaw)];
      const vp = mul(persp(.6, W / H, 50, 5000), look(eye, tgt));
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // soft contact shadow
      gl.useProgram(G.p); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
      gl.bindBuffer(gl.ARRAY_BUFFER, gbo); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(G.u.vp, false, vp); gl.uniform3f(G.u.ctr, 90 * c - 60 * s, 0, -44); gl.uniform2f(G.u.rad, 330, 200); gl.uniform1f(G.u.k, .42);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.vp, false, vp); gl.uniform3fv(P.u.lo, meta.lo); gl.uniform3fv(P.u.hi, meta.hi); gl.uniform3fv(P.u.ank, ANK);
      gl.uniform1f(P.u.c, c); gl.uniform1f(P.u.s, s); gl.uniform3fv(P.u.eye, eye);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      for (const p of meta.parts) {
        gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 0, p.v0 * 6);
        gl.uniform4fv(P.u.col, MATS[p.mat]);
        gl.drawElements(gl.TRIANGLES, p.in, gl.UNSIGNED_SHORT, (meta.nv * 3 + p.i0) * 2);
      }
      if (opt.calf !== false) {
        gl.uniform3f(P.u.lo, 0, 0, 0); gl.uniform3f(P.u.hi, 1, 1, 1); gl.uniform4fv(P.u.col, MATS.calf);
        gl.bindBuffer(gl.ARRAY_BUFFER, cvb); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cib); gl.drawElements(gl.TRIANGLES, calf.i.length, gl.UNSIGNED_SHORT, 0);
      }
      if (auto || phi !== target) kick();
    };
    const kick = () => { if (!raf && alive) raf = requestAnimationFrame(draw); };
    const ro = new ResizeObserver(() => { dirty = true; kick(); }); ro.observe(cv);
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) { dirty = true; kick(); } }); io.observe(cv);
    let drag = null;
    cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, yaw, pitch]; auto = false; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!drag) return; yaw = drag[2] - (e.clientX - drag[0]) * .008; pitch = Math.max(.02, Math.min(1.2, drag[3] + (e.clientY - drag[1]) * .006)); dirty = true; kick(); });
    const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (!k) return; e.preventDefault(); auto = false; yaw += k[0]; pitch = Math.max(.02, Math.min(1.2, pitch + k[1])); dirty = true; kick(); });
    fetch(opt.src + '.json').then(r => r.json()).then(m => {
      const raw = atob(m.data), b = new Uint8Array(raw.length).buffer, u8 = new Uint8Array(b); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i); delete m.data;
      if (!alive) return; meta = m;
      vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Uint16Array(b, 0, m.nv * 3), gl.STATIC_DRAW);
      ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(b), gl.STATIC_DRAW);
      gbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, gbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      cvb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cvb); gl.bufferData(gl.ARRAY_BUFFER, calf.v, gl.STATIC_DRAW);
      cib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, calf.i, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); dirty = true; kick(); opt.onLoad && opt.onLoad();
    }).catch(e => opt.onError && opt.onError(String(e)));
    return {
      setAngle(d) { target = d; dirty = true; kick(); },
      destroy() { alive = false; ro.disconnect(); io.disconnect(); }
    };
  };
})();
