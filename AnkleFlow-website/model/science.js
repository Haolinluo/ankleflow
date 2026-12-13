/* A single WebGL assembly follows the current passage in the document. */
(() => {
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const lab = document.querySelector('.lab'), canvas = $('study-model');
  const chapters = all('.chapter'), links = all('.chapter-nav a'), controls = all('[data-tools]');
  const play = $('study-play'), arm = $('arm'), cycle = $('cycle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const en = () => document.documentElement.lang === 'en';
  const clamp = t => Math.max(0, Math.min(1,t));
  const ease = t => (1 - Math.cos(Math.PI*clamp(t)))/2;
  const shoe = new Set([30,32,33,34]);
  const scenes = {
    axes:     {camera:[4.09,.64], duration:8100, still:.36},
    force:    {camera:[Math.PI,.075], duration:5800, still:0},
    posture:  {camera:[3.56,.25], duration:7200, still:.48},
    split:    {camera:[3.42,.22], duration:4600, still:1},
    feedback: {camera:[3.7,.32], duration:7600, still:.24}
  };
  let current=-1, key, viewer, ready=false, visible=false;
  let time=0, playing=false, frame=0, previous, transition, state;
  const orbit=t=>[-15*Math.cos(2*Math.PI*t),12*Math.sin(2*Math.PI*t)];
  const lift=t=>Math.sin(t*2*Math.PI);

  // All angles are illustrative. The graph uses the same phase as the footplate.
  function pose(t) {
    const p={angle:30,pf:0,inv:0,gap:0,cut:0};
    if(key==='axes'){
      const amplitude=ease(t/.12)*ease((1-t)/.12);
      const [a,b]=orbit(clamp((t-.12)/.76));
      p.pf=amplitude*a;
      p.inv=amplitude*b;
    } else if(key==='force'){
      p.angle=90;
      p.cut=1;
    } else if(key==='posture'){
      p.angle=30*ease((t-.09)/.28)+25*ease((t-.59)/.28);
    } else if(key==='split'){
      p.angle=55;
      p.gap=ease((t-.08)/.78);
    } else p.pf=-12*lift(t);
    return p;
  }

  const sample=t=>[220*t,20-16*lift(t)];
  $('flag-curve').setAttribute('d','M'+Array.from({length:81},(_,i)=>sample(i/80)).join('L'));
  function mark(value) {
    if(value) for(const attr of ['cx','cy']) $('flag-pin').setAttribute(attr,$('flag-now').getAttribute(attr));
    $('flag-pin').setAttribute('visibility',value?'visible':'hidden');
    $('clear-label').hidden=$('has-flag').hidden=!value;
    $('flag-label').hidden=$('await-flag').hidden=value;
  }
  function slider(el,n){
    el.value=n;
    el.style.setProperty('--fill', (n-el.min)*100/(el.max-el.min)+'%');
  }
  function force(mm){
    slider(arm,mm);
    $('arm-value').textContent=$('arm-mm').textContent=mm+' mm';
    $('torque').value=(10*mm/1000).toFixed(2)+' N·m';
    arm.setAttribute('aria-valuetext',mm+' mm, '+$('torque').value);
    viewer?.setForceX(mm);
    if(ready)return;
    const x=62+1.7*mm;
    $('beam').setAttribute('d','M62 112H'+x);
    $('dim').setAttribute('d','M62 158H'+x);
    $('vector').setAttribute('transform','translate('+x+' 0)');
    $('arm-mm').setAttribute('x',(62+x)/2);
  }
  const degrees=n=>Math.round(n)+'°';
  const poses=all('[data-pose]'), gaps=all('[data-gap]');
  function poster(name){
    const url='/img/science-'+name+'.webp';
    if($('lab-photo').getAttribute('src')!==url)$('lab-photo').src=url;
  }
  function readout(p,manualArm){
    if(key==='axes'){
      slider(cycle,Math.round(time*100));
      $('axis-lift').textContent=degrees(-p.pf);
      $('axis-tilt').textContent=degrees(p.inv);
    } else if(key==='force'){
      force(manualArm??(100+Math.round(100*ease((time-.1)/.8))));
    } else if(key==='posture'){
      const nearest=p.angle<15?0:p.angle<42.5?30:55;
      $('pose-value').textContent=degrees(p.angle);
      for(const b of poses)b.setAttribute('aria-pressed',+b.dataset.pose===nearest);
      if(!ready)poster('angle-'+nearest);
    } else if(key==='split'){
      if(!ready)poster(p.gap>.5?'split':'assembled');
      for(const b of gaps)b.setAttribute('aria-pressed',+b.dataset.gap===Math.round(p.gap));
    } else {
      const [x,y]=sample(time);
      $('flag-now').setAttribute('cx',x);
      $('flag-now').setAttribute('cy',y);
    }
  }

  // Camera, part positions and the cut plane travel together even if the reader
  // changes direction halfway through the transition.
  function render(manualArm){
    const p=pose(time);
    if(transition){
      const {from,start,end,elapsed}=transition;
      const k=ease(elapsed/transition.duration);
      for(const field of Object.keys(p))p[field]=from[field]+(p[field]-from[field])*k;
      if(start)viewer.setView(start[0]+(end[0]-start[0])*k,start[1]+(end[1]-start[1])*k);
      if(k===1){
        transition=null;
        lab.classList.remove('turning');
      }
    }
    state=p;
    if(viewer){
      viewer.setAngle(p.angle,true);
      viewer.setExplode(p.gap,true);
      viewer.setIsolation(p.cut);
      viewer.setJoints(p.pf,p.inv,key==='force'?2:key==='axes'||key==='feedback'?1:0);
    }
    readout(p,manualArm);
  }
  function labels(){
    const action=playing?(en()?'Pause':'暂停'):time===1?(en()?'Replay':'重播'):(en()?'Play':'播放');
    play.setAttribute('aria-label',action);
    play.title=action;
    play.classList.toggle('running',playing);
    canvas.setAttribute('aria-label', key==='force' ? (en()?'Side view of the lever arm':'力臂侧视图') :
      (en()?'3D model. Drag or use arrow keys to rotate.':'三维样机，可拖动或用方向键旋转'));
  }
  function schedule(){
    if(!frame && visible && !document.hidden && (playing||transition))frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!visible || document.hidden)return;
    const dt=previous==null?0:Math.min(100,now-previous);
    previous=now;
    if(transition)transition.elapsed+=dt;
    else if(playing)time=clamp(time+dt/scenes[key].duration);
    else return;
    render();
    if(time===1&&playing){playing=false;labels();}
    schedule();
  }
  function cue(t,autoplay,moveCamera){
    time=t;
    playing=autoplay;
    previous=null;
    transition=null;
    if(ready){
      const end=scenes[key].camera;
      if(reduced.matches){
        if(moveCamera)viewer.setView(...end);
      } else {
        const start=moveCamera?viewer.getView():null;
        if(start)start[0]=end[0]+Math.atan2(Math.sin(start[0]-end[0]),Math.cos(start[0]-end[0]));
        transition={start,end,elapsed:0,duration:moveCamera?940:570,from:state};
      }
    }
    lab.classList.toggle('turning',!!transition&&moveCamera);
    render();
    labels();
    schedule();
  }
  function activate(index,refresh=false){
    if(index===current&&!refresh)return;
    const first=current<0||refresh;
    current=index;
    key=chapters[index].dataset.scene;
    lab.dataset.scene=key;
    canvas.tabIndex=key==='force'?-1:0;
    controls.forEach(el=>el.hidden=el.dataset.tools!==key);
    chapters.forEach((chapter,i)=>chapter.classList.toggle('active',i===current));
    links.forEach((a,i)=>i===current?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
    if(!ready && key==='axes')poster('axes');
    if(!ready && key==='feedback')poster('angle-30');
    if(key==='feedback')mark(false);
    viewer?.setFocus(key==='split'?shoe:null);
    if(key!=='force')viewer?.setForceX(0);
    if(first && viewer)viewer.setView(...scenes[key].camera);
    const auto=!reduced.matches && (ready||key==='force'||key==='feedback');
    if(first)state=pose(auto?0:scenes[key].still);
    cue(auto?0:scenes[key].still,auto,!first);
  }

  // The reading line is halfway down the available text area, below the
  // pinned stage on mobile. The normal document scroll also handles deep links.
  let scrollFrame=0;
  function readPage(){
    scrollFrame=0;
    const top=parseFloat(getComputedStyle(lab).top);
    const pinned=parseFloat(getComputedStyle(chapters[0]).scrollMarginTop)||0;
    const line=(innerHeight+top+pinned)/2;
    const boxes=chapters.map(ch=>ch.getBoundingClientRect());
    const inView=boxes[0].top<innerHeight && boxes.at(-1).bottom>top+pinned;
    if(visible!==inView){visible=inView;previous=null;}
    let index=0;
    while(index+1<boxes.length && boxes[index+1].top<=line)index++;
    activate(index);
    schedule();
  }
  function requestRead(){if(!scrollFrame)scrollFrame=requestAnimationFrame(readPage);}
  window.addEventListener('scroll',requestRead,{passive:true});
  window.addEventListener('resize',requestRead);
  window.addEventListener('pageshow',requestRead);
  window.addEventListener('ankle-language',()=>{labels();requestRead();});
  new ResizeObserver(requestRead).observe(document.querySelector('.chapters'));
  document.addEventListener('visibilitychange',()=>{previous=null;requestRead();});
  reduced.addEventListener('change',()=>{if(reduced.matches)activate(current,true);});
  readPage();
  document.querySelector('.chapters').classList.add('engaged');

  play.addEventListener('click',()=>{
    if(key==='feedback')mark(false);
    if(time===1)return cue(0,true,false);
    playing=!playing;
    previous=null;
    labels();
    schedule();
  });
  $('lab-reset').addEventListener('click',()=>{
    if(key==='feedback')mark(false);
    cue(0,false,true);
  });
  function takeOver(){
    playing=false;
    transition=null;
    lab.classList.remove('turning');
    labels();
  }
  cycle.addEventListener('input',()=>{
    time=+cycle.value/100;
    takeOver();
    render();
  });
  arm.addEventListener('input',()=>{
    time=1;
    takeOver();
    viewer?.setView(...scenes.force.camera);
    render(+arm.value);
  });
  poses.forEach(b=>b.addEventListener('click',()=>cue(({0:0,30:.48,55:1})[b.dataset.pose],false,false)));
  gaps.forEach(b=>b.addEventListener('click',()=>cue(+b.dataset.gap,false,false)));
  $('report-discomfort').addEventListener('click',()=>{
    const add=$('clear-label').hidden;
    if(add){playing=false;labels();}
    mark(add);
  });

  // The annotation coordinates use the same camera and joint matrices as WebGL.
  let ring;
  function overlay(w,h,project,joints,angle){
    if(key==='axes'){
      ring??=Array.from({length:65},(_,i)=>joints(...orbit(i/64))[2]);
      const toe=[192,0,132], [x,y]=project(toe,2);
      $('axis-guide').setAttribute('viewBox','0 0 '+w+' '+h);
      $('axis-trace').setAttribute('d','M'+ring.map(matrix=>project(toe,2,matrix)).join('L'));
      $('axis-point').setAttribute('cx',x);
      $('axis-point').setAttribute('cy',y);
    } else if(key==='force'){
      const [ox,oy]=project([0,0,230]), [x,y]=project([+arm.value,0,141]);
      const top=project([+arm.value,0,289])[1];
      document.querySelector('.force-guide').setAttribute('viewBox','0 0 '+w+' '+h);
      $('force-origin').setAttribute('transform','translate('+ox+' '+oy+')');
      $('force-guides').setAttribute('d','M'+ox+' '+oy+'V'+y);
      $('force-arm').setAttribute('d','M'+ox+' '+oy+'H'+x);
      $('force-arrow').setAttribute('transform','translate('+x+' '+y+')');
      $('force-line').setAttribute('d','M0 '+(top-y)+'V-10');
      $('force-newtons').setAttribute('y',top-y-9);
    } else if(key==='posture')angleGuide(w,h,project,angle);
  }
  function angleGuide(w,h,project,angle) {
    const rad=angle*Math.PI/180;
    const origin=project([0,-166,230]);
    const ray=(length,a)=>project([length*Math.sin(a-rad),-166,230+length*Math.cos(a-rad)]);
    $('angle-guide').setAttribute('viewBox','0 0 '+w+' '+h);
    $('angle-origin').setAttribute('cx',origin[0]);
    $('angle-origin').setAttribute('cy',origin[1]);
    $('angle-base').setAttribute('d','M'+origin+'L'+ray(143,0));
    $('angle-leg').setAttribute('d','M'+origin+'L'+ray(162,rad));
    const arc=Array.from({length:21},(_,i)=>ray(73,rad*i/20));
    $('angle-arc').setAttribute('d','M'+arc.join('L'));
    const [x,y]=ray(134,rad/2);
    $('angle-tag').setAttribute('transform','translate('+Math.max(24,Math.min(w-24,x))+' '+Math.max(14,Math.min(h-14,y))+')');
    $('inclination').textContent=Math.round(angle)+'°';
  }

  viewer=window.mountViewer?.(canvas,{
    src:'/model/v72',calf:false,angle:state.angle,
    yaw:scenes[key].camera[0],pitch:scenes[key].camera[1],
    mechanism:{pf:15,inv:12,overlay},
    footDetail:[[-113,0,78],[232,0,334]],
    parts:parts=>parts.map(p=>({...p,delta:shoe.has(p.id)?[79,113,0]:[0,0,0]})),
    onManual(){if(transition)transition.start=null;},
    onLoad(){
      ready=true;
      lab.classList.add('ready');
      activate(current,true);
    },
    onError(){
      ready=false;
      viewer=null;
      lab.classList.remove('ready');
      activate(current,true);
    }
  });
})();
