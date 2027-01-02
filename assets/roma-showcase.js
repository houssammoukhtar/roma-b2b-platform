// Original product photography. One timer for the entire carousel.
(() => {
  'use strict';
  const root=document.querySelector('[data-showcase]');
  if (!root) return;
  const lang=document.documentElement.lang.split('-')[0];
  const labels={
    ar:['من الأكثر مبيعًا','الصنف السابق','الصنف التالي','إيقاف الحركة','تشغيل الحركة'],
    en:['Best sellers','Previous product','Next product','Pause','Play'],
    ur:['سب سے زیادہ فروخت ہونے والی مصنوعات','پچھلی مصنوعات','اگلی مصنوعات','روکیں','چلائیں'],
    fr:['Meilleures ventes','Produit précédent','Produit suivant','Pause','Lecture'],
    de:['Bestseller','Vorheriges Produkt','Nächstes Produkt','Pause','Abspielen'],
    es:['Los más vendidos','Producto anterior','Producto siguiente','Pausar','Reproducir']
  };
  const [title,prev,next,pause,play]=labels[lang]||labels.en;
  const stage=root.querySelector('.r-plinth'), track=root.querySelector('.r-chapters');
  const label=root.querySelector('.r-item-title'), toggle=root.querySelector('.r-play');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const direction=document.documentElement.dir==='rtl'?-1:1;
  const fallback=()=>{root.hidden=true;root.closest('.roma-hero')?.classList.add('r-unavailable')};
  const describe=(button,txt)=>{button.title=txt;button.setAttribute('aria-label',txt)};
  async function init(){
    const res=await fetch('/business/showcase.php',{credentials:'omit',cache:'no-store'});
    if(!res.ok) throw Error('Showcase unavailable');
    const items=(await res.json()).filter(p=>/^roma-\d+$/.test(p.id)&&p.image.startsWith('/roma-media.php?'));
    const count=items.length;
    if(!count)return fallback();
    let current=0, timer, visible=true, manual=reduce.matches, hovering=false;
    const cards=[],dots=[];
    root.querySelector('.r-show-kicker b').textContent=title;
    root.setAttribute('role','region');root.setAttribute('aria-label',title);
    const stepButtons=root.querySelectorAll('[data-step]');
    const canRun=()=>count>1&&!manual&&!hovering&&!document.hidden&&visible&&!root.contains(document.activeElement);
    const arm=()=>{
      clearTimeout(timer);
      const running=canRun();
      label.setAttribute('aria-live',running?'off':'polite');
      toggle.setAttribute('aria-pressed',String(manual));
      describe(toggle,manual?play:pause);
      toggle.querySelector('path').setAttribute('d',manual?'M8 5v14l11-7z':'M9 6v12M15 6v12');
      if(running)timer=setTimeout(()=>show(current+1),5200);
    };
    const link=p=>'/'+(labels[lang]?lang:'en')+'/product/'+p.id;
    function show(index){
      current=(index+count)%count;
      const active=items[current];
      root.dataset.feature=active.shape;
      label.href=link(active);
      label.textContent=active.name[lang]||active.name.en;
      cards.forEach((card,i)=>{
        const delta=(i-current+count)%count;
        const pos=delta===0?0:delta===1?direction:delta===count-1?-direction:delta<=count/2?2*direction:-2*direction;
        card.dataset.pos=String(pos);
        card.inert=Math.abs(pos)>1;
        card.tabIndex=pos===0?0:-1;
        dots[i].setAttribute('aria-current',String(!delta));
      });
      arm();
    }
    items.forEach((item,i)=>{
      const card=document.createElement('a'),dot=document.createElement('button');
      const title=item.name[lang]||item.name.en;
      card.className='r-pack r-'+item.shape;
      card.href=link(item);card.setAttribute('aria-label',title);
      const parts=item.shape==='mix'?['grape','mango']:[item.shape];
      for(const part of parts){
        const wrap=document.createElement('span'), img=new Image();
        wrap.className='r-shape r-shape-'+part;
        img.alt='';img.decoding='async';img.draggable=false;
        if(!i)img.fetchPriority='high';
        img.src=item.image;
        wrap.append(img);card.append(wrap);
      }
      card.addEventListener('click',e=>{
        if(current!==i&&!e.ctrlKey&&!e.metaKey){e.preventDefault();show(i)}
      });
      dot.type='button';describe(dot,title);
      dot.addEventListener('click',()=>show(i));
      track.append(dot);stage.append(card);dots.push(dot);cards.push(card);
    });
    stepButtons.forEach(b=>{
      const by=Number(b.dataset.step);describe(b,by===1?next:prev);
      b.addEventListener('click',()=>show(current+by)); b.hidden=count===1;
    });
    toggle.addEventListener('click',()=>{manual=!manual;if(!manual){hovering=false;toggle.blur()}arm()});
    root.addEventListener('keydown',e=>{
      if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
      e.preventDefault();show(current+direction*(e.key==='ArrowRight'?1:-1));
      if(track.contains(e.target))dots[current].focus();
      else if(stage.contains(e.target))cards[current].focus();
    });
    let start=null;
    stage.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
    stage.addEventListener('touchend',e=>{
      if(!start)return;
      const d=e.changedTouches[0], x=start.clientX-d.clientX,y=start.clientY-d.clientY;
      if(Math.abs(x)>38&&Math.abs(x)>Math.abs(y)*1.3)show(current+Math.sign(x)*direction);
      start=null;
    },{passive:true});
    root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;arm()}});
    root.addEventListener('pointerleave',()=>{hovering=false;arm()});
    root.addEventListener('focusin',arm);root.addEventListener('focusout',()=>queueMicrotask(arm));
    document.addEventListener('visibilitychange',arm);
    reduce.addEventListener('change',()=>{manual=reduce.matches;arm()});
    root.hidden=false;
    if(count===1){toggle.parentElement.hidden=true;root.classList.add('r-single')}
    show(0);
    requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('r-live')));
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;arm()}).observe(root);
  }
  init().catch(fallback);
})();