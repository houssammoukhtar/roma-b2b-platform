// Keep the same role-filtered links and handlers when switching between sidebar and drawer.
(() => {
  'use strict';
  const sidebar = document.getElementById('staffSidebar');
  if (!sidebar) return;
  const locale = document.documentElement.lang;
  const use = (ar, en, ur) => ({ar, en, ur})[locale] || en;
  const title = use('قائمة العمل', 'Workspace', 'کام کی فہرست');
  const expand = use('فتح القائمة الجانبية', 'Open sidebar', 'سائیڈ بار کھولیں');
  const collapse = use('طي القائمة الجانبية', 'Collapse sidebar', 'سائیڈ بار سمیٹیں');
  const closeText = use('إغلاق القائمة', 'Close menu', 'مینو بند کریں');
  const create = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const icon = window.RomaUI.icon;
  const header = document.querySelector('.desk-top');
  const brand = header.querySelector('.desk-brand');
  const group = create('span', 'staff-affiliation', use('إحدى شركات مجموعة العالمية', 'A member of Al Alamia Group', 'العالمیہ گروپ کی رکن کمپنی'));
  const start = create('div', 'staff-start');
  const toggle = create('button','staff-toggle');
  toggle.type = 'button';
  toggle.id = 'staffHeaderToggle';
  toggle.hidden = true;
  header.prepend(start);
  start.append(toggle,brand,group);
  const dock = create('div','staff-dock');
  sidebar.before(dock);
  dock.append(sidebar);
  const dialog = create('dialog', 'staff-drawer');
  dialog.id = 'staffDrawer';
  dialog.setAttribute('aria-label', title);
  document.body.append(dialog);
  const head = create('div','staff-rail-head');
  const close = create('button','staff-toggle');
  close.type = 'button';
  close.id = 'staffDrawerClose';
  close.setAttribute('aria-label',closeText);
  close.append(icon('close'));
  head.append(icon('grid'),create('strong','',title),close);
  sidebar.prepend(head);
  sidebar.setAttribute('aria-label', title);
  const account = document.getElementById('staffHeaderLinks');
  account.setAttribute('aria-label',use('الحساب والموقع','Account and site','اکاؤنٹ اور ویب سائٹ'));
  const home = account.querySelector('a');
  home.href = '/?lang='+locale;
  if (document.body.classList.contains('roma-doc-config')) {
    home.textContent = use('الرئيسية','Home','مرکزی صفحہ');
    document.getElementById('documentAdminLink').textContent = use('إدارة المنصة','Platform management','پلیٹ فارم کا انتظام');
    for (const link of sidebar.querySelectorAll('a')) {
      const url = new URL(link.href);
      url.searchParams.set('lang',locale);
      link.href = url.href;
    }
  }
  const decorate = () => {
    for (const item of sidebar.querySelectorAll('[data-nav-icon]')) {
      if (!item.querySelector('svg')) item.prepend(icon(item.dataset.navIcon));
    }
  };
  decorate();
  // The workflow reconstructs management items on refresh and replaces the switcher's text.
  if (document.getElementById('staffGroups')) {
    const updates = new MutationObserver(decorate);
    for(const id of ['staffGroups','deskMode']) updates.observe(document.getElementById(id),{childList:true});
  }
  const desktop = matchMedia('(min-width: 1024px)');
  const key = 'roma.staff.sidebar.collapsed.v1';
  let collapsed = false;
  try { collapsed = localStorage.getItem(key) === '1'; } catch (_) {}
  function state(open) {
    const label = open ? (desktop.matches ? collapse : closeText) : expand;
    toggle.title = label;
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-controls',desktop.matches?'staffSidebar':'staffDrawer');
    if (desktop.matches) toggle.removeAttribute('aria-haspopup');
    else toggle.setAttribute('aria-haspopup','dialog');
    const glyph=icon(desktop.matches?'grid':'menu');
    if(desktop.matches){
      // The divider marks the start edge; the chevron points in the direction of travel.
      glyph.querySelector('path').setAttribute('d','M5 3.5h14A2 2 0 0 1 21 5.5v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2ZM9 4v16'+(open?'M16 9l-3 3 3 3':'M13 9l3 3-3 3'));
    }
    toggle.replaceChildren(glyph);
  }
  function layout() {
    const ready = !!document.body.dataset.staffNavigation;
    const wide = desktop.matches;
    if (dialog.open) dialog.close();
    toggle.hidden = !ready;
    document.body.toggleAttribute('data-staff-docked',ready && wide && !collapsed);
    const parent = wide ? dock : dialog;
    if (sidebar.parentNode !== parent) parent.append(sidebar);
    sidebar.hidden = !ready || (wide && collapsed);
    state(ready && wide && !collapsed);
  }
  toggle.addEventListener('click',()=>{
    if (desktop.matches) {
      collapsed = !collapsed;
      try { localStorage.setItem(key,collapsed?'1':'0'); } catch (_) {}
      layout();
    } else {
      dialog.showModal();
      state(true);
      close.focus({preventScroll:true});
    }
  });
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    if (e.target===dialog || e.target.closest('a[href]')) dialog.close();
  });
  dialog.addEventListener('close',()=>{
    if (desktop.matches || dialog.open) return;
    state(false);
    toggle.focus({preventScroll:true});
  });
  desktop.addEventListener('change',layout);
  new MutationObserver(layout).observe(document.body,{attributes:true,attributeFilter:['data-staff-navigation']});
  layout();
})();
