(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const lang=$('#language'), menu=$('#mainNav'), toggle=$('.hamb');
  const setMenu=open=>{
    menu.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
  };
  toggle.onclick=()=>setMenu(!menu.classList.contains('open'));
  document.addEventListener('click',event=>{if(!toggle.contains(event.target))setMenu(false)});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&menu.classList.contains('open')){setMenu(false);toggle.focus()}
  });
  const scenes=[...document.querySelectorAll('.scene')], section=$('.show'), stage=$('.stage');
  const rtl=document.documentElement.dir==='rtl', prefix='brand-';
  let current=0,version=0;
  function ready(index) {
    const images=Array.from(scenes[index].querySelectorAll('.art img'));
    for(const image of images) if(image.loading==='lazy')image.loading='eager';
    return images;
  }
  for(const logo of document.querySelectorAll('.logos button')){
    const preload=()=>ready(Number(logo.dataset.select));
    for(const action of ['focus','pointerenter','pointerdown'])logo.addEventListener(action,preload,{once:true});
  }
  window.addEventListener('load',()=>{
    if(!navigator.connection?.saveData)ready(2);
  },{once:true});
  const show=async(index,save=false)=>{
    const token=++version;
    const next=(index+scenes.length)%scenes.length;
    const images=ready(next);
    if(images.some(img=>!img.complete)){
      section.setAttribute('aria-busy','true');
      await Promise.race([Promise.allSettled(images.map(img=>img.decode())),new Promise(resolve=>setTimeout(resolve,1800))]);
    }
    if(token!==version)return;
    section.removeAttribute('aria-busy');
    current=next;
    scenes.forEach((scene,i)=>{scene.hidden=current!==i});
    for(const btn of document.querySelectorAll('.logos button'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.select)===current));
    $('.position b').textContent=String(current+1).padStart(2,'0');
    section.style.setProperty('--dot',(100*(current+1)/scenes.length)+'%');
    if(save){
      const url=new URL(location.href);
      url.hash=current?prefix+scenes[current].id.slice(6):'';
      history.replaceState(null,'',url);
    }
  };
  const restore=()=>{
    const i=scenes.findIndex(s=>location.hash==='#'+prefix+s.id.slice(6));
    if(i>=0)show(i);
  };
  restore();
  window.addEventListener('hashchange',restore);
  lang.onchange=()=>{
    const url=new URL('/',location.origin);
    if(lang.value!=='ar')url.searchParams.set('lang',lang.value);
    url.hash=location.hash;
    try{localStorage.setItem('roma_b2b_lang',lang.value)}catch{}
    location.assign(url);
  };
  for(const button of document.querySelectorAll('[data-select],[data-change]')){
    button.onclick=event=>{
      event.preventDefault();
      const selecting=button.hasAttribute('data-select');
      const relocate=!!button.closest('.scene');
      show(selecting?Number(button.dataset.select):current+Number(button.dataset.change),true);
      if(relocate||menu.contains(button))$('.control button[data-change="1"]').focus({preventScroll:true});
      if(selecting||section.getBoundingClientRect().top<0)section.scrollIntoView({block:'start'});
    };
  }
  section.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.altKey||event.ctrlKey)return;
    const within=event.target.closest('.scene');
    event.preventDefault();show(current+((event.key==='ArrowLeft')===rtl?1:-1),true);
    if(within)$('.control button[data-change="1"]').focus({preventScroll:true});
  });
  let point=null;
  stage.addEventListener('touchstart',e=>{point=e.touches.length===1?e.touches[0]:null},{passive:true});
  stage.addEventListener('touchend',e=>{
    if(!point)return;
    const dx=e.changedTouches[0].clientX-point.clientX,dy=e.changedTouches[0].clientY-point.clientY;
    point=null;
    if(Math.abs(dx)>56&&Math.abs(dx)>Math.abs(dy)*1.7)show(current+((dx>0)===rtl?1:-1),true);
  },{passive:true});
  stage.addEventListener('touchcancel',()=>{point=null});
  const form=$('#enquiry');
  if(!form||form.closest('[hidden]'))return;
  const submit=form.querySelector('[type=submit]');
  const feedback=key=>{for(const message of form.querySelectorAll('[role=status] span'))message.hidden=message.dataset.i18n!==key};
  const endpoint='/business/export-enquiry.php';
  const init=async()=>{
    try {
      const data=await (await fetch(endpoint,{cache:'no-store',credentials:'omit'})).json();
      if(data.enabled!==true)throw Error();
      for(const [type,value] of [['mailto:',data.email],['tel:',data.phone]]){
        if(!value)continue;
        const link=document.createElement('a');link.textContent=value;link.href=type+value;link.dir='ltr';$('#export .details').append(link);
      }
      submit.disabled=false;
    }catch{feedback('pending')}
  };
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;feedback('');
    const body=Object.fromEntries(new FormData(form));
    body.consent=form.elements.consent.checked;
    try{
      const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),credentials:'omit'});
      const data=await res.json();
      if(!res.ok||data.ok!==true)throw Error(data.error);
      form.reset();feedback('sent');
    }catch(e){feedback(e.message==='disabled'?'pending':'failed');submit.disabled=false}
  });
  init();
})();
