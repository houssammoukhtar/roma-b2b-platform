/* Shared outline glyphs are decorative. Accessible names stay on native controls. */
(() => {
  'use strict';
  if (window.RomaUI) return;
  const paths = {
    grid:'M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm11 0h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Zm11 0h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Z',
    list:'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',
    search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    filter:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
    arrow:'M3 12h17m-7-7 7 7-7 7', chevron:'m9 5 7 7-7 7',
    box:'m12 2 9 5v10l-9 5-9-5V7Zm0 20V12M3 7l9 5 9-5M7.5 4.5l9 5V13',
    tag:'M3 4v8l9 9 9-9-9-9H4a1 1 0 0 0-1 1Zm5 3a1 1 0 1 0 0 2 1 1 0 1 0 0-2Z',
    layers:'m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5',
    check:'m4 12 5 5L20 6', close:'M6 6l12 12M18 6 6 18',
    rotate:'M20 4v6h-6M4 20v-6h6M4 9a8.5 8.5 0 0 1 15-3l1 4M4 14l1 4a8.5 8.5 0 0 0 15-3',
    info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.2',
    hash:'M4 8h17M3 16h17M10 3 7 21M17 3l-3 18',
    eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    bottle:'M9 3h6m-5 0v4l-3 4v8q0 2 2 2h6q2 0 2-2v-8l-3-4V3M7 12h10M7 17h10',
    heart:'M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6Z',
    truck:'M3 16V5h12v11M3 16h1m5 0h7m4 0h2v-5l-3-3h-4M9 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm11 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    file:'M5 3h9l5 5v13H5ZM14 3v6h5m-11 4h7m-7 4h5',
    files:'M8 3h8l4 4v11H8ZM4 7v14h12M11 10h6m-6 4h4',
    clipboard:'M9 5H6Q4 5 4 7v12q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9Zm0 10 2 2 4-4',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
    person:'M16 7.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4.5 20c.5-7 14.5-7 15 0',
    users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm-11 12c0-7 14-7 14 0m1-16a4 4 0 0 1 0 8m1 4q4 0 4 4',
    comment:'M6 3h12q3 0 3 3v9q0 3-3 3H9l-6 3V6q0-3 3-3Zm2 6h8m-8 4h5',
    wallet:'M20 8H5a2 2 0 0 1 0-4l12-1v5M3 6v12q0 2 2 2h15V8m1 4h-5a2 2 0 1 0 0 4h5Z',
    calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM8 3v4m8-4v4M3 10h18M7 15h3m4 0h3',
    shield:'M12 2 4 5v6c0 6 4 9 8 11 4-2 8-5 8-11V5Zm-3.5 10 2.5 2.5 5-5',
    card:'M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M7 15h4',
    checkCircle:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 12l3 3 5-6',
    bank:'m12 3 9 5H3ZM3 21h18M6 12v5m6-5v5m6-5v5',
    activity:'M2 12h5l3-9 4 18 3-9h5',
    inbox:'M3 12 6 4h12l3 8v8H3ZM3 12h5l2 3h4l2-3h5',
    download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    zoom:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5M7 10.5h7M10.5 7v7',
    edit:'m4 16 12-12q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4',
    plus:'M4 12h16M12 4v16',building:'M4 21V4h11v17m0-12h5v12M2 21h20M8 8h3m-3 4h3m-2 4v5',
    send:'m3 3 18 9-18 9 3-9Zm3 9h15',
    history:'M3 5v5h5m-5 0a9 9 0 1 1 2 8m7-11v5l4 2',
    bookmark:'M6 3h12v18l-6-4-6 4Z',alert:'M12 3 2 21h20Zm0 7v4m0 3v.2',
    phone:'M4 3h4l2 5-2 2q2 4 6 6l2-2 5 2v4q0 2-4 1Q6 18 3 7q-1-4 1-4Z',
    lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2Zm1 0V8a5 5 0 0 1 10 0v2m-5 4v3',
    home:'m3 10 9-7 9 7v10H3Zm6 10v-7h6v7', menu:'M3 6h18M3 12h12M3 18h18',
    key:'M11 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Zm0 0h11m-2 0v4m-4-4v3',
    globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3q-8 9 0 18 8-9 0-18Z',
    logout:'M10 4H4v16h6m0-8h11m-4-4 4 4-4 4',
    store:'M3 9 5 3h14l2 6q-2 5-6 1-3 4-6 0-4 4-6-1Zm2 4v8h14v-8m-9 8v-6h4v6'
  };
  function icon(name) {
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    for (const [key,value] of Object.entries({viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor','stroke-width':1.85,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'})) svg.setAttribute(key,value);
    svg.setAttribute('class','roma-symbol');
    svg.dataset.glyph=name;
    const path=document.createElementNS(ns,'path');
    path.setAttribute('d',paths[name]||paths.grid);
    svg.append(path);
    return svg;
  }
  window.RomaUI=Object.freeze({icon});
  // Separate back-office templates supply a logo but no customer header.
  const legacyBrand = document.querySelector('aside .cc-brand,aside .ops-brand,aside .cms-brand,aside .brand:has(.roma-admin-logo),.top-inner .brand:has(.roma-admin-logo),.integration-header-start > strong');
  if (legacyBrand && !document.querySelector('.roma-legacy-affiliation')) {
    const lang = new URLSearchParams(location.search).get('lang') || document.documentElement.lang;
    const caption = document.createElement('small');
    caption.className = 'roma-legacy-affiliation';
    caption.dir = 'auto';
    caption.lang = ['ar','en','ur'].includes(lang) ? lang : 'ar';
    caption.textContent = {ar:'إحدى شركات مجموعة العالمية',en:'A member of Al Alamia Group',ur:'العالمیہ گروپ کی رکن کمپنی'}[caption.lang];
    if (legacyBrand.closest('aside')) legacyBrand.after(caption);
    else legacyBrand.append(caption);
  }
  const add=(el,name)=>{
    if(el && !el.querySelector(':scope > svg.roma-symbol')) el.prepend(icon(name));
  };
  const drawMenu=()=>{
    document.querySelectorAll('.roma-nav-dialog .roma-nav-items :is(a,button), #staffHeaderLinks a').forEach(item=>{
      const route=item.getAttribute('href')||'';
      const map=[['staffSignOut','logout'],['login','person'],['apply','clipboard'],['status','activity'],['catalog','grid'],['brands','tag'],['trade','truck'],['contact','phone'],['about','building'],['accounting','wallet'],['follow_up','comment'],['profile','person'],['integration','layers'],['review','files'],['management','users'],['#how','info']];
      add(item,map.find(([key])=>route.includes(key)||item.id===key)?.[1]||(route?'home':'grid'));
    });
  };
  const keep=(el,name)=>{
    if(!el)return;
    const render=()=>add(el,name);
    render();
    new MutationObserver(render).observe(el,{childList:true});
  };
  const menu=document.querySelector('.roma-nav-dialog');
  if(menu?.matches('dialog')){
    const close=menu.querySelector('.roma-nav-close');
    if(close)close.replaceChildren(icon('close'));
    new MutationObserver(()=>{if(menu.open)drawMenu()}).observe(menu,{attributes:true,attributeFilter:['open']});
  }
  if (document.querySelector('.integration-header-start')) {
    add(document.querySelector('.integration-header-start .roma-nav-back'),'home');
    for (const a of document.querySelectorAll('.integration-navigation a')) add(a,'layers');
  }
  keep(document.querySelector('.roma-nav-toggle'),'menu');
  add(document.querySelector('.roma-editorial-primary'),'building');
  add(document.querySelector('.roma-editorial-secondary'),'grid');
  document.querySelectorAll('.roma-trade-steps h2 a').forEach(link=>link.append(icon('arrow')));
  add(document.querySelector('.roma-editorial-note'),'info');
  for (const [i,item] of document.querySelectorAll('.roma-trade-steps li > span').entries()) {
    add(item,['grid','building','clipboard','comment'][i]);
  }
  for(const btn of document.querySelectorAll('.roma-login-page .flow-card form button[type="submit"]')) {
    keep(btn,btn.dataset.loginText==='signIn'?'lock':btn.dataset.loginText==='start'?'send':'checkCircle');
  }
  keep(document.querySelector('.roma-customer-account-link'),'person');
  keep(document.querySelector('#customerSignOut'),'logout');
  for(const [id,name] of [['setupLink','key'],['codeLink','comment'],['recoveryLink','lock']])keep(document.getElementById(id),name);
  for(const [i,old] of document.querySelectorAll('.roma-business-icon').entries()){
    const svg=icon(['wallet','calendar','clipboard'][i]);svg.classList.add('roma-business-icon');old.replaceWith(svg);
  }
  for(const [i,el] of document.querySelectorAll('.roma-hero-actions .btn').entries()){
    el.querySelector('svg')?.replaceWith(icon(i?'arrow':'grid'));
  }
  for(const el of document.querySelectorAll('.roma-customer-footer-brand a[href^="tel:"]'))add(el,'phone');
  for(const el of document.querySelectorAll('.roma-trade-steps > *, .roma-business-card, .roma-company .product-card, .roma-company .brand-logo-card')){
    el.classList.add('roma-lift');
  }
})();
