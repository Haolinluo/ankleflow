'use strict';
(() => {
const $ = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const t = (zh,en) => `<span lang="zh">${zh}</span><span lang="en">${en}</span>`;
const L = () => root.lang === 'en';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const pressed = (buttons, active) => buttons.forEach(b=>b.setAttribute('aria-pressed',b===active));

const pins=[
 [24,36,t('小腿托舱','Calf cradle pod'),t('两块控制板和跖屈电机都在里面','Holds both control boards and the plantarflexion motor')],
 [37,38,t('状态光带','Status light strip'),t('设计为常亮，报警时变色','Designed to change colour on alert')],
 [60,47,t('跖屈 / 背屈轴','Plantar / dorsiflexion axis'),t('电机通过减速机构带动摇篮，脚板随之抬起或下压','A geared motor moves the cradle, carrying the footplate with it')],
 [79,49,t('分度板','Index plate'),t('背屈机械分档，第二道止挡','Mechanical dorsiflexion steps, a second stop')],
 [84,26,t('脚板与鞋','Footplate and shoe'),t('脚跟后方的转轴带动脚板侧倾，实际贴合度需要评估','A pivot behind the heel tilts the plate. Individual fit needs assessment')],
 [62,88,t('滚壳','Rocker shell'),t('以踝心为圆心，0° / 30° / 55° 三个着地面','Centred on the ankle; facets at 0°, 30° and 55°')],
 [19,86,t('折叠撑腿','Folding prop leg'),t('设计用于半躺和坐姿时支撑腿部','Intended to support the leg in reclined and seated positions')],
 [15,51,t('急停与手持器','E-stop and handset'),t('舱顶急停；手持器有急停和疼痛键','E-stop on top; handset with e-stop and pain key')],
 [38,58,t('接口面板','Port panel'),t('24 V 自锁电源、手持器、维护口，凹进护罩','Locking 24 V power, handset and service ports, recessed in the cover')]
];
const pinButtons = [], pinList = [];
function selectPin(i){
  pressed(pinButtons,pinButtons[i]);
  pressed(pinList,pinList[i]);
  $('pin-info').innerHTML = '<b>'+pins[i][2]+'</b>'+pins[i][3];
}
pins.forEach(([x,y,name],i)=>{
  const n = i+1;
  const button = document.createElement('button');
  button.innerHTML = '<small>'+n+'</small>'+name;
  button.id='part-'+n;
  const marker = document.createElement('button');
  marker.className='pin';
  marker.style.left=x+'%';
  marker.style.top=y+'%';
  marker.setAttribute('aria-labelledby',button.id);
  marker.textContent=n;
  marker.onclick=button.onclick=()=>selectPin(i);
  pinButtons.push($('anat').appendChild(marker));
  pinList.push($('plist').appendChild(button));
});
selectPin(2);

const spec=[
 [t('自由度','Degrees of freedom'),t('主动 2 轴，任意组合；可锁成单轴','2 active axes, any combination; can lock to one'),t('设计值','design')],
 [t('行程','Range'),t('跖屈 40° / 背屈 25°；内外翻各 25°','PF 40° / DF 25°; inversion and eversion 25° each'),t('软件限位','software limit')],
 [t('力矩','Torque'),t('跖屈背屈持续 15–20、峰值 ≥40 N·m；内外翻持续 8–10、峰值 ≥20 N·m','PF/DF 15–20 continuous, ≥40 N·m peak; INV/EV 8–10 continuous, ≥20 N·m peak'),t('目标','target')],
 [t('驱动','Drive'),t('关节电机 ×2；跖屈经 4:1 行星减速','2 joint motors; 4:1 planetary on plantarflexion'),t('设计值','design')],
 [t('传感','Sensing'),t('编码器、电流、温度 + 姿态传感器 ×4（机壳、脚板、小腿、可戴身上）','Encoders, current, temperature + 4 IMUs (housing, footplate, calf, wearable)'),t('设计值','design')],
 [t('姿势','Postures'),t('小腿倾角 · 卧床 0° / 半躺 30° / 坐椅 55°','Bed 0° / recline 30° / chair 55°'),t('设计值','design')],
 [t('尺寸','Size'),'385 × 245 × 424 mm',t('设计值','design')],
 [t('重量','Weight'),t('约 7.3 kg（目标 ≤6 kg）','About 7.3 kg (target ≤6 kg)'),t('估算','estimate')],
 [t('供电','Power'),t('DC 24 V 外接适配器，自锁插头，无电池','DC 24 V adapter, locking plug, no battery'),t('设计值','design')],
 [t('左右脚','Left or right'),t('整机翻面通用，自动识别左右','Flip the unit; it detects left or right'),t('设计值','design')]
];
$('spec-list').innerHTML=spec.map(s=>`<div><dt>${s[0]}</dt><dd>${s[1]}<em>${s[2]}</em></dd></div>`).join('');
const photos = {
  rocker:t('分度板与限位块配合，在设定角度形成机械止挡。','The index plate and a removable stop physically limit travel.'),
  strap:t('在小腿托前方设置急停按钮，手持器另设急停和疼痛反馈键。','The design places a stop button on the cradle and stop and pain controls on the handset.'),
  clock:t('线缆在转轴内盘绕，随转动收放，减少拉扯。','Coiled wiring inside the joint can unwind as the assembly turns.'),
  guard:t('底护板遮住滚壳下方的活动部件，减少接触缝隙。','A guard covers moving parts under the rocker to reduce exposed gaps.')
};
const gallery=all('[data-photo]');
function selectPhoto(b){
  pressed(gallery,b);
  $('detail-image').firstElementChild.src='/img/cu_'+b.dataset.photo+'.png';
  $('gallery-info').innerHTML=photos[b.dataset.photo];
}
gallery.forEach(b=>b.onclick=()=>selectPhoto(b));
selectPhoto(gallery[0]);

/* posture roll */
const svg=$('rollsvg'),rr=$('rollr'),ra=$('rolla'),play=$('rollplay');
const segs=[...document.querySelectorAll('#roll-seg button')];
const R=140,G=320,AY=G-R,X0=250;
const arc=(r,a0,a1)=>{const f=a=>[(r*Math.cos(a*Math.PI/180)).toFixed(1),(r*Math.sin(a*Math.PI/180)).toFixed(1)];const [x0,y0]=f(a0),[x1,y1]=f(a1);return `M${x0} ${y0} A${r} ${r} 0 0 0 ${x1} ${y1}`};
const tick=a=>{const c=Math.cos(a*Math.PI/180),n=Math.sin(a*Math.PI/180);return `<line x1="${(c*(R-24)).toFixed(1)}" y1="${(n*(R-24)).toFixed(1)}" x2="${(c*R).toFixed(1)}" y2="${(n*R).toFixed(1)}" stroke="#21d1bf" stroke-width="3"/>`};
const device=`<path d="M-205 -4 L-40 -56 L34 26 L-60 62 L-205 44 Z" fill="#2B2D2F"/>
<line x1="-180" y1="-6" x2="-50" y2="-46" stroke="#21d1bf" stroke-width="3"/>
<path d="M-215 -30 L-8 -18 L-8 16 L-215 24 Z" fill="#D9B48F"/>
<rect x="-160" y="-38" width="28" height="70" rx="7" fill="#16181A"/><rect x="-150" y="-38" width="5" height="70" fill="#21d1bf"/>
<path d="M0 0 L${arc(R,112,16).slice(1)} Z" fill="#2B2D2F"/>
<path d="${arc(88,104,24)}" fill="none" stroke="#C9CDD1" stroke-width="14"/>
<path d="${arc(R-11,112,16)}" fill="none" stroke="#16181A" stroke-width="22" stroke-linecap="round"/>
${[90,60,35].map(tick).join('')}
<rect x="40" y="-178" width="16" height="214" rx="6" fill="#16181A"/>
<path d="M2 22 L40 22 L40 -150 Q28 -170 14 -150 L4 -40 Z" fill="#4A4E54"/>
<line x1="34" y1="-140" x2="34" y2="0" stroke="#21d1bf" stroke-width="2.5"/>
<circle r="64" fill="#5B6066" stroke="#3A3D40" stroke-width="3"/><circle r="47" fill="#6E737A" stroke="#F3F3EF" stroke-width="4"/>`;
let cur=30,tgt=30,raf=0,auto=0;
const draw=phi=>{
 const rad=phi*Math.PI/180,ax=X0+R*rad;
 const pr=Math.min(1,Math.max(0,(phi-14)/14));
 const sx=ax+(-120*Math.cos(rad)-40*Math.sin(rad)),sy=AY+(-120*Math.sin(rad)+40*Math.cos(rad));
 svg.innerHTML=`<rect x="0" y="${G}" width="640" height="40" style="fill:var(--line)"/>
<line x1="0" y1="${G}" x2="640" y2="${G}" style="stroke:var(--ink)" stroke-width="2"/>
<ellipse cx="${ax}" cy="${G+2}" rx="70" ry="6" fill="#000" opacity=".12"/>
${pr>0?`<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${(sx-70).toFixed(1)}" y2="${G}" stroke="#5B6066" stroke-width="6" stroke-linecap="round" opacity="${pr}"/>`:''}
<g transform="translate(${ax.toFixed(1)} ${AY}) rotate(${phi.toFixed(2)})">${device}</g>
<line x1="0" y1="${AY}" x2="640" y2="${AY}" style="stroke:var(--ink)" stroke-width="1.5" stroke-dasharray="6 6" opacity=".55"/>
<g class="rl" font-family="Archivo, Noto Sans SC, sans-serif" font-size="15" font-weight="700" style="fill:var(--ink)">
<line x1="612" y1="${AY}" x2="612" y2="${G}" style="stroke:var(--ink)" stroke-width="1.5"/><line x1="604" y1="${AY}" x2="620" y2="${AY}" style="stroke:var(--ink)" stroke-width="1.5"/>
<text x="604" y="${AY+80}" text-anchor="end">179 mm</text>
<text x="16" y="${AY-12}">${L()?'Design reference':'踝心设计高度'}</text></g>
<circle cx="${ax.toFixed(1)}" cy="${AY}" r="10" fill="#21d1bf" stroke="#16181A" stroke-width="3"/>`;
};
const setUI=phi=>{
 const a=Math.round(phi);ra.textContent=a+'°';rr.value=a;
 segs.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.a===a));
};

const step=()=>{const d=tgt-cur;if(Math.abs(d)<.3){cur=tgt;raf=0}else{cur+=d*.12;raf=requestAnimationFrame(step)}draw(cur);setUI(cur)};
const go=a=>{tgt=a;if(motion.matches){cur=a;draw(cur);setUI(cur);return}if(!raf)raf=requestAnimationFrame(step)};
const stopAuto=()=>{clearInterval(auto);auto=0;play.setAttribute('aria-pressed','false')};
segs.forEach(b=>b.addEventListener('click',()=>{stopAuto();go(+b.dataset.a)}));
rr.addEventListener('input',()=>{stopAuto();tgt=cur=+rr.value;draw(cur);setUI(cur)});
const seq=[0,30,55,30];let si=0;
play.addEventListener('click',()=>{if(auto){stopAuto();return}play.setAttribute('aria-pressed','true');si=0;go(seq[si]);auto=setInterval(()=>{si=(si+1)%seq.length;go(seq[si])},1800)});
draw(cur);setUI(cur);


const panels=all('[data-panel]');
const panelMap={
  design:['anat',t('点击标记查看部件','Select a marker')],
  postures:['roll',t('结构运动示意','Motion diagram')],
  safety:['detail-image',t('安全设计细节','Design details')]
};
function showPanel(id){
  stopAuto();
  for (const btn of panels){
    const key=btn.dataset.panel, active=id===key;
    btn.setAttribute('aria-pressed',active);
    $(key).hidden=$(panelMap[key][0]).hidden=!active;
  }
  $('plate-label').innerHTML=panelMap[id][1];
}
panels.forEach(btn=>btn.onclick=()=>{
  showPanel(btn.dataset.panel);
  if(['#design','#safety','#postures'].includes(location.hash)) history.replaceState(null,'','#'+btn.dataset.panel);
});
new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)stopAuto()}).observe($('roll'));

// Load the real demo only when the visitor approaches it.
let demo=$('demo');
const demoURL=()=>{const lang=L()?'en':'zh';return '/demo/index.html?l='+lang+'#/today?lang='+lang};
function loadDemo(reset=false){
  if(!demo.hasAttribute('src')) demo.src=demoURL();
  else if(reset){
    // An in-app route can change just the hash. Start a fresh demo session.
    const fresh=demo.cloneNode(false);
    fresh.src=demoURL();
    demo.replaceWith(fresh);
    demo=fresh;
  }
}
const nearDemo=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){loadDemo();nearDemo.disconnect()}
},{rootMargin:'450px'});
nearDemo.observe(demo);
$('restart').onclick=()=>loadDemo(true);

function syncLanguage(){
  $('open-demo').href=demoURL();
  if(demo.hasAttribute('src'))loadDemo(true);
  draw(cur);
}
syncLanguage();
addEventListener('ankle-language',syncLanguage);
function navigate(){
 const id=location.hash.slice(1);
 if(id==='spec')$('spec').open=true;
 if(Object.hasOwn(panelMap,id)){
  showPanel(id);
  $('product').scrollIntoView({block:'start'});
 }
}
addEventListener('hashchange',navigate);
navigate();
})();
