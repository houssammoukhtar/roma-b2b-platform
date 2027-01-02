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
  const rail=$('.logos'), rack=$('.rack'), controls=$('.playback'), progress=$('.position i span');
  const rtl=document.documentElement.dir==='rtl', sign=rtl?-1:1, prefix='brand-';
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduce.matches, current=0, version=0, visible=true, gallery=false, focusHold=false, pointerHold=false;
  let heroTimer, railTimer, progressAnim, outgoing=null, railMotion;
  const idle=()=>paused||!visible||document.hidden||gallery||focusHold||pointerHold;
  function ready(index) {
    const images=Array.from(scenes[index].querySelectorAll('.art img'));
    for(const image of images) if(image.loading==='lazy')image.loading='eager';
    return images;
  }
  // Keep the six actual buttons, including their accessible names, through each rotation.
  const logos=Array.from(rail.children);
  function visibleCount(){return Math.round(rail.clientWidth/rail.firstElementChild.getBoundingClientRect().width)||3}
  function tabStops(){
    const n=visibleCount();
    Array.from(rail.children).forEach((button,i)=>{
      button.tabIndex=i<n?0:-1;
      if(i<n)button.removeAttribute('aria-hidden');else button.setAttribute('aria-hidden','true');
    });
  }
  function roll(by,animate=true){
    if(railMotion)railMotion.finish();
    const step=rail.firstElementChild.getBoundingClientRect().width*sign;
    if(by>0)rail.append(rail.firstElementChild);
    else rail.prepend(rail.lastElementChild);
    tabStops();
    if(animate&&!reduce.matches&&rail.animate){
      railMotion=rail.animate([{transform:'translateX('+step*by+'px)'},{transform:'translateX(0)'}],{duration:610,easing:'cubic-bezier(.22,.75,.18,1)'});
    }
  }
  function syncRail(){
    const first=Array.from(rail.children).indexOf(logos[current-1]);
    if(first>=visibleCount()&&current>0){
      const count=rail.children.length-first;
      if(count<=first-visibleCount()+1){for(let i=0;i<count;i++)roll(-1,false)}
      else{for(let i=0;i<=first-visibleCount();i++)roll(1,false)}
    }
    for(const btn of logos)btn.setAttribute('aria-pressed',String(Number(btn.dataset.select)===current));
  }
  function schedule(){
    clearTimeout(heroTimer);clearTimeout(railTimer);
    progressAnim?.cancel();
    controls.querySelector('.playing').hidden=paused;
    controls.querySelector('.paused').hidden=!paused;
    stage.setAttribute('aria-live',idle()?'polite':'off');
    if(idle())return;
    const duration=current===0?8200:6700;
    if(!reduce.matches&&progress.animate)progressAnim=progress.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration,fill:'forwards'});
    railTimer=setTimeout(()=>{if(!idle())roll(1)},Math.round(duration*.5));
    heroTimer=setTimeout(()=>{if(!idle())show(current+1,false,true)},duration);
  }
  function clearOutgoing(){
    if(!outgoing)return;
    outgoing.hidden=true;
    outgoing.classList.remove('departing');
    outgoing.removeAttribute('aria-hidden');outgoing.inert=false;
    outgoing=null;
  }
  const show=async(index,save=false,automatic=false)=>{
    const token=++version;
    const next=(index+scenes.length)%scenes.length, previous=current;
    clearTimeout(heroTimer);clearTimeout(railTimer);
    const images=ready(next);
    if(images.some(img=>!img.complete)){
      section.setAttribute('aria-busy','true');
      await Promise.race([Promise.allSettled(images.map(img=>img.decode())),new Promise(resolve=>setTimeout(resolve,1800))]);
    }
    if(token!==version)return;
    section.removeAttribute('aria-busy');
    if(automatic&&idle()){schedule();return}
    clearOutgoing();
    const transition=next!==previous&&!reduce.matches&&typeof stage.animate==='function';
    const from=scenes[previous], to=scenes[next];
    current=next;
    to.hidden=false;
    if(transition){
      const travel=(index<previous?-1:1)*sign;
      outgoing=from;
      from.inert=true;from.setAttribute('aria-hidden','true');from.classList.add('departing');
      const finish=from.animate([{opacity:1},{opacity:0}],{duration:670,easing:'ease-in-out'});
      finish.onfinish=()=>{if(outgoing===from&&from!==scenes[current])clearOutgoing()};
      const ease={duration:850,easing:'cubic-bezier(.19,.8,.22,1)'};
      to.querySelector('.words').animate([{opacity:0,translate:(32*travel)+'px 10px'},{opacity:1,translate:'0 0'}],{...ease,delay:155,fill:'backwards'});
      to.querySelector('.art').animate([{opacity:0,translate:(60*travel)+'px 0',scale:.94},{opacity:1,translate:'0 0',scale:1}],ease);
    }else if(next!==previous)from.hidden=true;
    syncRail();
    $('.position b').textContent=String(current+1).padStart(2,'0');
    if(save){
      const url=new URL(location.href);
      url.hash=current?prefix+scenes[current].id.slice(6):'';
      history.replaceState(null,'',url);
    }
    schedule();
  };
  const restore=()=>{
    const i=scenes.findIndex(s=>location.hash==='#'+prefix+s.id.slice(6));
    if(i>=0)show(i);
    else schedule();
  };
  for(const logo of logos){
    const preload=()=>ready(Number(logo.dataset.select));
    for(const action of ['focus','pointerenter','pointerdown'])logo.addEventListener(action,preload,{once:true});
  }
  window.addEventListener('load',()=>{if(!navigator.connection?.saveData)ready(2)},{once:true});
  controls.onclick=()=>{paused=!paused;pointerHold=false;focusHold=false;schedule()};
  for(const button of document.querySelectorAll('[data-rail]')){
    button.onclick=()=>{roll(Number(button.dataset.rail));schedule()};
  }
  window.addEventListener('resize',tabStops,{passive:true});
  section.addEventListener('focusin',e=>{
    focusHold=e.target.matches(':focus-visible')&&!controls.contains(e.target);schedule();
  });
  section.addEventListener('focusout',()=>queueMicrotask(()=>{
    if(!section.contains(document.activeElement)){focusHold=false;schedule()}
  }));
  for(const el of [rack,...section.querySelectorAll('.scene .buttons')]){
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){pointerHold=true;schedule()}});
    el.addEventListener('pointerleave',()=>{if(pointerHold){pointerHold=false;schedule()}});
  }
  reduce.addEventListener('change',()=>{paused=reduce.matches;schedule()});
  document.addEventListener('visibilitychange',schedule);
  document.addEventListener('roma:range-open',()=>{gallery=true;schedule()});
  document.addEventListener('roma:range-close',()=>{gallery=false;pointerHold=false;schedule()});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()},{threshold:0.12}).observe(section);
  tabStops();restore();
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
      const refocus=!!button.closest('.scene,footer,.logos,#saudi');
      show(selecting?Number(button.dataset.select):current+Number(button.dataset.change),true);
      if(refocus||menu.contains(button))$('.control button[data-change="1"]').focus({preventScroll:true});
      if(selecting||section.getBoundingClientRect().top<0)section.scrollIntoView({block:'start'});
    };
  }
  section.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.altKey||event.ctrlKey)return;
    const delta=(event.key==='ArrowLeft')===rtl?1:-1;
    event.preventDefault();
    if(rack.contains(event.target)){
      if(rail.contains(event.target))rack.querySelector('[data-rail="'+delta+'"]').focus({preventScroll:true});
      roll(delta);schedule();return;
    }
    if(event.target.closest('.scene'))$('.control button[data-change="1"]').focus({preventScroll:true});
    show(current+delta,true);
  });
  for(const surface of [stage,rail]){
    let point=null;
    surface.addEventListener('touchstart',e=>{point=e.touches.length===1?e.touches[0]:null;clearTimeout(heroTimer);clearTimeout(railTimer)},{passive:true});
    surface.addEventListener('touchend',e=>{
      if(point){
        const dx=e.changedTouches[0].clientX-point.clientX,dy=e.changedTouches[0].clientY-point.clientY;
        if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.5){
          const delta=(dx>0)===rtl?1:-1;
          if(surface===rail)roll(delta);else show(current+delta,true);
        }
      }
      point=null;schedule();
    },{passive:true});
    surface.addEventListener('touchcancel',()=>{point=null;schedule()});
  }
  const pop=new IntersectionObserver(entries=>{
    for(const item of entries){
      if(!item.isIntersecting)continue;
      const node=item.target;pop.unobserve(node);
      if(!reduce.matches&&node.animate)node.animate([{opacity:.12,translate:'0 22px'},{opacity:1,translate:'0 0'}],{duration:680,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
  },{threshold:.08});
  for(const node of document.querySelectorAll('.figures dl,.origin-media,.made-art,.origin-copy ol'))pop.observe(node);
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
