/* Teaching views of the public v7.2 assembly. No session data leaves this page. */
(() => {
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const en = () => document.documentElement.lang === 'en';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = t => (1 - Math.cos(Math.PI * Math.min(1, Math.max(t, 0)))) / 2;

  // Each explanation runs once on entry. Preserve its position on pause or scroll.
  function timeline(container, button, render) {
    let position = 0, previous, frame, visible = false, playing = false;
    function labels() {
      const label = playing ? (en() ? 'Pause' : '暂停') :
        position >= 1 ? (en() ? 'Replay' : '重播') : (en() ? 'Play' : '播放');
      button.setAttribute('aria-label', label);
      button.title = label;
      button.classList.toggle('running', playing);
    }
    function schedule() {
      if (visible && playing && !document.hidden && !frame) frame = requestAnimationFrame(tick);
    }
    function tick(time) {
      frame = 0;
      if (!playing || !visible || document.hidden) return;
      if (previous != null) position = Math.min(1, position + Math.min(time-previous, 100)/5100);
      previous = time;
      render(position);
      if (position === 1) stop();
      else schedule();
    }
    function stop(finished = false) {
      playing = false;
      if (finished) position = 1;
      labels();
    }
    function start() {
      if (position === 1) position = 0;
      previous = null;
      playing = true;
      labels();
      schedule();
    }
    function restart() {
      position = 0;
      render(0);
      if (!reduced.matches) start();
      else stop();
    }
    button.addEventListener('click', () => playing ? stop() : start());
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .25;
      previous = null;
      schedule();
    }, {threshold:[0,.25]}).observe(container);
    document.addEventListener('visibilitychange', () => { previous = null; schedule(); });
    reduced.addEventListener('change', () => { if (reduced.matches) stop(); });
    window.addEventListener('ankle-language', labels);
    labels();
    return {stop, restart};
  }

  const lever = $('force'), slider = $('arm');
  let foot;
  function updateForce(mm) {
    slider.value = mm;
    $('arm-value').textContent = $('arm-mm').textContent = mm + ' mm';
    $('torque').value = (10 * mm / 1000).toFixed(2) + ' N·m';
    slider.setAttribute('aria-valuetext', mm + ' mm, ' + $('torque').value);
    foot?.setForceX(mm);
    // The line diagram is also functional if WebGL or the mesh is unavailable.
    const x = 62 + 1.7 * mm;
    $('beam').setAttribute('d', 'M62 112H' + x);
    $('dim').setAttribute('d', 'M62 158H' + x);
    $('vector').setAttribute('transform', 'translate(' + x + ' 0)');
    $('arm-mm').setAttribute('x', (62+x)/2);
  }
  function annotateForce(w, h, project) {
    // Millimetres in the sagittal plane of the CAD model. O lies on the PF bearing.
    const xy = (x,z) => {
      const [u,v] = project([x,0,z]);
      return [u*480/w, v*260/h];
    };
    const mm = +slider.value;
    const [ox,oy] = xy(0,230), [x,y] = xy(mm,141);
    const top = xy(mm,289)[1];
    $('force-origin').setAttribute('transform', 'translate('+ox+' '+oy+')');
    $('force-guides').setAttribute('d', 'M'+ox+' '+oy+'V'+y);
    $('force-arm').setAttribute('d', 'M'+ox+' '+oy+'H'+x);
    $('force-arrow').setAttribute('transform','translate('+x+' '+y+')');
    $('force-line').setAttribute('d', 'M0 '+(top-y)+'V-10');
    $('force-newtons').setAttribute('y',top-y-9);
  }
  const forceDemo = timeline(lever, $('force-play'), t => {
    const mm = Math.round(100 + 100*ease((t-.12)/.76));
    if (+slider.value !== mm) updateForce(mm);
  });
  slider.addEventListener('input', () => { forceDemo.stop(true); updateForce(+slider.value); });
  function diagram() {
    lever.classList.remove('has-model');
    foot = null;
  }
  foot = window.mountViewer?.($('force-model'), {
    src:'/model/v72', calf:false, angle:90, yaw:Math.PI, pitch:.075,
    parts:parts => parts.filter(p => p.group === 2),
    landmarks:[[-113,0,78],[232,0,325]],
    mechanism:{overlay:annotateForce},
    onLoad() { lever.classList.add('has-model'); },
    onError:diagram
  });
  foot?.setJoints(0,0,2);
  updateForce(+slider.value);
  forceDemo.restart();

  const figure = document.querySelector('.triz-visual'), canvas = $('study-model');
  const shoe = new Set([30,32,33,34]);
  const poses = all('[data-pose]'), gaps = all('[data-gap]');
  const panels = all('[data-demo]');
  let model, study = 'posture', ready = false;
  function caption(key) {
    for (const note of all('[data-note]')) note.hidden = note.dataset.note !== key;
  }
  function select(buttons, selected) {
    for (const b of buttons) {
      const active = b === selected;
      if (b.getAttribute('aria-pressed') !== String(active)) b.setAttribute('aria-pressed', active);
    }
  }
  // Project rays from the same bearing as the CAD. The label shows the physical
  // inclination in the model, independent of the camera's perspective.
  function angleGuide(w,h,project,joints,angle) {
    if (study !== 'posture') return;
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

  // The trace and the mesh use one illustrative signal, with no sensor input.
  const lift=t=>Math.sin(t*2*Math.PI);
  const sample=t=>[220*t,20-16*lift(t)];
  $('flag-curve').setAttribute('d','M'+Array.from({length:81},(_,i)=>sample(i/80)).join('L'));
  function mark(value) {
    if (value) {
      for (const attr of ['cx','cy']) $('flag-pin').setAttribute(attr,$('flag-now').getAttribute(attr));
    }
    $('flag-pin').setAttribute('visibility',value?'visible':'hidden');
    $('clear-label').hidden=!value;
    $('flag-label').hidden=value;
    caption(value?'flagged':'feedback');
  }
  function show(t) {
    if (study === 'posture') {
      const angle = 30*ease((t-.09)/.28) + 25*ease((t-.59)/.28);
      model.setAngle(angle,true);
      select(poses, poses[angle < 15 ? 0 : angle < 42.5 ? 1 : 2]);
    } else if (study === 'split') {
      const gap = ease((t-.1)/.65);
      model.setExplode(gap,true);
      select(gaps, gaps[gap < .5 ? 0 : 1]);
    } else {
      model.setJoints(-12*lift(t),0,1);
      const [x,y]=sample(t);
      $('flag-now').setAttribute('cx',x);
      $('flag-now').setAttribute('cy',y);
    }
  }
  const studyDemo = timeline(figure, $('study-play'), show);
  function switchStudy(key) {
    figure.dataset.study = study = key;
    if (key === 'feedback') mark(false);
    else caption(key);
    $('triz-image').src = '/img/'+({posture:'side_bed',split:'lat',feedback:'cu_strap'})[key]+'.png';
    for (const tools of all('[data-tools]')) tools.hidden = tools.dataset.tools !== key;
    if (!ready) return;
    model.setJoints(0,0,0);
    model.setFocus(key === 'split' ? shoe : null);
    model.setExplode(0,true);
    model.setAngle(key === 'posture' ? 0 : key === 'split' ? 55 : 30,true);
    model.setView(...(key === 'split' ? [3.42,.22] : [3.56,.25]));
    studyDemo.restart();
  }
  for (const panel of panels) panel.addEventListener('toggle', () => {
    if (!panel.open) return;
    for (const other of panels) if (other !== panel) other.open = false;
    if (study !== panel.dataset.demo) switchStudy(panel.dataset.demo);
  });
  for (const button of poses) button.addEventListener('click', () => {
    studyDemo.stop(true);
    model.setAngle(+button.dataset.pose);
    select(poses,button);
  });
  for (const button of gaps) button.addEventListener('click', () => {
    studyDemo.stop(true);
    model.setExplode(+button.dataset.gap);
    select(gaps,button);
  });
  $('report-discomfort').addEventListener('click', () => {
    studyDemo.stop(true);
    mark($('clear-label').hidden);
  });
  $('study-play').addEventListener('click', () => { if (study === 'feedback') mark(false); });
  function language() {
    canvas.setAttribute('aria-label', en() ? '3D prototype. Drag or use the arrow keys to rotate.' : '三维样机，可拖动或用方向键旋转');
  }
  window.addEventListener('ankle-language',language);
  language();
  model = window.mountViewer?.(canvas,{
    src:'/model/v72', calf:false, angle:0, yaw:3.56, pitch:.25,
    mechanism:{pf:12,inv:0,overlay:angleGuide},
    // Translate the shoe and heel cup together. Keep all other parts assembled.
    parts:parts => parts.map(p=>({...p,delta:shoe.has(p.id)?[79,113,0]:[0,0,0]})),
    onLoad() {
      ready = true;
      figure.classList.add('has-model');
      switchStudy(study);
    },
    onError() {
      ready = false;
      studyDemo.stop();
      figure.classList.remove('has-model');
      caption(study);
    }
  });
})();
