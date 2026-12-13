'use strict';
(() => {
const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const t = (zh,en) => `<span lang="zh">${zh}</span><span lang="en">${en}</span>`;
const L = () => root.lang === 'en';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const pressed = (buttons, active) => buttons.forEach(b=>b.setAttribute('aria-pressed',b===active));

if($('ticks')) $('ticks').innerHTML = Array.from({length:144},(_,i) =>
  `<path transform="rotate(${i*2.5} 300 300)" d="M300 36v${i%6 ? 6 : 13}"/>`
).join('');


function setLanguage(){
 document.title=L()?document.body.dataset.enTitle:zhTitle;
 $('heroCanvas')?.setAttribute('aria-label',L()?'AnkleFlow prototype. Drag or use the arrow keys to rotate.':'回步三维样机，拖动或按方向键旋转');
 dispatchEvent(new Event('ankle-language'));
}
const zhTitle=document.title;
setLanguage();
$('lang').onclick=()=>{
  root.lang=L()?'zh-CN':'en';
  try{localStorage.setItem('rs-lang',L()?'en':'zh')}catch{}
  setLanguage();
};

/* partner form */
const form=$('pform'),out=$('f-out');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
form.addEventListener('submit',async e=>{
 e.preventDefault();
 let bad=null;
 ['f-name','f-contact','f-ok'].forEach(id=>{const el=$(id);const ok=el.type==='checkbox'?el.checked:el.value.trim()!=='';el.setAttribute('aria-invalid',!ok);if(!ok&&!bad)bad=el});
 if(bad){out.innerHTML=t('请填写称呼、联系方式并勾选同意。','Please add your name and contact, and tick the consent box.');bad.focus();return}
 const rec={name:$('f-name').value.trim(),org:$('f-org').value.trim(),role:$('f-role').value,contact:$('f-contact').value.trim(),msg:$('f-msg').value.trim(),};
 const txt=`${rec.name}${rec.org?' · '+rec.org:''}\n${$('f-role').selectedOptions[0].textContent}\n${rec.contact}${rec.msg?'\n\n'+rec.msg:''}`.replace(/<[^>]+>/g,'');
 out.innerHTML=`<span class="ok">${t('留言已生成。','Your message is ready.')}</span> ${t('请复制后发给项目联系人。','Copy and send it to your project contact.')}<pre>${esc(txt)}</pre><button type="button" class="btn primary" id="f-copy">${t('复制留言','Copy message')}</button>`;
 $('f-send').disabled=false;
 $('f-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(txt);$('f-copy').innerHTML=t('已复制','Copied')}catch(err){$('f-copy').innerHTML=t('请手动选择复制','Select and copy by hand')}});
});


const menu=$('menu'), dialog=$('partner');
function closeMenu(){ menu.setAttribute('aria-expanded',false); }
menu.onclick=()=>menu.setAttribute('aria-expanded',menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
document.addEventListener('click',e=>{if(!menu.contains(e.target))closeMenu()});
dialog.querySelector('.close').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
dialog.addEventListener('close',()=>{
  if(location.hash==='#partner')history.replaceState(null,'',location.pathname+location.search);
});

function readHash(){
 const id=location.hash.slice(1);
 if(document.body.dataset.page==='home'){
   const old={why:'/problem/',science:'/science/',brand:'/brand/',about:'/team/',team:'/team/',product:'/product/'};
   for(const anchor of ['design','safety','postures','spec','app','clinicians','motion'])old[anchor]='/product/#'+anchor;
   if(Object.hasOwn(old,id)){location.replace(old[id]);return}
 }
 if(id==='partner'&&!dialog.open)dialog.showModal();
 if(id!=='partner'&&dialog.open)dialog.close();
}
all('a[href="#partner"]').forEach(a=>a.onclick=e=>{
 if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();dialog.showModal()}
});
readHash();
addEventListener('hashchange',readHash);

// The counts are nested thresholds in one trial arm. No individual records.
if ($('people')){
  const buttons=all('[data-people]');
  const dots=Array.from({length:82},(_,i)=>{
    const dot=document.createElement('i');
    dot.style.setProperty('--i',i);
    return $('people').appendChild(dot);
  });
  function showThreshold(b){
    const count=Number(b.dataset.people);
    pressed(buttons,b);
    $('percent').textContent=(count/82*100).toFixed(1)+'%';
    $('fraction').textContent=count+' / 82';
    dots.forEach((d,i)=>d.classList.toggle('counted',i<count));
  }
  buttons.forEach(b=>b.onclick=()=>showThreshold(b));
  showThreshold(buttons[0]);
}
if ($('rep-bars')){
  const buttons=all('[data-case]'),views=all('[data-reply]');
  const bars=Array.from({length:12},()=>$('rep-bars').appendChild(document.createElement('i')));
  function displayRecord(btn){
    const scenario=btn.dataset.case;
    const value={pain:7,busy:7,offline:null,done:12}[scenario];
    pressed(buttons,btn);
    $('reps').textContent=value??'—';
    $('rep-bars').classList.toggle('missing',value===null);
    bars.forEach((bar,i)=>bar.classList.toggle('filled',value!==null&&i<value));
    views.forEach(v=>v.hidden=v.dataset.reply!==scenario);
  }
  buttons.forEach(b=>b.onclick=()=>displayRecord(b));
  displayRecord(buttons[0]);
}
if ($('arm')){
  const slider=$('arm');
  function lever(){
    const arm=Number(slider.value), x=62+1.7*arm;
    $('beam').setAttribute('d','M62 112H'+x);
    $('dim').setAttribute('d','M62 158H'+x);
    $('vector').setAttribute('transform','translate('+x+' 0)');
    $('arm-mm').setAttribute('x',(62+x)/2);
    $('arm-mm').textContent=arm+' mm';
    $('torque').value=(10*arm/1000).toFixed(2)+' N·m';
    slider.setAttribute('aria-valuetext',arm+' mm, '+$('torque').value);
  }
  slider.addEventListener('input',lever);
  lever();
  const choices=all('details[data-illustration]');
  for (const choice of choices)choice.addEventListener('toggle',()=>{
    if(!choice.open)return;
    choices.filter(c=>c!==choice).forEach(c=>c.open=false);
    $('triz-image').src='/img/'+choice.dataset.illustration+'.png';
  });
}
if ('IntersectionObserver' in window && !motion.matches){
  const enter=new IntersectionObserver(events=>events.forEach(e=>{
    if(e.isIntersecting){
      e.target.classList.add('seen');
      enter.unobserve(e.target);
    }
  }),{rootMargin:'0px 0px 35px'});
  all('.block>.wrap').forEach(el=>{
    el.classList.add('reveal');
    enter.observe(el);
  });
}
})();
