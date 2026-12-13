/* Single-axis and coupled movements, on the public print assembly only. */
(() => {
  const root = document.getElementById('motion');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const canvas = find('canvas'), image = find('img'), overlay = find('.kin-annotation');
  const axis = find('.kin-axis'), arc = find('.kin-arc'), sweep = find('.kin-sweep');
  const pivot = find('.kin-pivot'), point = find('.kin-point');
  const play = find('.kin-play'), reset = find('.kin-reset'), slider = find('input');
  const buttons = [...root.querySelectorAll('[data-mode]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const english = () => document.documentElement.lang==='en';
  // Conservative illustration amplitudes in degrees, not validated ranges of motion.
  const limits = {pf:15, inv:12};
  const cameras = {omni:[4.14,.66], pf:[3.57,.235], inv:[Math.PI*1.5,1.255]};
  let viewer, frame=0, last=0, switching=null, phase=0, level=0;
  let mode='omni', playing=false, inView=false, ready=false;
  function position(node, [x,y]) {
    node.setAttribute('cx', x.toFixed(1));
    node.setAttribute('cy', y.toFixed(1));
  }
  function path(points) {
    return points.map(([x,y],i)=>(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)).join('');
  }
  // Construct each pointer in a plane perpendicular to its actual bearing.
  // Project the moving endpoint with the same transforms as the mesh.
  const toe=[192,0,132];
  const orbit=t=>[-limits.pf*Math.cos(t*2*Math.PI),limits.inv*Math.sin(t*2*Math.PI)];
  let ring;
  function annotate(w,h,project,joints) {
    overlay.setAttribute('viewBox','0 0 '+w+' '+h);
    if(mode==='omni'){
      // Sample the same composite transform as the actual moving mesh.
      ring ??= Array.from({length:65},(_,i)=>joints(...orbit(i/64))[2]);
      const trace=ring.map(matrix=>project(toe,2,matrix));
      const end=Math.floor(64*Math.max(0,Math.min(1,(level-.12)/.76)));
      const tip=project(toe,2);
      arc.setAttribute('d',path(trace));
      sweep.setAttribute('d',level<.12?'':path([...trace.slice(0,end+1),...(level<=.88?[tip]:[])]));
      position(point,tip);
      return;
    }
    const side = mode==='pf';
    const anchor = side ? [0,-166,230] : [200,0,185];
    const ends = side ? [[0,-204,230],[0,108,230]] : [[-105,0,185],[225,0,185]];
    function radial(deg) {
      const ang = deg*Math.PI/180;
      if (side) return [108*Math.sin(.93-ang),-166,230-108*Math.cos(.93-ang)];
      return [200,92*Math.sin(ang),185-92*Math.cos(ang)];
    }
    const center=project(anchor), tip=project(radial(0),side?1:2);
    const samples=Array.from({length:17},(_,i)=>project(radial((i/8-1)*limits[mode])));
    axis.setAttribute('d',path(ends.map(pt=>project(pt))));
    arc.setAttribute('d',path(samples));
    sweep.setAttribute('d',path([center,tip]));
    position(pivot,center);position(point,tip);
  }
  function label(node,text) {
    node.setAttribute('aria-label',text);
    node.title=text;
  }
  function updateLabels() {
    const en=english();
    label(play,playing ? (en?'Pause motion':'暂停演示') : (en?'Play motion':'播放演示'));
    label(reset,en?'Reset view and position':'复位视角和姿势');
    canvas.setAttribute('aria-label',en?'3D motion model. Drag or use arrow keys to rotate.':'三维运动示意，可拖动或使用方向键旋转视角');
    slider.setAttribute('aria-label',en?'Move the footplate':'拖动查看脚板运动');
  }
  function seek(value) {
    level=value;
    const normalized=Math.round(level*100);
    slider.value=normalized;
    if(mode==='omni'){
      slider.parentElement.style.setProperty('--fill',normalized+'%');
      slider.setAttribute('aria-valuetext',normalized+'%');
      // Ease out of neutral, follow one closed orbit, and ease back to neutral.
      const amplitude=.5-.5*Math.cos(Math.PI*Math.min(1,level/.12,(1-level)/.12));
      const [pf,inv]=orbit(Math.max(0,Math.min(1,(level-.12)/.76)));
      viewer?.setJoints(pf*amplitude,inv*amplitude,1);
      return;
    }
    slider.parentElement.style.setProperty('--fill',(50+normalized/2)+'%');
    const en=english();
    const text=mode==='pf' ? (en?['Lift','Lower']:['抬起','下压']) : (en?['One side','Other side']:['向一侧','向另一侧']);
    const desc=normalized ? text[normalized>0?1:0]+' '+Math.abs(normalized)+'%' : (en?'Neutral':'中立');
    slider.setAttribute('aria-valuetext',desc);
    const angle=level*limits[mode];
    if(mode==='pf')viewer?.setJoints(angle,0,1);
    else viewer?.setJoints(0,angle,2);
  }
  function schedule() {
    if(!frame && ready && inView && !document.hidden && (playing||switching))
      frame=requestAnimationFrame(tick);
  }
  function setPlaying(value) {
    playing=value;
    root.classList.toggle('is-playing',playing);
    updateLabels();
    last=0;
    schedule();
  }
  // Ease through neutral, one side, the opposite side, then rest at neutral.
  function tick(t) {
    frame=0;
    if(!inView || document.hidden || !ready)return;
    const dt=last ? Math.min((t-last)/1000,.095) : 0;
    last=t;
    if(switching) {
      const s=switching;
      s.t=Math.min(1,s.t+dt/.72);
      const p=s.t*s.t*(3-2*s.t);
      viewer.setView(s.yaw+s.turn*p,s.pitch+s.lift*p);
      if(s.t===1)switching=null;
    } else if(playing) {
      phase=Math.min(1,phase+dt/7.2);
      if(mode==='omni')seek(phase);
      else if (phase<.25) seek((Math.cos(phase*4*Math.PI)-1)*.5);
      else if(phase<.75)seek(-Math.cos((phase-.25)*2*Math.PI));
      else seek((1+Math.cos((phase-.75)*4*Math.PI))*.5);
      if(phase===1){phase=0;setPlaying(false);}
    }
    schedule();
  }
  function recenter() {
    phase=0;
    seek(0);
    if(!viewer)return;
    const [y,p]=cameras[mode];
    const [yaw,pitch]=viewer.getView();
    const turn=Math.atan2(Math.sin(y-yaw),Math.cos(y-yaw));
    switching=null;
    if(reduced.matches || Math.abs(turn)+Math.abs(p-pitch)<.002) viewer.setView(y,p);
    else switching={t:0,yaw,pitch,turn,lift:p-pitch};
    schedule();
  }
  function choose(next) {
    if(next===mode)return;
    root.dataset.axis=mode=next;
    for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.mode===mode);
    slider.min=mode==='omni'?0:-100;
    image.src=mode==='inv'?'/img/bed.png':'/img/side_recline.png';
    recenter();setPlaying(ready&&!reduced.matches);
  }
  for(const btn of buttons)btn.addEventListener('click',()=>choose(btn.dataset.mode));
  play.addEventListener('click',()=>setPlaying(!playing));
  reset.addEventListener('click',()=>{setPlaying(false);recenter();});
  slider.addEventListener('input',()=>{
    setPlaying(false);
    seek(+slider.value/100);
    phase=mode==='omni' ? level%1 : level===0 ? 0 : .25+Math.acos(-level)/(2*Math.PI);
  });
  new MutationObserver(()=>{updateLabels();seek(level);})
    .observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  reduced.addEventListener('change',()=>{
    if(!reduced.matches)return;
    if(switching){switching=null;viewer.setView(...cameras[mode]);}
    setPlaying(false);
  });
  function fallback() {
    ready=false;viewer=null;switching=null;
    setPlaying(false);
    root.classList.add('is-static');
    root.classList.remove('is-motion-ready');
  }
  if(!window.mountViewer)return fallback();
  const intersection=new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting && entry.intersectionRatio>=.18;
    last=0;
    schedule();
  },{threshold:[0,.18]});
  intersection.observe(find('.kin-view'));
  document.addEventListener('visibilitychange',()=>{last=0;schedule();});
  viewer=window.mountViewer(canvas,{
    src:'/model/v72',calf:false,angle:30,yaw:cameras.omni[0],pitch:cameras.omni[1],
    mechanism:{...limits,overlay:annotate},
    onManual(){switching=null;},
    onLoad(){
      ready=true;
      root.classList.add('is-motion-ready');
      setPlaying(!reduced.matches);
    },
    onError:fallback
  });
  seek(0);
})();
