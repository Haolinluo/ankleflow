/* The hero works as a three-position CAD gallery without WebGL. */
(() => {
  const stage = document.getElementById('hero3d');
  const canvas = document.getElementById('heroCanvas');
  if (!stage || !canvas) return;
  const frame = stage.parentElement;
  const poster = stage.querySelector('img');
  const views = [...document.querySelectorAll('[data-hero-angle]')];
  const explode = document.getElementById('heroExplode');
  const reset = document.getElementById('heroReset');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pictures = {0:'bed',30:'recline',55:'chair'};
  const studio = document.getElementById('studio');
  const expand = document.getElementById('heroExpand');
  const orbit = document.getElementById('spin');
  const progress = document.getElementById('progress');
  const instrument = document.getElementById('model3d');
  const slot = document.createElement('div');
  slot.className = 'instrument';
  let angle = 30, viewer = null, scrollFrame = 0;

  function status(name,value) {
    stage.classList.toggle(name,value);
    frame.classList.toggle(name,value);
  }
  function changeAngle(value) {
    angle = value;
    frame.style.setProperty('--dial',value+'deg');
    for (const btn of views) btn.setAttribute('aria-pressed', +btn.dataset.heroAngle === value);
    if (viewer) viewer.setAngle(angle);
    else if (poster) poster.src = 'img/side_'+pictures[angle]+'.png';
  }
  function separate(value) {
    progress.value = value;
    status('is-exploded',value>0);
    explode.setAttribute('aria-pressed',value>0);
    viewer?.setExplode(value/100);
  }
  function spin(active){
    orbit.setAttribute('aria-pressed',active);
    viewer?.setSpin(active);
  }
  function scroll() {
    if (!viewer || scrollFrame || motion.matches) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      const rect = stage.getBoundingClientRect();
      if (rect.height && rect.bottom > 0 && rect.top < innerHeight)
        viewer?.setScroll(Math.max(0, -rect.top / rect.height));
    });
  }
  function fallback() {
    viewer = null;
    if (studio.open) studio.close();
    separate(0);
    status('is-ready',false);
    status('is-dragging',false);
    status('is-fallback',true);
    removeEventListener('scroll',scroll);
    changeAngle(angle);
  }
  for (const btn of views) btn.addEventListener('click',()=>changeAngle(+btn.dataset.heroAngle));
  explode.addEventListener('click',()=>separate(+progress.value ? 0 : 100));
  reset.addEventListener('click',()=>{
    spin(false);
    separate(0);
    changeAngle(30);
    viewer?.reset();
  });
  expand.addEventListener('click',()=>{
    slot.style.height=instrument.offsetHeight+'px';
    instrument.replaceWith(slot);
    studio.appendChild(instrument);
    studio.showModal();
    viewer?.setScroll(0);
  });
  studio.querySelector('.close').onclick=()=>studio.close();
  studio.addEventListener('close',()=>{
    spin(false);
    slot.replaceWith(instrument);
    if (viewer) expand.focus({preventScroll:true});
    scroll();
  });
  progress.addEventListener('input',()=>separate(+progress.value));
  orbit.addEventListener('click',()=>spin(orbit.getAttribute('aria-pressed')!=='true'));
  motion.addEventListener('change',()=>spin(false));
  if (!window.mountViewer) return fallback();
  viewer = window.mountViewer(canvas,{
    src:'model/v72',hero:true,calf:false,yaw:3.75,pitch:.34,angle,
    onManual:()=>spin(false),
    onDrag:dragging=>status('is-dragging',dragging),
    onLoad(){status('is-ready',true);scroll();},
    onError:fallback
  });
  if (viewer) addEventListener('scroll',scroll,{passive:true});
})();
