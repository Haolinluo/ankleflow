/* AnkleFlow v7.2, WebGL 2. Source model in mm, PF axis through the ankle along Y. */
(function () {
  if (window.mountViewer) return;
  const ANK = [0, -44, 230], R = 179;
  const MATS = { // Linear base color and reflectivity.
    shell: [.022,.034,.053,.29], carbon: [.041,.059,.081,.44], alu: [.43,.51,.58,.77],
    steel: [.13,.19,.23,.69], disc: [.11,.16,.21,.63], cup: [.055,.069,.082,.17],
    volt: [.006,.62,.54,.46], rubber: [.009,.013,.016,.10], calf: [.60,.40,.25,.15]
  };
  // Offsets in display coordinates, grouped by CAD assembly. No change to the source mesh.
  const spread = {
    1:[175,10,80], 2:[230,12,80], 4:[40,40,-160], 5:[40,40,-130], 16:[40,40,-200],
    8:[0,0,-300], 9:[0,0,-90], 10:[0,0,-82], 11:[0,0,-60], 12:[0,0,-68],
    13:[0,0,-98], 14:[0,0,-98], 15:[175,10,80], 17:[0,0,-236], 18:[0,0,-15],
    19:[-30,30,60], 20:[0,0,15], 21:[0,0,-184], 22:[0,0,15], 28:[-95,-35,-15],
    29:[0,0,15], 30:[-80,130,152], 32:[-40,120,168], 33:[-40,120,168], 34:[-40,120,168],
    40:[-160,130,210], 41:[-35,65,80], 42:[-160,130,210], 43:[0,0,15],
    50:[195,0,90], 51:[195,0,90], 52:[195,0,90]
  };
  const VS = `#version 300 es
layout(location=0) in vec3 a;
uniform mat4 vp, joint;
uniform vec3 lo, extent, offset;
uniform vec2 cs;
out vec3 w, m;
void main(){
  m = lo + a*extent;
  vec3 v = (joint*vec4(m,1.)).xyz;
  w = vec3(v.z*cs.x-v.x*cs.y, v.x*cs.x+v.z*cs.y+${R}., v.y) + offset;
  gl_Position = vp * vec4(w,1.);
}`;
  // One orthographic pass records object height and the footprint on the table.
  // Reuse it on every camera move, rebuilding only when parts move.
  const SHADOW = `#version 300 es
precision highp float;
in vec3 w, m;
uniform float cutHeight;
out vec4 o;
void main(){
  if(m.z > cutHeight) discard;
  float h = max(0., w.y);
  o = vec4(h/768., exp(-h*.023), exp(-h*.22), 1.);
}`;
  const FS = `#version 300 es
precision highp float;
in vec3 w, m;
uniform vec4 col;
uniform vec3 eye;
uniform int part;
uniform bool selected;
uniform float forceX, cutHeight;
uniform sampler2D depthMap;
out vec4 o;
float line(float d,float halfWidth){
  float aa = max(fwidth(d)*.56,.1);
  return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(d));
}
void main(){
  vec3 N = normalize(cross(dFdx(w), dFdy(w)));
  if(m.z > cutHeight) discard;
  vec3 V = normalize(eye-w);
  if(dot(N,V)<0.) N = -N;
  vec3 R = reflect(-V,N);
  vec3 base = col.rgb;
  float gloss = col.a;
  float trim = 0.;
  vec3 aqua = vec3(.002,.67,.60);
  float r = length(m.xz);
  if(part==8){
    // Turned metal end cap, machined rim and anodized registration arc.
    base = vec3(.085,.125,.164);
    float edge = line(m.y+118.,1.45);
    float a = atan(m.x,m.z);
    float spun = .86 + .13*cos(4.*a+.3) + .04*cos(8.*a);
    float rimLine = line(r-54.,1.8);
    float groove = line(r-50.,.65);
    if (m.y < -121.45){
      base *= spun*(.87+.2*smoothstep(15.,56.,r));
      base = mix(base,vec3(.48,.56,.59),rimLine);
      trim = rimLine*smoothstep(.67,.75,sin(a-.15));
      base *= 1.-.54*groove;
    } else base = mix(base, vec3(.38,.45,.49),edge);
  }
  if(part==4){
    // Fine composite pattern, attenuated below one display pixel.
    vec2 t = vec2(m.x-m.z,m.x+m.z)*.93;
    float weave = sin(t.x)*sin(t.y)*(1.-smoothstep(1.,3.,length(fwidth(t))));
    base = vec3(.032,.052,.074)*(1.+.09*weave);
    float edge = m.x+.85*m.z-62.;
    trim = line(edge,1.65)*smoothstep(40.,50.,m.z)*(1.-smoothstep(180.,188.,m.z));
  }
  if(part==11 && !selected) base=vec3(.31,.40,.46);
  if(part==16 && !selected) base=vec3(.007,.016,.027);
  base = mix(base, aqua, trim);
  // A narrow band on the actual shoe cradle shows the line of action.
  if(forceX>0. && part==30)
    base=mix(base,vec3(1.,.15,.12),line(m.x-forceX,4.));
  vec3 key = normalize(vec3(.32,1.,-.45));
  vec3 fill = normalize(vec3(-.74,.58,.91));
  float ndv = max(0.,dot(N,V));
  // Offset toward the light to prevent self-shadowing at grazing angles.
  vec2 uv = (w.xz-vec2(.32,-.45)*w.y)/1024.+.5;
  float occ = 0.;
  for(int i=0;i<4;++i){
    vec2 d = vec2(i&1,i>>1)-.5;
    float h = textureLod(depthMap,uv+d*.005,0.).r * 768.;
    occ += smoothstep(6.,19.,h-w.y)*.25;
  }
  float k = max(dot(N,key),0.)*(1.-.78*occ);
  float f = max(dot(N,fill),0.);
  float ground = .62+.38*smoothstep(0.,50.,w.y);
  vec3 light = vec3(.35+.21*N.y+.89*k+.53*f)*(1.-.34*occ)*ground;
  vec3 result = base * light;
  // Studio strip lights move across the curved parts as the camera orbits.
  float panel = smoothstep(.39,.73,R.y)*(1.-smoothstep(.85,.98,R.y));
  float strip = pow(max(0.,dot(R,normalize(vec3(-.75,.43,.64)))),28.);
  float spec = pow(max(0.,dot(R,key)),18.+52.*gloss);
  float rim = pow(1.-ndv,3.2);
  vec3 fresnel = mix(vec3(.53,.79,.95),vec3(.97,1.,1.),N.y*.5+.5);
  result += fresnel*(.023+.41*gloss)*(.31*panel+.88*strip+.84*spec+.91*rim)*(1.-.58*occ);
  result += (.018+.26*gloss)*pow(max(0.,dot(R,fill)),16.)*vec3(.81,.92,1.);
  result += trim*aqua*.25;
  if(cutHeight<1000.)result+=aqua*(1.-smoothstep(0.,2.,cutHeight-m.z));
  o = vec4(pow(max(result,vec3(.0)),vec3(1./2.2)),1.);
}`;
  const GVS = `#version 300 es
uniform mat4 vp;
out vec2 q;
void main(){
  q=vec2(gl_VertexID&1,gl_VertexID>>1);
  gl_Position=vp*vec4((q.x-.5)*1024.,0.,(q.y-.5)*1024.,1.);
}`;
  const GFS = `#version 300 es
precision highp float;
in vec2 q;
uniform sampler2D depthMap;
uniform vec2 viewport;
out vec4 o;
void main(){
  float edge = 1.-smoothstep(.38,.49,max(abs(q.x-.5),abs(q.y-.5)));
  vec2 border = abs(gl_FragCoord.xy / viewport - .5);
  edge *= 1.-smoothstep(.37,.50,max(border.x,border.y));
  // Four bilinear taps per layer. Wider mips soften shadows further from the ground.
  float shadow=0.;
  for(int i=0;i<4;++i){
    vec2 d=vec2(i&1,i>>1)-.5;
    shadow += textureLod(depthMap,q+d*.061,4.9).a*.15;
    shadow += textureLod(depthMap,q+d*.023,3.5).g*.27;
    shadow += textureLod(depthMap,q+d*.006,1.7).b*.35;
  }
  float a = shadow * edge * .25;
  o=vec4(vec3(.026,.076,.115)*a,a);
}`;
  function prog(gl, v, f) {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
      gl.deleteShader(sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {};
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

  // Bearing axes in the v7.2 assembly (mm): PF along Y through (0,0,230),
  // INV along X through (0,0,185). The footplate inherits the cradle's pose.
  const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  const cradle = new Set([19,20,21,22,28,29]);
  const footplate = new Set([30,32,33,34,40,41,42,43]);
  const radians = Math.PI/180;
  function joints(pf,inv) {
    const c=Math.cos(pf*radians), s=Math.sin(pf*radians);
    const u=Math.cos(inv*radians), v=Math.sin(inv*radians);
    const y=-ANK[1], z=185-ANK[2];
    const parent=[c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1];
    const child=[1,0,0,0, 0,u,v,0, 0,-v,u,0, 0,y*(1-u)+z*v,z*(1-u)-y*v,1];
    return [identity,parent,mul(parent,child)];
  }
  function transform(matrix,[x,y,z]) {
    return [0,1,2].map(i=>matrix[i]*x+matrix[i+4]*y+matrix[i+8]*z+matrix[i+12]);
  }
  function motionBounds(model,limits) {
    // Frame all illustrated poses together so the stationary chassis stays still.
    const poses=[joints(0,0),joints(-limits.pf,0),joints(limits.pf,0),joints(0,-limits.inv),joints(0,limits.inv)];
    for(const x of [-1,1])for(const y of [-1,1])
      poses.push(joints(x*limits.pf*Math.SQRT1_2,y*limits.inv*Math.SQRT1_2));
    const points=[];
    for(const p of model.parts) {
      if(!p.group) points.push(...p.points);
      else for(const pose of poses) for(const pt of p.points) points.push(transform(pose[p.group],pt));
    }
    return {parts:[{points,delta:[0,0,0]}]};
  }

    const calf = (() => { const N = 40, v = [], ix = [], z0 = 245, z1 = 600, cx = 8, cy = -44;
      for (let j = 0; j <= 1; j++) for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, r = j ? 60 : 47; v.push(cx + r * Math.cos(a), cy + r * Math.sin(a), j ? z1 : z0); }
      for (let i = 0; i < N; i++) { const a = i, b = (i + 1) % N; ix.push(a, b, N + a, b, N + b, N + a); }
      v.push(cx, cy, z0, cx, cy, z1); for (let i = 0; i < N; i++) ix.push(2 * N, (i + 1) % N, i, 2 * N + 1, N + i, N + (i + 1) % N);
      return { v: new Float32Array(v), i: new Uint16Array(ix) }; })();

  const cache = new Map();
  function load(url) {
    if (!cache.has(url)) cache.set(url, fetch(url).then(async res => {
      if (!res.ok) throw Error('CAD: '+res.status);
      const {lo, hi, nv, parts, data} = await res.json();
      const raw = atob(data), bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      const verts = new Uint16Array(bytes.buffer,0,nv*3), idx = new Uint16Array(bytes.buffer,nv*6);
      const extent = sub(hi,lo), origin = sub(lo,ANK);
      // Sample directional extremes on each part once. Fit the real projected silhouette,
      // including separated components, without reading GPU pixels or clipping the foot.
      for (const p of parts) {
        p.id = Number(p.name.slice(1,3)) || 0;
        p.group = footplate.has(p.id) ? 2 : (cradle.has(p.id) || p.name.startsWith('T_INV')) ? 1 : 0;
        p.delta = spread[p.id] || (/^T_防滑/.test(p.name) ? spread[1] : spread[20]);
        const extrema = new Set();
        for(let x=-1;x<=1;x++) for(let y=-1;y<=1;y++) for(let z=-1;z<=1;z++){
          let best=-Infinity;
          let vertex;
          for(let j=p.v0*3; j<(p.v0+p.vn)*3; j+=3) {
            const score = x*verts[j]+y*verts[j+1]+z*verts[j+2];
            if(score>best) { best=score; vertex=j; }
          }
          extrema.add(vertex);
        }
        p.points = Array.from(extrema,j=>origin.map((o,k)=>o+extent[k]*verts[j+k]/65535));
      }
      return {origin,extent,parts,verts,idx};
    }).catch(e=>{cache.delete(url);throw e;}));
    return cache.get(url);
  }

  function frame(model, view, aspect, dist, c, s, e, showCalf) {
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
    function include(a,b,d,dx,dy,dz){
      const x=d*c-a*s+dx, y=a*c+d*s+R+dy, z=b+dz;
      const t=-1/(view[2]*x+view[6]*y+view[10]*z+view[14]);
      const u=(view[0]*x+view[4]*y+view[8]*z+view[12])*t;
      const v=(view[1]*x+view[5]*y+view[9]*z+view[13])*t;
      left=Math.min(left,u); right=Math.max(right,u);
      bottom=Math.min(bottom,v); top=Math.max(top,v);
    }
    for (const p of model.parts) {
      const [x,y,z] = p.delta;
      for (const pt of p.points) include(pt[0],pt[1],pt[2],x*e,y*e,z*e);
    }
    if (showCalf) for(let i=0;i<calf.v.length;i+=3)
      include(calf.v[i],calf.v[i+1]+44,calf.v[i+2]-230,0,0,0);
    const scale = Math.min(1.86*aspect/(right-left),1.78/(top-bottom));
    const projection = persp(2*Math.atan(1/scale),aspect,dist-850,dist+850);
    projection[8] = (right+left)*scale/(2*aspect);
    projection[9] = (top+bottom)*scale/2-.036;
    return mul(projection,view);
  }

  function mount(cv,opt,gl){
    const surface=prog(gl,VS,FS), ground=prog(gl,GVS,GFS), shadow=prog(gl,VS,SHADOW);
    const resources = [];
    function buffer(target,data) {
      const buf=gl.createBuffer(); resources.push(buf);
      gl.bindBuffer(target,buf); gl.bufferData(target,data,gl.STATIC_DRAW); return buf;
    }
    const map=gl.createTexture(), fb=gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D,map);
    gl.texStorage2D(gl.TEXTURE_2D,10,gl.RGBA8,512,512);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Shadow buffer unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.clearColor(0,0,0,0);
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const hero=!!opt.hero, showCalf=opt.calf!==false;
    const mechanism=opt.mechanism;
    let forceX=0, focus=null, isolation=0, detail, framing;
    let envelope, pose=[identity,identity,identity], active=0, pf=0, inv=0;
    const movingColors={alu:[.045,.48,.46,.68],cup:[.008,.27,.255,.48],other:[.004,.16,.17,.47]};
    const yaw0=opt.yaw ?? -.62,pitch0=opt.pitch ?? .32;
    let model,vbo,ibo,cvb,cib;
    let yaw=yaw0,pitch=pitch0,phi=opt.angle ?? 30,goal=phi,explode=0,split=0;
    let intro=hero && !motion.matches ? 1 : 0,scroll=0,drift=0,spinning=!hero&&!mechanism;
    let stamp=0,raf=0,drag=null,visible=true,alive=true,ready=false,lastShadow;
    const shot = [1/512,0,0,0, -.32/512,.45/512,0,0, 0,1/512,0,0, 0,0,0,1];
    function objects(program,vp,c,s) {
      const {p,u}=program;
      gl.useProgram(p);
      if(program===surface)gl.uniform1f(u.forceX,forceX);
      gl.uniformMatrix4fv(u.vp,false,vp); gl.uniform2f(u.cs,c,s);
      gl.uniform3fv(u.lo,model.origin); gl.uniform3fv(u.extent,model.extent);
      gl.uniformMatrix4fv(u.joint,false,identity);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo); gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
      // A moving section plane exposes the footplate, in the shadow pass too.
      const cut= model.origin[2]+model.extent[2]*(1-isolation);
      gl.uniform1f(u.cutHeight,1e5);
      for(const part of model.parts){
        if(isolation){
          if(isolation===1 && part.group!==2)continue;
          gl.uniform1f(u.cutHeight,part.group===2?1e5:cut);
        }
        const d=part.delta;
        if(mechanism) gl.uniformMatrix4fv(u.joint,false,pose[part.group]);
        gl.uniform3f(u.offset,d[0]*explode,d[1]*explode,d[2]*explode);
        gl.vertexAttribPointer(0,3,gl.UNSIGNED_SHORT,true,0,part.v0*6);
        if(program===surface) {
          const lit=focus ? focus.has(part.id)||focus.has(part.name) : active && part.group>=active;
          gl.uniform1i(u.selected,lit?1:0);
          gl.uniform4fv(u.col,lit ? movingColors[part.mat] || movingColors.other : MATS[part.mat]);
          gl.uniform1i(u.part,part.id);
        }
        gl.drawElements(gl.TRIANGLES,part.in,gl.UNSIGNED_SHORT,part.i0*2);
      }
      if(!showCalf) return;
      gl.uniformMatrix4fv(u.joint,false,identity);
      gl.uniform3f(u.offset,0,0,0);gl.uniform3f(u.lo,0,44,-230);gl.uniform3f(u.extent,1,1,1);
      if(program===surface) {gl.uniform4fv(u.col,MATS.calf);gl.uniform1i(u.part,-1);}
      gl.bindBuffer(gl.ARRAY_BUFFER,cvb);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,cib);
      gl.drawElements(gl.TRIANGLES,calf.i.length,gl.UNSIGNED_SHORT,0);
    }
    const kick = () => {
      if(!raf && alive && model && visible && !document.hidden) raf=requestAnimationFrame(draw);
    };
    function draw(t){
      raf=0;
      if(!alive || !visible || document.hidden) return;
      const w=cv.clientWidth,h=cv.clientHeight;
      if(!w || !h) return;
      const dpr=Math.min(devicePixelRatio || 1,2,Math.sqrt(1800000/(w*h)));
      const W=Math.round(w*dpr), H=Math.round(h*dpr);
      if(cv.width!==W || cv.height!==H){cv.width=W;cv.height=H;}
      const dt=Math.min(.05,(t-stamp)/1000);stamp=t;
      const approach=(from,to,k)=>motion.matches||Math.abs(to-from)<.0005?to:to+(from-to)*Math.exp(-dt*k);
      phi=approach(phi,goal,9);
      explode=approach(explode,split,6.6);
      drift=approach(drift,motion.matches?0:scroll,7);
      if(motion.matches) intro=0;
      else if(intro>0) intro=Math.max(0,intro-dt/2.8);
      const spin=spinning && !motion.matches;
      if(spin) yaw+=.30*dt;
      const y=yaw-.23*intro*intro+.32*drift+.23*explode;
      const p=pitch+.06*intro+.09*drift+.27*explode;
      const angle=phi*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
      const dist=1200+700*explode;
      const eye=[dist*Math.cos(p)*Math.sin(y),R+dist*Math.sin(p),dist*Math.cos(p)*Math.cos(y)];
      const view=look(eye,[0,R,0]);
      const vp=frame(explode>0?model:envelope||model,view,W/H,dist,c,s,explode,showCalf);
      if(isolation){
        const close=frame(detail,view,W/H,dist,c,s,0,false);
        for(let i=0;i<16;i++)vp[i]+=(close[i]-vp[i])*isolation;
      }
      // Off-axis framing keeps the chosen CAD landmark centred during an orbit.
      // Change the projection before drawing so overlays and shadows stay aligned.
      if(framing){
        const {centre,zoom,weight}=framing;
        const [a,b,d]=sub(centre,ANK);
        const x=d*c-a*s, y=a*c+d*s+R;
        const clip=i=>vp[i]*x+vp[i+4]*y+vp[i+8]*b+vp[i+12];
        const u=weight*clip(0)/clip(3), v=weight*clip(1)/clip(3);
        for(let i=0;i<16;i+=4){
          vp[i]=zoom*(vp[i]-u*vp[i+3]);
          vp[i+1]=zoom*(vp[i+1]-v*vp[i+3]);
        }
      }
      if(!lastShadow || isolation!==lastShadow.isolation || phi!==lastShadow.phi || explode!==lastShadow.explode || pose!==lastShadow.pose) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb); gl.viewport(0,0,512,512);
        gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.blendEquation(gl.MAX);
        objects(shadow,shot,c,s);
        gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.generateMipmap(gl.TEXTURE_2D);
        lastShadow={phi,explode,pose,isolation};
      }
      gl.viewport(0,0,W,H); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);gl.useProgram(ground.p);
      gl.uniform2f(ground.u.viewport,W,H);
      gl.uniformMatrix4fv(ground.u.vp,false,vp);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.enable(gl.DEPTH_TEST);gl.useProgram(surface.p);
      gl.uniform3fv(surface.u.eye,eye);
      objects(surface,vp,c,s);
      // SVG annotations use the exact camera and active joint matrices.
      if(mechanism?.overlay) mechanism.overlay(w,h,(point,group=0,matrix=pose[group],offset=null)=>{
        const [a,b,d]=transform(matrix,sub(point,ANK));
        const x=d*c-a*s+(offset?offset[0]*explode:0), y=a*c+d*s+R+(offset?offset[1]*explode:0);
        const z=b+(offset?offset[2]*explode:0);
        const clip=i=>vp[i]*x+vp[i+4]*y+vp[i+8]*z+vp[i+12];
        return [(1+clip(0)/clip(3))*w/2,(1-clip(1)/clip(3))*h/2];
      },joints,phi);
      if(!ready) {ready=true;opt.onLoad?.();}
      if(spin||intro>0||phi!==goal||explode!==split||drift!==(motion.matches?0:scroll))kick();
    }

    const controller=new AbortController();
    const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:controller.signal});
    const ro=new ResizeObserver(kick);ro.observe(cv);
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;kick();});io.observe(cv);
    listen(document,'visibilitychange',kick);
    listen(motion,'change',kick);
    const adjust = (dx,dy)=>{
      // Keep the pose from the current intro frame when a user takes over.
      yaw-=.23*intro*intro;
      pitch+=.06*intro;
      intro=0;
      spinning=false;
      opt.onManual?.();
      yaw+=dx;
      pitch=Math.max(.045,Math.min(mechanism?1.48:1.1,pitch+dy));
      kick();
    };
    listen(cv,'pointerdown',e=>{
      if(!e.isPrimary || e.button!==0)return;
      cv.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,id:e.pointerId};
      opt.onDrag?.(true);
    });
    listen(cv,'pointermove',e=>{
      if(!drag || e.pointerId!==drag.id)return;
      adjust((drag.x-e.clientX)*.008,(e.clientY-drag.y)*.006);
      drag.x=e.clientX;drag.y=e.clientY;
    });
    const up=e=>{if(drag && e.pointerId===drag.id){drag=null;opt.onDrag?.(false);}};
    for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(cv,event,up);
    listen(cv,'keydown',e=>{
      const step={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key];
      if(step){e.preventDefault();adjust(...step);}
    });
    function destroy(){
      if(!alive)return;
      alive=false;
      controller.abort();ro.disconnect();io.disconnect();cancelAnimationFrame(raf);
      for(const b of resources)gl.deleteBuffer(b);
      gl.deleteTexture(map);gl.deleteFramebuffer(fb);
      for(const item of [surface,ground,shadow])gl.deleteProgram(item.p);
    }
    function fail(err){if(alive){destroy();opt.onError?.(String(err));}}
    listen(cv,'webglcontextlost',()=>fail('context lost'));
    load(opt.src+'.json').then(m=>{
      if(!alive)return;
      // Each study can isolate a subassembly without mutating the shared CAD cache.
      model=opt.parts ? {...m,parts:opt.parts(m.parts)} : m;
      if(mechanism?.pf || mechanism?.inv) envelope=motionBounds(model,mechanism);
      if(opt.footDetail){
        const guides={points:opt.footDetail.map(point=>sub(point,ANK)),delta:[0,0,0]};
        detail={parts:[...model.parts.filter(part=>part.group===2),guides]};
      }
      vbo=buffer(gl.ARRAY_BUFFER,m.verts);ibo=buffer(gl.ELEMENT_ARRAY_BUFFER,m.idx);
      if(showCalf){cvb=buffer(gl.ARRAY_BUFFER,calf.v);cib=buffer(gl.ELEMENT_ARRAY_BUFFER,calf.i);}
      gl.enableVertexAttribArray(0);kick();
    }).catch(fail);
    return {
      setFraming(centre,zoom=1,weight=1){framing={centre,zoom,weight};kick();},
      setIsolation(amount){if(detail){isolation=Math.max(0,Math.min(1,amount));kick();}},
      setForceX(x){forceX=x;kick();},
      setFocus(ids){focus=ids;kick();},
      setAngle(deg,instant=false){goal=Number(deg);if(instant)phi=goal;kick();},
      setJoints(parent,child,group){
        if(!mechanism)return;
        if(parent!==pf || child!==inv) pose=joints(parent,child);
        pf=parent;inv=child;active=group;kick();
      },
      getView(){return [yaw,pitch];},
      setView(azimuth,elevation){yaw=azimuth;pitch=elevation;kick();},
      setExplode(value,instant=false){split=Math.max(0,Math.min(1,value));if(instant)explode=split;kick();},
      setSpin(value){spinning=value;kick();},
      setScroll(value){scroll=Math.max(0,Math.min(1,value));kick();},
      reset(){yaw=yaw0;pitch=pitch0;intro=0;spinning=!hero&&!mechanism;split=0;goal=opt.angle??30;kick();},
      destroy
    };
  }
  window.mountViewer = function(cv,opt){
    try {
      const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true});
      if(!gl) throw Error('WebGL 2 unavailable');
      return mount(cv,opt,gl);
    } catch(err) {opt.onError?.(String(err));return null;}
  };
})();
