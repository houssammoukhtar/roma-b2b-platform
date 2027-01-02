(()=>{'use strict';
/* Legacy app visual compatibility: do not alter account, order or catalog data. */
const LOGO='/assets/roma-b2b/branding/roma-group-logo.png';
const ICON='/assets/roma-b2b/branding/roma-r-64.png';
let busy=false;
function enhance(){
 if(busy)return;busy=true;
 try{
  document.querySelectorAll('img').forEach(img=>{
   const src=img.getAttribute('src')||'';
   if(src.startsWith('/assets/branding/roma-group-logo.png')&&src!==LOGO){img.src=LOGO;img.style.objectFit='contain';}
   if(img.classList.contains('roma-logo-full'))img.decoding='async';
  });
  const heading=document.querySelector('.site-shell .site-header,.roma-website-header');
  if(heading)heading.classList.add('roma-unified-header');
  document.querySelectorAll('.site-shell .site-logo,.roma-website-logo').forEach(x=>{if(x.getAttribute('href')==='/ar/')x.href='/';});
  document.querySelectorAll('.site-shell .main-nav a,.roma-website-nav a').forEach(a=>{
   if(a.getAttribute('href')==='/ar/')a.href='/';
  });
  document.querySelectorAll('a').forEach(a=>{
   const href=a.getAttribute('href')||'';
   if(href==='#register'||/^\/portal\.php(?:\?[^#]*)?#register$/i.test(href)){
     const lang=document.documentElement.lang||'ar';
     a.setAttribute('href','/business/apply.html?lang='+encodeURIComponent(lang));
     a.dataset.romaUnifiedRegister='1';
   }
  });
  document.querySelectorAll('.site-shell .p-media img').forEach(img=>{
   if(!img.dataset.romaImageFallback){img.dataset.romaImageFallback='1';img.addEventListener('error',()=>{
     if(!img.src.includes('photo-pending.svg')){img.src='/assets/photo-pending.svg';img.alt=(img.alt||'')+' — الصورة قيد التحديث';}
   },{once:true});}
  });
 }finally{busy=false;}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhance,{once:true});else enhance();
/* React-rendered existing customer portal may replace its header after bootstrap. */
let raf=0;const observer=new MutationObserver(records=>{
 if(!records.some(r=>r.addedNodes.length>0))return;
 if(raf)return;raf=requestAnimationFrame(()=>{raf=0;enhance();});
});if(document.getElementById("app"))observer.observe(document.body,{childList:true,subtree:true});
window.addEventListener('pageshow',enhance);
document.addEventListener('click',e=>{
 const link=e.target.closest?.('a[data-roma-unified-register]');
 if(!link)return;
 e.preventDefault();e.stopImmediatePropagation();
 window.location.assign(link.href);
},true);
})();

/* ROMA_BRAND_FILTER_LOADER_V2: replace prior category icons with brand marks. */
(()=>{if(!document.querySelector('.site-shell .filters select[name=brand]')||document.querySelector('.roma-catalog-stable'))return;const s=document.createElement('script');s.src='/business/assets/roma-brand-filter.js?v=20261105-b2';s.defer=true;document.head.appendChild(s);})();

/* Align the legacy root homepage KONN brand tile with the supplied official logo. */
(()=>{function fixKonn(){document.querySelectorAll('.brand-logo-card.brand-konn img').forEach(img=>{const src=img.getAttribute('src')||'';if(!src.includes('konn-logo.png')&&!src.includes('/brands/konn-v1.webp')){img.src='/assets/roma-b2b/brands/konn-logo.png?v=20261105-correct';img.alt='KONN';img.style.cssText='width:min(100%,150px);height:68px;object-fit:contain;mix-blend-mode:normal';}});}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fixKonn,{once:true});else fixKonn();})();

/* ROMA_KONN_GLASS_LOADER_V1: feature KONN 330ml glass cartons in homepage & catalog. */
(()=>{if(!/\/catalog\/?$/i.test(location.pathname)||document.querySelector('.roma-catalog-stable'))return;const script=document.createElement('script');script.src='/business/assets/konn-glass.js?v=showcase';document.head.appendChild(script);})();

// The live PHP catalog reuses the same design assets as the business pages.
(() => {
 const storefront = /\/(?:catalog|about|contact|brands|trade|help(?:\/[^/]+)?|privacy|terms|blog(?:\/[^/]+)?|(?:product|category|brand)\/[^/]+)\/?$/i.test(location.pathname)
  && document.querySelector('.site-shell');
 const legacy = /^\/(?:control-center|operations|catalog-manager|media-library|bulk-manager|studio|translation-center|portal)\.php$/i.test(location.pathname);
 if(document.querySelector('[data-roma-store-bundle]')||(!storefront&&!legacy))return;
 if(storefront && document.querySelector('footer[data-roma-server-footer]'))return;
 if(legacy)document.body.classList.add('roma-legacy');
 const catalog = storefront && /\/catalog\/?$/i.test(location.pathname);
 const addStyle = (asset, media = 'all') => new Promise(resolve => {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.media = media;
  style.href = '/business/assets/' + asset;
  style.addEventListener('load', () => resolve(true), {once:true});
  style.addEventListener('error', () => resolve(false), {once:true});
  document.head.appendChild(style);
 });
 const addScript = asset => {
  const script = document.createElement('script');
  script.src = '/business/assets/' + asset;
  document.head.appendChild(script);
 };
 if(document.querySelector('.roma-catalog-stable') || document.body.classList.contains('roma-catalog-product')){
  if(!document.querySelector('script[src*="roma-customer-shell.js"]'))addScript('roma-customer-shell.js?v=inquiry1');
  return;
 }

 const experience = storefront && addStyle('roma-experience.css?v=20261228-system');
 const design = addStyle('roma-design.css?v=8');
 if(catalog)addStyle('roma-catalog-desktop.css?v=1', '(min-width: 1024px)');
 if(storefront || location.pathname === '/portal.php'){
  addStyle('roma-customer-shell.css?v=inquiry1');
  addScript('roma-customer-shell.js?v=inquiry1');
 }
 if(storefront){
  addStyle('roma-page-layout.css?v=1');
 }
 addStyle('roma-navigation.css?v=5').then(loaded => {
  if(loaded)addScript('roma-navigation.js?v=10');
 });
 if(catalog){
  // Keep the server-rendered catalog intact if a required sheet cannot load.
  Promise.all([experience, design]).then(loaded => {
   if(loaded.every(Boolean))addScript('roma-experience.js?v=20261228-design');
  });
 }else if(storefront){
  addScript('roma-experience.js?v=20261228-design');
 }
})();
