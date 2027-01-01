// Build once, reuse the same icons and responsive navigation as the approval queue.
const fs = require('node:fs');
const vm = require('node:vm');
const read = p => fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const out = (p,text) => fs.writeFileSync(p,text.trim()+'\n');
const files = ['control','content','operations','extra','portal','errors','patch'];
const dictionaries = {};
for (const file of files) {
  const path = 'tools/legacy-'+file+'.json';
  if(!fs.existsSync(path)) continue;
  const map = dictionaries[file] = JSON.parse(read(path));
  const placeholders = key => (key.match(/\{\d+\}/g)||[]).sort().join(',');
  for(const [key, words] of Object.entries(map)) {
    if(!key.trim() || !Array.isArray(words) || words.length<2 || words.some(w=>typeof w!=='string'||!w.trim()||placeholders(w)!==placeholders(key))) throw Error('Invalid translation '+file+' '+key);
  }
}
const icons=read('assets/roma-interface.js').split('  // Separate back-office templates')[0];
if(!icons.includes('window.RomaUI=Object.freeze')) throw Error('Missing shared glyphs');
const src=read('tools/legacy-admin.js').replace('/*DICTIONARIES*/',()=>JSON.stringify(dictionaries)).replace('/*ICONS*/',()=>icons+'})();').replace('/*SIDEBAR*/',()=>read('assets/roma-staff-sidebar.js'));
new vm.Script(src);
out('assets/roma-legacy-admin.js',src);
const rail=read('assets/roma-staff-sidebar.css').replace(/\.roma-review(?:\.roma-portal)?/g,'.roma-legacy-admin');
out('assets/roma-legacy-admin.css',rail+'\n'+read('tools/legacy-admin.css'));
console.log('Legacy admin labels',Object.keys(Object.assign({},...Object.values(dictionaries))).length);
