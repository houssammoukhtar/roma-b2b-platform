'use strict';
module.exports=({label,symbol,media,mark,names,brands,exp,wa})=>{
  const link=(path,key)=>'<a href="'+path+'">'+label(key)+'</a>';
  const brandList=brands.slice(1).map((id,i)=>'<a href="#brand-'+id+'" data-select="'+(i+1)+'">'+label(id)+'</a>').join('');
  const metrics=[['36+','yearsLabel'],['15+','branchLabel'],['150','fleetLabel']];
  const count=key=>'<bdi dir="ltr" data-roma-metric="'+key+'"></bdi>';
  const online=(key,title)=>'<div data-roma-sales hidden><dt>'+label(title)+'</dt><dd>'+count(key)+'</dd></div>';
  const milestones=[['1985','startParent'],['1990','startRoma'],['2019','startFmcg'],['2026','sial']];
  const info=`<section class="figures" id="figures">
    <div class="bound"><header><h2 class="kicker">${label('facts')}</h2></header>
    <dl>${metrics.map(([amount,title])=>'<div><dt>'+label(title)+'</dt><dd><bdi dir="ltr" data-roma-count="'+parseInt(amount,10)+'">'+amount+'</bdi></dd></div>').join('')}
      ${online('orders','orderLabel')}${online('units','drinkLabel')}
    </dl>
    <section class="wholesale" data-roma-sales hidden aria-labelledby="wholesale-title">
      <div class="projection">${label('wholesale','h3','id="wholesale-title"')}${label('basis','p')}</div>
      <div class="volume"><strong dir="ltr"><span aria-hidden="true">≈</span>${count('projectedOrders')}</strong>${label('orderEstimate')}</div>
      <div class="volume"><strong dir="ltr"><span aria-hidden="true">≈</span>${count('projectedUnits')}</strong>${label('unitEstimate')}</div>
    </section>
    <div class="figure-source" data-roma-sales hidden>
      <div class="refresh">${label('updated')} <time dir="ltr" data-roma-asof></time> ${label('riyadh')}</div>
      <details><summary>${label('figuresNote')}${symbol('down')}</summary>
        <p>${label('explain')}</p><div>${link('https://romagroup.com.sa/ar/our_history/','heritageLink')} ${link('https://www.alalameyagroup.com/ar/services/food-supplies','group')}</div>
      </details>
    </div></div>
  </section>
  <section class="origin bound" id="about">
    <div class="origin-copy">
      <div class="kicker">${label('history')}</div>${label('headlineHistory','h2')}${label('aboutIntro','p')}
      <ol>${milestones.map(([year,k])=>'<li><time datetime="'+year+'">'+year+'</time>'+label(k)+'</li>').join('')}</ol>
    </div>
    <div class="origin-media">
      <div class="fleet">${media('fleet')}</div>
      <div class="people">${media('warehouse')}</div>
    </div>
  </section>
  <section class="made" id="saudi">
    <div class="bound">
      <div class="made-copy"><div class="kicker">${label('pride')}</div>${label('saudi','h2')}${label('made','p')}
        <a class="lightbtn" href="#brand-sante" data-select="1">${label('taste')}${symbol('arrow')}</a>
      </div>
      <div class="made-art" aria-hidden="true">
        <svg viewBox="0 0 600 500" class="cartouche"><defs><pattern id="weave" width="60" height="68" patternUnits="userSpaceOnUse"><path d="M0 0 30 34 60 0M0 68 30 34 60 68M0 12 19 34 0 56M60 12 41 34 60 56M10 0 30 22 50 0M10 68 30 46 50 68" fill="none" stroke="#bd923d" stroke-width="1.4"/><path d="m30 30 4 4-4 4-4-4Z" fill="#bd923d"/></pattern><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b6"/><stop offset="1" stop-color="#f8bc61"/></linearGradient></defs>
        <path id="door" d="M92 450V233Q92 113 300 20Q508 113 508 233V450Z" fill="url(#gold)"/><use href="#door" fill="none" stroke="#fed486" stroke-width="2" transform="translate(-18 -14) scale(1.06)" opacity=".66"/><path d="M92 450V233Q92 113 300 20Q508 113 508 233V450Z" fill="url(#weave)" opacity=".27"/><path d="M72 115v56m-28-28h56m419-31v56m-28-28h56" stroke="#f7c477" stroke-width="2"/><path d="m72 121 8 14 14 8-14 8-8 14-8-14-14-8 14-8zm447-3 8 14 14 8-14 8-8 14-8-14-14-8 14-8z" fill="#ffdf96"/></svg>
        ${media('orange')}<img loading="lazy" decoding="async" src="/assets/roma-b2b/stories/pom-r2.webp" alt=""><img loading="lazy" decoding="async" src="/assets/roma-b2b/stories/mix-r2.webp" alt="">
      </div>
    </div>
  </section>`;
  const footer=`<footer id="contact">
    <div class="bound">
      <div class="foot-links">
        <div class="identity"><a href="/">${mark('roma','مجموعة روما التجارية')}</a>${label('family','p')}
        <a class="parent" href="https://www.alalameyagroup.com/ar"><img src="/assets/roma-b2b/stories/alalameya-r2.webp" width="162" height="43" alt="Al-Alameya Group" loading="lazy"></a></div>
        <div class="foot-section"><h3>${label('company')}</h3>
          ${link('#about','history')}${link('#figures','facts')}${link('#saudi','pride')}
          <a href="https://b2b.romagroup.com.sa/ar/blog">${label('allJournal')}</a>
          ${exp('<a hidden href="#export">'+label('export')+'</a>')}
        </div>
        <div class="foot-section"><h3>${label('brands')}</h3><div class="brandlinks">${brandList}</div></div>
        <div class="foot-section direct"><h3>${label('contact')}</h3>
          <a href="tel:+966920013312"><bdi dir="ltr">+966 9200 13312</bdi></a>
          <p>${label('countryCity')}</p>
          <a class="whatsapp" href="${wa}" rel="noopener" target="_blank">${symbol('bubble')}${label('trade')}${symbol('out')}</a>
          <a href="/business/login.html?lang=ar">${symbol('brief')}${label('portal')}</a>
        </div>
      </div>
      <div class="bottom"><bdi dir="ltr">© 2027 Roma Trading Group</bdi>${link('/ar/privacy','privacy')}${link('/ar/terms','terms')}<a href="#top" class="back">${label('backTop')}${symbol('arrow')}</a></div>
    </div>
  </footer>`;
  return {info,footer};
};
