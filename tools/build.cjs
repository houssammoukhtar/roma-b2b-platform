// Run with Node 20+ and esbuild 0.28.2. Serve the generated files, retain the original sources.
// Keep bundles beside the JS sources for the relative PDF worker and its static resources.
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');
const {transformSync} = require('esbuild');
const pages = require('./pages.json');
process.chdir(require('node:path').resolve(__dirname,'..'));
const read = file => fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const write = (file, data) => fs.writeFileSync(file, data);
const url = file => '/business/assets/' + file;
const fonts = [
  ['Inter','inter-latin-wght-normal', '100 900','U+0000-024F'],
  ['Noto Sans Arabic','noto-sans-arabic-arabic-wght-normal','100 900','U+0600-06FF,U+0750-077F,U+0870-08FF,U+FB50-FDFF,U+FE70-FEFF'],
  ...[400,500,700,800].map(w=>['Tajawal','tajawal-arabic-'+w+'-normal',w,'U+0600-06FF,U+0750-077F,U+0870-08FF,U+FB50-FDFF,U+FE70-FEFF'])
];
const fontCSS=fonts.map(([family,file,weight,range])=>{
  if(!fs.existsSync('assets/fonts/'+file+'.woff2'))throw Error(file);
  return '@font-face{font-family:"'+family+'";font-weight:'+weight+';font-display:swap;src:url("'+url('fonts/'+file+'.woff2')+'") format("woff2");unicode-range:'+range+'}';
}).join('\n');
function collectCss(name) {
  return read('assets/'+name).replace(/@import\s+url\(['"]([^'"]+)['"]\);/g,(_,u)=>{
    if(u.startsWith('https://fonts.googleapis.com/'))return '';
    if(!u.startsWith('/business/assets/')) throw Error('Unexpected import '+u);
    return collectCss(u.split('/').pop().split('?')[0]);
  });
}
const dynamic={};
function bundle(name,kind,input){
  const file='roma-fast-'+name+'.'+kind;
  if(name==='konn-glass' && kind==='js'){
    // The specialty page needs product data to render its header and main content.
    // Keep the snapshot in the same versioned file, scoped to this page only.
    const {products}=JSON.parse(read('assets/konn-glass-products.json'));
    if(!Array.isArray(products)||products.length!==5)throw Error('Unexpected KONN product data');
    const cards=products.map(({slug,source_id,name_ar,name_en,description_ar,description_en,image,detail_image})=>
      ({slug,source_id,name_ar,name_en,description_ar,description_en,image,detail_image}));
    input='(()=>{const ROMA_KONN_PRODUCTS='+JSON.stringify(cards)+';\n'+input+'\n})();';
  }
  const result=transformSync(input,{loader:kind,legalComments:'inline',charset:'utf8',minifyWhitespace:true,minifySyntax:kind==='css',target:'es2020',logLevel:'silent'});
  if(result.warnings.length) console.log(name,result.warnings.map(x=>x.text));
  if(kind==='js') new vm.Script(result.code);
  write('assets/'+file,result.code);
  return url(file)+'?v='+crypto.createHash('sha256').update(result.code).digest('hex').slice(0,12);
}
for(const [name,plan] of Object.entries(pages)){
 const css=bundle(name,'css',fontCSS+'\n'+plan.css.map(collectCss).join('\n'));
 const js=bundle(name,'js',plan.js.map(f=>read('assets/'+f)).join('\n;\n'));
 if(plan.dynamic){dynamic[name]={css,js,styles:plan.css,scripts:plan.js};continue}
 const file=name+'.html';
 const base=read(file);
 const stop=base.indexOf('</head>');
 const head=base.slice(0,stop).replace(/<link\b[^>]*>/gi,tag=>{
   if(/fonts\.(googleapis|gstatic)\.com|data-roma-preload/.test(tag))return '';
   if(tag.includes('stylesheet')&&tag.includes('assets/'))return '';
   return tag;
 }).replace(/<script\b[^>]*src="(?:\/business\/)?assets\/[^"]+"[^>]*><\/script>/gi,'').replace(/\n\s*\n/g,'\n').trimEnd();
 const preload=name==='konn-glass'?'tajawal-arabic-700-normal':'noto-sans-arabic-arabic-wght-normal';
 write(file,head+'\n<link data-roma-preload rel="preload" as="font" href="'+url('fonts/'+preload+'.woff2')+'" type="font/woff2" crossorigin>\n<link rel="stylesheet" '+(name==='konn-glass'?'id="roma-konn-glass-css" ':'')+'href="'+css+'">\n<script defer src="'+js+'"></script>\n'+base.slice(stop));
}
write('assets/roma-fast-manifest.json',JSON.stringify(dynamic,null,2)+'\n');
