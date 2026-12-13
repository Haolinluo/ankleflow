// Generate portable static pages, with no build step at the web host.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const read = name => readFileSync(new URL(name + '.html',import.meta.url),'utf8');
const pages = [
  ['home','首页','Home','居家踝关节康复训练器','Home ankle rehabilitation','回步正在研发居家踝关节训练器。了解双轴样机、居家康复研究和康复师端演示。'],
  ['problem','康复难题','The challenge','为什么居家康复难坚持？','Why home exercise is hard to sustain','从踝扭伤居家训练试验与访谈看患者、康复师在两次复诊之间遇到的难题。'],
  ['product','产品','Product','双轴样机与训练记录','The prototype and session records','操作回步双轴三维样机，模拟不同的中止情境，了解患者记录与康复师复核。'],
  ['science','科学原理','Science','设计背后的科学','Design science','移动施力点，观察力矩变化。通过三维样机了解支撑姿态、鞋托分离与 TRIZ 设计原则。'],
  ['team','团队','Team','从球场到回步','Our story','一群爱看球也爱打球的人，为什么开始做居家脚踝康复？'],
  ['brand','品牌','Brand','回步的名字与承诺','Our name and commitments','回步 AnkleFlow 的命名、标志，以及与联合国可持续发展目标相关的设计方向。']
];
const assets = {home:['model/viewer','model/hero'],science:['model/viewer','model/tour','model/science'],product:['model/viewer','model/tour','model/motion','product']};
const href = id => id==='home'?'/':'/'+id+'/';
const shell = read('shell');
for (let [page,,,zh,en,description] of pages){
  const nav=pages.map(([id,z,e])=>'<a href="'+href(id)+'"'+(id===page?' aria-current="page"':'')+'>[['+z+'|'+e+']]</a>').join('\n   ');
  const style={science:'science',product:'motion'}[page];
  const extras=(style?['tour',style].map(name=>'<link rel="stylesheet" href="/model/'+name+'.css">\n').join(''):'')+
    (assets[page]||[]).map(name=>'<script defer src="/'+name+'.js"></script>').join('\n');
  const content=read(page).replace(/\{\{include (\w+)\}\}/g,(_,name)=>read(name));
  const fields={title:zh+' · 回步 AnkleFlow',english:en+' · AnkleFlow',description,nav,page,extras,content,studio:page==='home'?read('studio'):''};
  const html=shell.replace(/\{\{(\w+)\}\}/g,(_,key)=>fields[key]??'{{'+key+'}}')
    .replace(/\{\{(arrow|up|paper|plus|orbit|play)\}\}/g,'<svg class="icon" aria-hidden="true"><use href="#i-$1"/></svg>')
    .replace(/\[\[([^|]+?)\|([^|]+?)\]\]/g,'<span lang="zh">$1</span><span lang="en">$2</span>');
  if (html.includes('{{')||html.includes('[['))throw Error('Template marker left over in '+page);
  const dir=new URL('../AnkleFlow-website'+href(page),import.meta.url);
  mkdirSync(dir,{recursive:true});
  writeFileSync(new URL('index.html',dir),html);
}
