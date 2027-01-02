'use strict';
const fs=require('node:fs'),path=require('node:path');
process.chdir(path.resolve(__dirname,'..'));
const dict={}, langs=['ar','en','ur','fr','de','es'];
for(const code of langs)dict[code]={};
for(const sheet of ['profile-copy','heritage-copy'])for(const line of fs.readFileSync('tools/'+sheet+'.txt','utf8').trim().split(/\r?\n/)){
  const [key,...copy]=line.split('|');
  if(!key||copy.length!==langs.length||dict.ar[key])throw Error(key);
  langs.forEach((lang,i)=>dict[lang][key]=copy[i]);
}
const label=(key,tag='span',attrs='')=>{
  if(!dict.ar[key])throw Error(key);
  return '<'+tag+' data-i18n="'+key+'" '+attrs+'>'+dict.ar[key]+'</'+tag+'>';
};
const symbol=(id)=>'<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#ic-'+id+'"/></svg>';
const mark=(name,alt='')=>'<img width="156" height="68" src="/assets/roma-b2b/brands/'+name+'-v1.webp" alt="'+alt+'">';
const media=(name,priority='lazy')=>'<img src="/assets/roma-b2b/stories/'+name+'-r1.webp" alt="" draggable="false" '+(priority==='high'?'fetchpriority="high"':'loading="lazy" decoding="async"')+'>';
const brands=['company','sante','konn','oggi','holy','ponca','yummy'];
const names=['ROMA','Santé','KONN','OGGI','The Holy Sauce','PONCA','Yummy Freezers'];
const packs=[['mango','orange','pomegranate'],['pomegranate','mango','orange'],['konn'],['oggi','grape'],['holy','green'],['ponca'],['yummy']];
const slide=(name,i)=>`<article class="scene ${name}" id="scene-${name}" ${i?'hidden':''}>
  <div class="scene-inner bound">
    <div class="words">
      <div class="kicker">${i?'<bdi dir="ltr">'+names[i]+'</bdi>':label('family')}</div>
      ${label(i?name:'headline',i?'h2':'h1')}
      ${label(i?name+'Desc':'intro','p')}
      <div class="buttons">
      ${i?'<button type="button" class="lightbtn" hidden data-range="'+name+'" aria-haspopup="dialog">'+label('range')+symbol('out')+'</button>':'<button class="lightbtn" type="button" data-select="1">'+label('discover')+symbol('arrow')+'</button>'}
      ${i?'<button type="button" class="plain" data-select="0">'+symbol('home')+label('who')+'</button>':'<a class="plain" href="#about">'+label('who')+symbol('down')+'</a>'}
      </div>
    </div>
    <div class="art" aria-hidden="true">
      <div class="sun"></div>
      <svg class="motion" viewBox="0 0 660 580" fill="none"><g stroke="currentColor" stroke-width="1.4"><ellipse cx="330" cy="290" rx="333" ry="170" transform="rotate(-27 330 290)"/><ellipse cx="330" cy="290" rx="300" ry="270" transform="rotate(25 330 290)" stroke-dasharray="2 10"/></g><g fill="currentColor"><path d="M119 100q0 29 29 29-29 0-29 29 0-29-29-29 29 0 29-29M550 396q0 31 31 31-31 0-31 31 0-31-31-31 31 0 31-31"/><circle cx="520" cy="74" r="7"/><circle cx="102" cy="421" r="5"/></g></svg>
      ${packs[i].map(n=>media(n,i?'lazy':'high')).join('')}
    </div>
  </div>
</article>`;
const exp=inner=>'<!-- roma:export -->'+inner+'<!-- /roma:export -->';
const nav=`<a href="#about">${label('who')}</a><a href="#brand-rail">${label('brands')}</a><a href="#articles">${label('journal')}</a>${exp('<a hidden href="#export">'+label('export')+'</a>')}<a href="#contact">${label('contact')}</a>`;
const portal=`<a class="portal" href="/business/login.html?lang=ar">${symbol('brief')}${label('portal')}${symbol('out')}</a>`;
const field=(name,type='text',other='')=>`<label>${label(name)}<input type="${type}" name="${name}" ${other}></label>`;
const lang=`<label class="languages">${symbol('world')}${label('language','span','class="sr"')}<select id="language">${Object.entries({ar:'العربية',en:'English',ur:'اردو',fr:'Français',de:'Deutsch',es:'Español'}).map(([code,title])=>'<option value="'+code+'">'+title+'</option>').join('')}</select>${symbol('down')}</label>`;
const {info,footer}=require('./heritage.cjs')({label,mark,media,symbol,brands,names,exp,wa:'https://wa.me/966539011012?text=%5BROMA-B2B%5D%0A%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%A3%D8%AA%D9%88%D8%A7%D8%B5%D9%84%20%D9%85%D9%86%20%D9%85%D9%88%D9%82%D8%B9%20%D9%85%D8%AC%D9%85%D9%88%D8%B9%D8%A9%20%D8%B1%D9%88%D9%85%D8%A7%20%D8%A7%D9%84%D8%AA%D8%AC%D8%A7%D8%B1%D9%8A%D8%A9%20%D9%88%D8%A3%D8%B1%D8%BA%D8%A8%20%D9%81%D9%8A%20%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D8%A7%D9%84%D8%AA%D9%88%D8%B1%D9%8A%D8%AF%20%D9%84%D9%82%D8%B7%D8%A7%D8%B9%20%D8%A7%D9%84%D8%A3%D8%B9%D9%85%D8%A7%D9%84.'});
const html=`<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<!-- roma:home-meta -->
<title>مجموعة روما التجارية | الأغذية والمشروبات في السعودية</title>
<meta name="description" content="تعرّف على مجموعة روما التجارية، إحدى شركات مجموعة العالمية، وعلاماتها في صناعة الأغذية والمشروبات وتوزيعها في السعودية.">
<link rel="canonical" href="https://b2b.romagroup.com.sa/">
<!-- /roma:home-meta -->
<meta name="theme-color" content="#004637">
<link rel="icon" href="/assets/roma-b2b/branding/roma-r-64.png" type="image/png">
</head>
<body id="top">
<svg class="sprite" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<symbol id="ic-brief" viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="15" rx="3"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M2 11q10 4 20 0M12 12v3"/></symbol>
<symbol id="ic-home" viewBox="0 0 24 24"><path d="m2 10 10-8 10 8M5 9v12h14V9M10 21v-7h4v7"/></symbol>
<symbol id="ic-arrow" viewBox="0 0 24 24"><path d="M3 12h18m-8-8 8 8-8 8"/></symbol>
<symbol id="ic-out" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></symbol>
<symbol id="ic-down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
<symbol id="ic-world" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/></symbol>
<symbol id="ic-menu" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></symbol>
<symbol id="ic-pause" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke-width="3"/></symbol>
<symbol id="ic-play" viewBox="0 0 24 24"><path d="M7 4v16l12-8Z" fill="currentColor"/></symbol>
<symbol id="ic-bubble" viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 1 0 18 10 10 0 0 1-4-1l-6 2 2-6a9 9 0 0 1 8-13Z"/><path d="M8 9h8m-8 5h5"/></symbol>
</svg>
<header class="mast">
<div class="bar bound"><a class="mark" href="/">${mark('roma','مجموعة روما التجارية')}</a>
<nav id="mainNav">${nav}</nav><div class="utilities">${lang}${portal}</div>
<button type="button" class="hamb" aria-label="قائمة التنقل" aria-expanded="false" aria-controls="mainNav">${symbol('menu')}</button>
</div></header>
<main>
<section id="brands" class="show" aria-label="Roma" aria-roledescription="Carousel">
<div class="stage" aria-live="off">${brands.map(slide).join('\n')}</div>
<div class="control-wrap bound"><div class="control">
<button type="button" data-change="-1">${label('previous','span','class="sr"')}${symbol('arrow')}</button>
<button type="button" data-change="1">${label('next','span','class="sr"')}${symbol('arrow')}</button>
<button class="playback" type="button" aria-controls="brands"><span class="playing">${label('pause','span','class="sr"')}${symbol('pause')}</span><span class="paused" hidden>${label('play','span','class="sr"')}${symbol('play')}</span></button>
<div class="position" dir="ltr"><b>01</b><i><span></span></i>07</div>
</div></div>
<div class="strip" id="brand-rail"><div class="bound rack">
<button type="button" class="rail-prev" data-rail="-1">${label('brandPrev','span','class="sr"')}${symbol('arrow')}</button>
<div class="viewport"><div class="logos">
${brands.slice(1).map((brand,i)=>`<button type="button" data-select="${i+1}" aria-pressed="false" aria-controls="scene-${brand}">${mark(brand,names[i+1])}</button>`).join('')}
</div></div>
<button type="button" class="rail-next" data-rail="1">${label('brandNext','span','class="sr"')}${symbol('arrow')}</button>
</div></div>
</section>
${info}
${exp(`<section id="export" hidden><div class="bound lead">
<div><div class="kicker">${label('export')}</div>${label('exportTitle','h2')}${label('exportText','p')}<div class="details"></div></div>
<form id="enquiry" method="post" action="/business/export-enquiry.php">
${field('name','text','minlength="2" maxlength="120" required autocomplete="name"')}${field('country','text','minlength="2" maxlength="100" required autocomplete="country-name"')}
${field('email','email','dir="ltr" maxlength="254" required autocomplete="email"')}${field('phone','tel','dir="ltr" maxlength="24" autocomplete="tel"')}
<label class="wide">${label('interests')}<textarea name="interests" minlength="3" maxlength="2000" required rows="3"></textarea></label>
<label class="wide consent"><input type="checkbox" name="consent" required>${label('consent')}</label>
<input name="website" type="text" tabindex="-1" autocomplete="off" hidden>
<button class="lightbtn wide" type="submit" disabled>${label('submit')}${symbol('arrow')}</button>
<div class="wide" role="status">${['pending','sent','failed'].map(k=>label(k,'span','hidden')).join('')}</div>
</form></div></section>`)}
</main>
${footer}
</body></html>
`;
fs.writeFileSync('index.html',html);
delete dict.ar;
fs.writeFileSync('tools/home-locale.json',JSON.stringify(dict,null,2)+'\n');
