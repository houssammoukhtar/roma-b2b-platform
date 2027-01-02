(() => {
  'use strict';
  const strings={
    ar:['استفسارات الجملة','وارد واتساب من موقع روما','تحديث','جديد','قيد المتابعة','مكتمل','لا توجد استفسارات حتى الآن.','تعذّر التحديث. أعد المحاولة.','حالة الاستفسار'],
    en:['Wholesale inquiries','WhatsApp from the Roma website','Refresh','New','Following up','Done','No inquiries yet.','Could not refresh. Try again.','Inquiry status'],
    ur:['تھوک کے سوالات','روما ویب سائٹ سے واٹس ایپ','تازہ کریں','نیا','زیرِ پیروی','مکمل','ابھی کوئی سوال نہیں۔','دوبارہ کوشش کریں۔','سوال کی حالت']
  };
  let panel;
  window.romaSalesPanel=async(api,lang)=>{
    if(panel) return;
    const t=strings[lang]||strings.en;
    function el(tag,text){const node=document.createElement(tag);if(text)node.textContent=text;return node;}
    const root=document.querySelector('#reviewMain .desk-heading');
    if(!root)return;
    panel=el('details');panel.className='sales-inbox';
    const label=el('summary'),count=el('b'),head=el('header'),reload=el('button',t[2]),entries=el('section'),status=el('p');
    status.setAttribute('role','status');reload.type='button';
    label.append(el('strong',t[0]),count);
    head.append(el('span',t[1]),reload);
    panel.append(label,head,status,entries);
    async function load(){
      reload.disabled=true;
      try{
        const data=await api('inquiries');
        if(!panel.isConnected)root.after(panel);
        count.textContent=String(data.open);
        entries.replaceChildren();status.textContent=data.entries.length?'':t[6];
        for(const m of data.entries){
          const row=el('article'), info=el('header'),phone=el('bdi',m.phone);
          phone.dir='ltr';
          const stage=el('select');stage.setAttribute('aria-label',t[8]);
          for(const [i,value] of ['new','working','done'].entries())stage.add(new Option(t[3+i],value,false,m.stage===value));
          stage.onchange=async()=>{
            stage.disabled=true;
            try{await api('inquiry_stage',{stage:stage.value,id:m.id});await load();}
            catch {stage.value=m.stage;stage.disabled=false;status.textContent=t[7];}
          };
          info.append(phone,el('time',new Date(m.received*1000).toLocaleString(lang)),stage);
          const body=el('p',m.body);body.dir='auto';
          row.append(info,body);entries.append(row);
        }
      }catch(e){status.textContent=t[7];}
      finally{reload.disabled=false;}
    }
    reload.onclick=load;
    await load();
    if(panel.isConnected)setInterval(()=>{if(!document.hidden&&!panel.open&&!reload.disabled)load();},90000);
  };
})();
