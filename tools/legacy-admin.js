// Apply interface translations only. The server still owns the permitted actions and data.
(() => {
  'use strict';
  const path=location.pathname;
  const portal=path==='/portal.php';
  let embedded=false, parentLocale;
  try {
    embedded=parent!==window && parent.location.origin===location.origin && parent.location.pathname==='/control-center.php';
    if(embedded) parentLocale=parent.document.documentElement.lang;
  } catch {}
  if(portal && !embedded && !location.search.includes('cc_embed=1')) return;
  const current = new URL(location.href);
  const locales=['ar','en','ur'];
  const studio=path==='/studio.php';
  const chosen=parentLocale || current.searchParams.get('ui_lang') || current.searchParams.get('lang');
  const lang=locales.includes(chosen)?chosen:'ar';
  const language=locales.indexOf(lang);
  const t=(...values)=>values[language];
  const html=document.documentElement;
  html.lang=lang;
  html.dir=lang==='en'?'ltr':'rtl';
  const body=document.body;
  const $=(s,n=document)=>n.querySelector(s);
  const all=(s,n=document)=>[...n.querySelectorAll(s)];
  const make=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(text) node.textContent=text;
    return node;
  };
  const data=/*DICTIONARIES*/;
  const tool=portal?'portal':path.includes('control-center')?'control':
    /operations|bulk-manager|translation-center/.test(path)?'operations':
    /locale-pack|localization-release|google-integrations/.test(path)?'extra':'content';
  const normalize=value=>value.replace(/\s+/g,' ').trim();
  const pick=(key,values)=>values?.[[2,0,1][language]] || key;
  const map=new Map(),patterns=[];
  const actions={
    update:['Update','تازہ کریں','تحديث'],create:['Create','بنائیں','إنشاء'],publish:['Publish','شائع کریں','نشر'],
    hide:['Hide','چھپائیں','إخفاء'],archive:['Archive','محفوظات میں ڈالیں','أرشفة'],restore:['Restore','بحال کریں','استعادة'],
    feature:['Feature','نمایاں کریں','تمييز'],unfeature:['Remove highlight','نمایاں کرنا ختم کریں','إلغاء التمييز'],
    suspend:['Suspend','معطل کریں','تعليق'],review:['Review','جائزہ لیں','مراجعة'],show:['Show','دکھائیں','إظهار']
  };
  const source=portal?{...data.portal,...data.patch}:{...data.extra,...data.operations,...data.content,...data.control,...data[tool],...data.patch};
  for(const [key,values] of Object.entries(source)) {
    const k=normalize(key);
    map.set(k,pick(k,values));
  }
  const escape=s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
  for(const [key,label] of map) {
    if(!key.includes('{0}')) continue;
    const parts=key.split(/\{\d+\}/);
    if(parts.join('').trim().length<2) continue;
    patterns.push({re:new RegExp('^'+parts.map(escape).join('(.{1,260}?)')+'$','u'),label,parts,order:[...key.matchAll(/\{(\d+)\}/g)].map(m=>m[1])});
  }
  patterns.sort((a,b)=>b.parts.join('').length-a.parts.join('').length);
  function translate(value,errors=false) {
    const key=normalize(value);
    if(key.startsWith('✓ ') && !map.has(key)) return '✓ '+translate(key.slice(2),errors);
    if(!key || key.length>1800) return value;
    const lookup=k=>map.get(k)??(errors && Object.hasOwn(data.errors,k)?pick(k,data.errors[k]):k);
    let text=lookup(key);
    if(!map.has(key)&&(/[\u0600-\u06ff]/.test(key)||key.startsWith('ADMIN · '))){
      for(const {re,label,order,parts} of patterns) {
        if(!parts.every(part=>key.includes(part))) continue;
        const m=re.exec(key);
        if(!m) continue;
        text=label.replace(/\{(\d+)\}/g,(_,n)=>{
          const piece=m[order.indexOf(n)+1];
          return /^(?:موظف|المسؤول|الجوال|المدينة|السجل|حد ائتماني|المنشأة|الشركة)/.test(key)?piece:lookup(piece);
        });
        break;
      }
    }
    return text===key?value:value.replace(value.trim(),()=>text);
  }
  const blocked='script,style,textarea,input,pre,code,kbd,noscript,template,svg,[contenteditable],.cc-user-info,.cms-user,.ops-who,.cc-side-bottom,.profile,.staff-start,.desk-top-actions,.lang-pills,.asset-label,.ops-panel-head h2,.ops-timeline small,.ops-timeline p,.product-card h3,.cc-preview-stage,[translate=no],[data-user-content]';
  const alertSel='.alert,.ops-alert,.error,.bad,.cc-toast,.cc-notice,.lp-notice,[role=alert],[role=status]';
  const done=new WeakMap();
  function localizeText(node) {
    const el=node.parentElement;
    const value=node.nodeValue;
    if(!el || !value.trim() || done.get(node)===value || el.closest(blocked)) return;
    if(el.matches('option') && !el.hasAttribute('value')) el.value=el.value;
    const key=normalize(value);
    if(portal && (!el.closest('button,a,label,h1,h2,h3,h4,th,option,.status,.admin-kpi>span,.field>span,.notice,.badge,.toast,.muted,summary,title') || el.closest('.order-card>.small,.order-top b,.profile,.product-name'))) return;
    let result;
    if(el.matches('select[name=operation] option')&&Object.hasOwn(actions,key)) result=pick(key,actions[key]);
    else if(key==='مراجع' && el.closest('.bulk-item,td') && path==='/bulk-manager.php') result=t('مراجَع','Reviewed','جائزہ لیا گیا');
    else result=translate(value,!!el.closest(alertSel));
    if(result!==value) {done.set(node,result);node.nodeValue=result;}
  }
  const adminPath=/^\/(?:control-center|studio|operations|catalog-manager|translation-center|bulk-manager|media-library|localization-release|locale-pack|google-integrations|home-manager|portal)\.php$/;
  function languageUrl(u) {
    if(u.pathname==='/studio.php') {
      u.searchParams.set('ui_lang',lang);
    } else u.searchParams.set('lang',lang);
    return u.pathname+u.search+u.hash;
  }
  function linkLocale(el){
    const href=el.getAttribute('href');
    if(el.closest('.lang-pills')) {
      const article=new URL(href,location.href);
      if(article.origin===location.origin && article.pathname==='/studio.php') el.setAttribute('href',languageUrl(article));
      return;
    }
    if(!href||href.startsWith('#')||el.hasAttribute('download')||el.closest('.lang-pills,[contenteditable],.cc-preview-stage')||el.dataset.lang) return;
    let u;
    try{u=new URL(href,location.href);}catch{return;}
    if(u.origin!==location.origin || /[?&](?:export|action|download|delete|logout|token|signout|csrf|file|import)=/i.test(u.search)) return;
    if(u.pathname==='/portal.php' && ['#admin','#dashboard'].includes(u.hash)) u=new URL('/control-center.php#module%3Acustomers',location.origin);
    if(u.pathname==='/ar/'&&el.closest('#staffSidebar,.cms-side,.sidebar,.ops-side,.top')) u.pathname='/'+lang+'/';
    if(u.pathname==='/portal.php' && u.hash==='#portal' && el.target==='_blank' && !embedded) u.searchParams.set('cc_embed','1');
    if(adminPath.test(u.pathname) || ['/','/business/review.html','/business/document-review.html','/roma-integrations/'].includes(u.pathname)) el.setAttribute('href',languageUrl(u));
    else if(u.pathname!=='/ar/'&&href==='/ar/') el.href=u.href;
  }
  function prepare(el){
    if(!el || el.nodeType!==1) return;
    if(el.matches('a[href]')) linkLocale(el);
    if(el.matches('.cc-visit-button') && !el.hasAttribute('aria-label')) el.setAttribute('aria-label',t('عرض الموقع','View site','ویب سائٹ دیکھیں'));
    if(el.matches('form') && adminPath.test(path) && !portal){
      const target=new URL(el.getAttribute('action')||location.href,location.href);
      const key=studio?'ui_lang':'lang';
      if(studio && el.method==='post' && el.hasAttribute('action') && target.origin===location.origin && target.pathname===path) {
        el.setAttribute('action',languageUrl(target));
      }
      if(el.method==='get' && target.origin===location.origin && target.pathname===path && !el.elements.namedItem(key)){
        const input=make('input');input.type='hidden';input.name=key;input.value=lang;el.append(input);
      }
    }
    if(el.closest('script,style,pre,code,[contenteditable],[translate=no]')) return;
    for(const key of ['aria-label','title','placeholder','alt']) {
      const original=el.getAttribute(key);
      if(!original) continue;
      const value=translate(original);
      if(value!==original) el.setAttribute(key,value);
    }
  }
  function walk(el) {
    if(el.nodeType===3){localizeText(el);return;}
    if(el.nodeType!==1||el.matches('script,style,svg,textarea,noscript,template,pre,code,[contenteditable]')) return;
    prepare(el);
    const it=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    while(it.nextNode()) localizeText(it.currentNode);
    for(const child of all('a[href],form,[aria-label],[placeholder],[title],img[alt]',el)) prepare(child);
  }
  // Keep native dialogs, form validation and confirmation semantics.
  for(const name of ['alert','confirm','prompt']){
    const host=embedded?parent:window;
    const original=host[name].bind(host);
    window[name]=(message,...args)=>original(translate(String(message),true),...args);
  }
  body.classList.add('roma-legacy-admin');
  body.dataset.legacyTool=path.split('/').pop().split('.')[0];
  if(embedded) html.classList.add('cc-embedded');
  const uiTitle=$('title');
  if(uiTitle) walk(uiTitle);
  walk(body);
  function observe(root) {
    new MutationObserver(records=>{
      const pending=new Set();
      for(const r of records) {
        if(r.type==='attributes') prepare(r.target);
        else if(r.type==='characterData') localizeText(r.target);
        else for(const n of r.addedNodes) if(n.isConnected) pending.add(n);
      }
      for(const n of pending) if(!pending.has(n.parentNode)) walk(n);
    }).observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','placeholder','aria-label']});
  }
  observe(body);
  if(uiTitle) observe(uiTitle);
  if(embedded || portal) return;
  /*ICONS*/
  const icon=window.RomaUI.icon;
  const header=make('header','desk-top');
  const brand=make('a','desk-brand');
  const img=make('img');img.alt='Roma B2B';img.src='/assets/roma-b2b/brands/roma-v1.webp';
  brand.href='/?lang='+lang;brand.append(img);
  const actionsBar=make('div','desk-top-actions');
  const pickLocale=make('select');
  pickLocale.setAttribute('aria-label',t('لغة الواجهة','Interface language','انٹرفیس کی زبان'));
  locales.forEach((l,i)=>pickLocale.add(new Option(['العربية','English','اردو'][i],l,l===lang,l===lang)));
  pickLocale.addEventListener('change',()=>{
    const url=new URL(location.href);
    url.searchParams.set(studio?'ui_lang':'lang',pickLocale.value);
    pickLocale.value=lang;
    location.assign(url.href);
  });
  actionsBar.append(pickLocale);
  header.append(brand,actionsBar);
  const sidebar=make('aside');sidebar.id='staffSidebar';sidebar.hidden=true;
  const scroll=make('div','staff-links-scroll');
  const account=make('nav');account.id='staffHeaderLinks';
  const link=(target,href,title,glyph)=>{
    const a=make('a',null,title);a.href=href;a.dataset.navIcon=glyph;target.append(a);
    return a;
  };
  link(account,'/',t('الرئيسية','Home','مرکزی صفحہ'),'home');
  const cc=$('#cc-navigation');
  const old=$('.ops-side,.cms-side,.studio-layout>.sidebar,body>header.top,body[data-legacy-tool="localization-release"]>main>nav');
  const shell=$('.ops-layout,.cms-shell,.studio-layout,.cc-shell,body>main');
  const allowed=!$('a[href*="#login"]',body) && (path!=='/operations.php' || !!$('.ops-side a[href^="/studio.php"]'));
  if(allowed) {
    if(!cc) link(scroll,'/control-center.php',t('مركز التحكم','Control center','کنٹرول سینٹر'),'grid');
    if(!cc) link(scroll,'/business/review.html',t('اعتماد الطلبات','Application approvals','درخواستوں کی منظوری'),'clipboard');
    if(!cc) scroll.append(make('h2',null,t('أدوات الإدارة','Administration','انتظامیہ')));
  }
  const glyphs={overview:'grid',cases:'files',team:'users',roles:'shield',flows:'layers',audit:'history',categories:'layers',products:'box',openai:'key',import:'download',images:'eye',articles:'edit',settings:'grid',guide:'info'};
  const pageIcons={'studio.php':'edit','catalog-manager.php':'box','media-library.php':'eye','translation-center.php':'globe','operations.php':'users','bulk-manager.php':'download','control-center.php':'grid','localization-release.php':'send','google-integrations.php':'activity','portal.php':'person'};
  if(cc) {
    scroll.append(cc);
    const decorate=()=>{
      for(const a of all('a',cc)) {
        if(!a.querySelector('svg')) a.prepend(icon(a.href.includes('review.html')?'clipboard':'layers'));
      }
    };
    decorate();new MutationObserver(decorate).observe(cc,{childList:true});
  } else if(old) {
    const links=all('a[href]',old).filter(a=>!a.querySelector('img'));
    const inside=make('nav','legacy-local-nav');
    for(const a of links) {
      const url=new URL(a.href);
      if(url.pathname==='/' || (/^\/(ar|en|ur)\/$/.test(url.pathname) && !(path==='/translation-center.php' && url.pathname==='/ur/'))) continue;
      const key=url.searchParams.get('tab')||url.searchParams.get('view');
      const active=a.matches('.on,.active,.current,[aria-current=page]') || (url.pathname===path && !key && !url.hash);
      a.textContent=a.textContent.replace(/^[\p{S}\ufe0f\s]+|[\s←↗]+$/gu,'');
      a.removeAttribute('class');
      if(active) a.setAttribute('aria-current','page');
      a.dataset.navIcon=glyphs[key]||pageIcons[url.pathname.slice(1)]||'list';
      inside.append(a);
    }
    if(!inside.querySelector('[aria-current]') && ['/media-library.php','/localization-release.php'].includes(path)){
      const title=path==='/media-library.php'?t('مكتبة الوسائط','Media library','میڈیا لائبریری'):t('نشر الترجمات','Publish translations','تراجم شائع کریں');
      link(scroll,location.href,title,pageIcons[path.slice(1)]).setAttribute('aria-current','page');
    }
    scroll.append(inside);
    const hint=$('.nav-foot,.ops-side-foot',old);
    if(hint) scroll.append(make('p','legacy-tip',hint.textContent));
  } else if(allowed) {
    link(scroll,'/studio.php',t('استوديو الموقع','Site studio','ویب سائٹ اسٹوڈیو'),'edit');
    link(scroll,'/translation-center.php',t('مركز الترجمة','Translation center','ترجمہ مرکز'),'globe');
    link(scroll,location.href,$('main h1')?.textContent||document.title,'list').setAttribute('aria-current','page');
  }
  sidebar.append(scroll,account);
  body.prepend(header,sidebar);
  if(shell) shell.classList.add('legacy-work');
  body.dataset.staffNavigation='legacy';
  /*SIDEBAR*/
  body.classList.add('legacy-ready');
})();
