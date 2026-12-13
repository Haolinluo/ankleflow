/* Product tour. All camera targets and annotation anchors are in v7.2 CAD mm. */
(() => {
  const root=document.getElementById('journey');
  const find=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)];
  const lab=find('.lab'), canvas=find('canvas'), image=find('#lab-photo');
  const chapters=all('.chapter'), links=all('.chapter-nav a');
  const overlay=find('.kin-annotation'), tracker=find('.part-tracker');
  const axis=find('.kin-axis'), arc=find('.kin-arc'), sweep=find('.kin-sweep');
  const pivot=find('.kin-pivot'), point=find('.kin-point');
  const play=find('.kin-play'), reset=find('.kin-reset'), slider=find('input');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const en=()=>document.documentElement.lang==='en';
  const shoeOffset=[79,113,0];
  const pads=[[-179,-140,237],[-155,-139,140],[-102,-137,84]];
  const limits={pf:15,inv:12};
  const cameras={omni:[4.14,.66],pf:[3.57,.235],inv:[Math.PI*1.5,1.255]};
  const scenes={
    start:{view:[3.55,.34],pan:1.06,ms:7400,still:.5,photo:'science-axes'},
    base:{view:[3.4,.16],pan:.28,ms:7200,still:.48,photo:'science-angle-30',
      target:[-87,-44,165],zoom:1.46,
      focus:new Set([50,51,52,'T_防滑垫_0°_0','T_防滑垫_0°_1','T_防滑垫_30°','T_防滑垫_55°']),pin:pads[0]},
    fit:{view:[4.22,.58],pan:-.62,ms:5500,still:1,photo:'science-split',
      target:[50,0,166],zoom:1.52,focus:new Set([30,32,33,34]),pin:[58,0,140]},
    move:{view:cameras.omni,pan:0,ms:7400,still:.36,photo:'science-axes'},
    limit:{view:[3.65,.26],pan:-.63,ms:5100,still:.8,photo:'product-limit',
      target:[53,-103,145],zoom:2.32,focus:new Set([10,11,12,13,14]),pin:[66,-103,125]},
    hand:{view:[3.51,.25],pan:-.61,ms:4800,still:.87,photo:'product-hand',
      target:[-143,-141,425],zoom:3.75,focus:new Set([16]),pin:[-143,-142,425]},
    log:{view:[3.64,.38],pan:.43,ms:6200,still:.24,photo:'science-angle-30'},
    review:{view:[4.16,.46],pan:-.72,ms:5200,still:.7,photo:'science-axes'}
  };
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>(1-Math.cos(Math.PI*clamp(x)))/2;
  let viewer,ready=false,visible=false,playing=false,manual=false,frame=0,last;
  let index=-1,scene,key,mode='omni',phase=0,level=0,state,transition;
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
  function drawMotion(w,h,project,joints) {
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
  function annotate(w,h,project,joints,angle){
    if(key==='move')return drawMotion(w,h,project,joints);
    if(!scene.pin)return;
    let pin=scene.pin;
    if(key==='base'){
      // Surface locations of the three contact pads on the shell.
      const i=angle<30?0:1;
      const fraction=i===0?angle/30:(angle-30)/25;
      pin=pads[i].map((v,j)=>v+(pads[i+1][j]-v)*fraction);
    }
    const [x,y]=project(pin,0,undefined,key==='fit'?shoeOffset:null);
    const tx=key==='fit'||key==='hand'?w*.74:w*.24;
    const ty=key==='fit'?h*.81:h*.17;
    lab.style.setProperty('--tag-x',tx+'px');
    lab.style.setProperty('--tag-y',ty+'px');
    tracker.setAttribute('viewBox','0 0 '+w+' '+h);
    position(tracker.querySelector('circle'),[x,y]);
    tracker.querySelector('path').setAttribute('d',path([[x,y],[tx+(x-tx)*.33,ty],[tx,ty]]));
  }

  // Angle, joint motion, part separation, camera orbit and framing all share a clock.
  function pose(t){
    const [yaw,pitch]=key==='move'?cameras[mode]:scene.view;
    const [x,y,z]=scene.target||[0,-44,230];
    const p={yaw:yaw+scene.pan*ease(t),pitch,angle:30,pf:0,inv:0,gap:0,x,y,z,
      zoom:scene.zoom||1,weight:scene.target?1:0};
    if(key==='start'){
      p.pf=-9*Math.sin(2*Math.PI*t);
      p.inv=8*Math.sin(4*Math.PI*t);
      p.pitch+=.18*Math.sin(Math.PI*t);
    }else if(key==='base'){
      p.angle=30*ease((t-.07)/.28)+25*ease((t-.57)/.31);
    }else if(key==='fit'){
      p.angle=55;
      p.gap=.76*ease((t-.16)/.72);
    }else if(key==='move'){
      if(mode==='omni'){
        const scale=ease(t/.12)*ease((1-t)/.12);
        const [pf,inv]=orbit(clamp((t-.12)/.76));
        p.pf=pf*scale;
        p.inv=inv*scale;
      }else{
        const value=t<.25?-ease(t*4):t<.75?-Math.cos((t-.25)*2*Math.PI):1-ease((t-.75)*4);
        p[mode]=value*limits[mode];
      }
    }else if(key==='limit'){
      p.angle=48;
      p.pf=-8*ease(t);
    }else if(key==='hand'){
      p.angle=40;
    }else if(key==='log'){
      p.pf=-11*Math.sin(4*Math.PI*t);
    }
    if(key==='log'||key==='review'){
      p.zoom=.69;
      p.weight=1;
      p.x=-86;
      p.z=175;
    }
    return p;
  }
  function display(p){
    state=p;
    if(viewer){
      if(!manual)viewer.setView(p.yaw,p.pitch);
      viewer.setFraming([p.x,p.y,p.z],p.zoom,p.weight);
      viewer.setAngle(p.angle,true);
      viewer.setExplode(p.gap,true);
      viewer.setJoints(p.pf,p.inv,key==='move'?(mode==='inv'?2:1):key==='log'?1:0);
    }
    const single=key==='move'&&mode!=='omni';
    level=single?p[mode]/limits[mode]:phase;
    const value=Math.round(100*level);
    slider.value=value;
    slider.style.setProperty('--fill',(single?50+value/2:value)+'%');
    slider.setAttribute('aria-valuetext',value+'%');
    if(key==='base'){
      const angle=p.angle<15?0:p.angle<42.5?30:55;
      for(const b of poses)b.setAttribute('aria-pressed',+b.dataset.pose===angle);
      if(!ready)poster('science-angle-'+angle);
    }
    if(key==='fit'){
      for(const b of gaps)b.setAttribute('aria-pressed',+b.dataset.gap===Number(p.gap>.38));
      if(!ready)poster(p.gap>.38?'science-split':'science-assembled');
    }
  }
  function poster(name){
    const src='/img/'+name+'.webp';
    if(image.getAttribute('src')!==src)image.src=src;
  }
  function labels(){
    play.classList.toggle('running',playing);
    const action=playing?(en()?'Pause':'暂停演示'):phase===1?(en()?'Replay':'重播'):(en()?'Play':'播放演示');
    play.title=action;
    play.setAttribute('aria-label',action);
    reset.setAttribute('aria-label',en()?'Reset camera and pose':'复位视角和姿势');
    canvas.setAttribute('aria-label',en()?'3D prototype. Drag or use arrow keys to rotate.':'三维样机，可拖动或用方向键旋转');
  }
  function schedule(){
    if(!frame&&ready&&visible&&!document.hidden&&(playing||transition))frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!ready||!visible||document.hidden)return;
    // Keep camera travel tied to elapsed time even on slow WebGL devices.
    const dt=last==null?0:Math.max(0,now-last);
    last=now;
    if(transition){
      const s=transition;
      s.elapsed+=dt;
      const k=ease(s.elapsed/s.duration);
      const p=pose(phase);
      // Take the shortest orbit even when a manual drag crossed the 360° seam.
      p.yaw=s.from.yaw+Math.atan2(Math.sin(p.yaw-s.from.yaw),Math.cos(p.yaw-s.from.yaw));
      for(const field of Object.keys(p))p[field]=s.from[field]+k*(p[field]-s.from[field]);
      // Pull back between close-ups to keep the device recognisable in transit.
      if(s.travel)p.zoom=1+(p.zoom-1)*(1-.85*Math.sin(Math.PI*k));
      display(p);
      if(k===1){transition=null;lab.classList.remove('turning');}
    }else if(playing){
      phase=clamp(phase+Math.min(dt,250)/scene.ms);
      display(pose(phase));
      if(phase===1){playing=false;labels();}
    }
    schedule();
  }
  function cue(t,auto,travel){
    phase=t;
    last=null;
    playing=ready&&auto;
    if(travel)manual=false;
    transition=null;
    if(ready&&state&&!reduced.matches){
      const [yaw,pitch]=viewer.getView();
      transition={from:{...state,yaw,pitch},elapsed:0,travel,duration:travel?1080:540};
    }else display(pose(t));
    lab.classList.toggle('turning',!!transition&&travel);
    labels();
    schedule();
  }
  function activate(i,refresh=false){
    if(i===index&&!refresh)return;
    const first=index===-1||refresh;
    index=i;
    key=chapters[i].dataset.scene;
    scene=scenes[key];
    lab.dataset.scene=key;
    lab.dataset.axis=mode;
    lab.classList.toggle('is-close',!!scene.pin);
    slider.min=key==='move'&&mode!=='omni'?-100:0;
    for(const tag of tags)tag.hidden=tag.dataset.part!==key;
    links.forEach((a,j)=>j===i?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
    chapters.forEach((c,j)=>c.classList.toggle('active',i===j));
    viewer?.setFocus(scene.focus||null);
    if(!ready)poster(key==='move'&&mode!=='omni'?'product-'+mode:scene.photo);
    if(first)state=null;
    cue(ready&&!reduced.matches?0:scene.still,!reduced.matches,true);
  }
  const poses=all('[data-pose]'),gaps=all('[data-gap]'),tags=all('[data-part]');
  const modes=all('[data-mode]'), explanations=all('[data-explain]');
  function focusChapter(id){
    const i=chapters.findIndex(ch=>ch.id===id);
    if(i===index)return;
    chapters[i].scrollIntoView({block:'start'});
    activate(i);
  }
  for(const b of modes)b.addEventListener('click',()=>{
    focusChapter('motion');
    mode=lab.dataset.axis=b.dataset.mode;
    slider.min=mode==='omni'?0:-100;
    modes.forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
    explanations.forEach(div=>div.hidden=div.dataset.explain!==mode);
    if(!ready)poster(mode==='omni'?'science-axes':'product-'+mode);
    cue(reduced.matches ? .3 : 0,!reduced.matches,true);
  });
  for(const b of poses)b.addEventListener('click',()=>{
    focusChapter('support');
    cue(({0:0,30:.48,55:1})[b.dataset.pose],false,false);
  });
  for(const b of gaps)b.addEventListener('click',()=>{
    focusChapter('fit');cue(+b.dataset.gap,false,false);
  });
  play.addEventListener('click',()=>{
    if(phase===1&&!playing)return cue(0,true,false);
    playing=!playing;
    if(!playing&&transition){
      transition=null;
      lab.classList.remove('turning');
      display(pose(phase));
    }
    last=null;labels();schedule();
  });
  reset.addEventListener('click',()=>cue(0,false,true));
  slider.addEventListener('input',()=>{
    playing=false;transition=null;lab.classList.remove('turning');
    const n=+slider.value/100;
    phase=key==='move'&&mode!=='omni'? .25+Math.acos(-n)/(2*Math.PI):n;
    display(pose(phase));labels();
  });
  window.followChapters(lab,chapters,(i,inView)=>{
    if(visible!==inView){visible=inView;last=null;}
    activate(i);schedule();
  });
  window.addEventListener('ankle-language',labels);
  document.addEventListener('visibilitychange',()=>{last=null;});
  reduced.addEventListener('change',()=>{if(reduced.matches)activate(index,true);});
  const fallback=()=>{
    ready=false;viewer=null;lab.classList.remove('ready');
    activate(index,true);
  };
  viewer=window.mountViewer?.(canvas,{
    src:'/model/v72',calf:false,angle:state.angle,yaw:state.yaw,pitch:state.pitch,
    mechanism:{...limits,overlay:annotate},
    parts:parts=>parts.map(p=>({...p,delta:scenes.fit.focus.has(p.id)?shoeOffset:[0,0,0]})),
    onManual(){manual=true;},
    onDrag(active){lab.classList.toggle('dragging',active);},
    onLoad(){ready=true;lab.classList.add('ready');activate(index,true);},
    onError:fallback
  });
})();
