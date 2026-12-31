/* Visual embellishments only. The workflow owns text, actions, role checks and visibility. */
(() => {
  const root = document.querySelector('#statusApp, .roma-review .desk-main, .roma-review main');
  if (!root || !window.RomaUI?.icon) return;
  const entries = [
    ['#deskMetrics button', el => ({
      submitted:'clock', under_review:'clipboard', waiting_customer:'comment',
      active:'checkCircle', accounting_pending:'wallet', changes_requested:'edit'
    })[el.dataset.deskMetric] || 'inbox'],
    ['#reviewDocumentsTab, #documentsHeading, #reviewDocumentsTitle', 'files'],
    ['#reviewSectionsTab, #customerSections > summary', 'clipboard'],
    ['#reviewDecisionTab', el => root.querySelector('.desk-code-editor') ? 'wallet' : 'shield'],
    ['#reviewRefresh', 'rotate'], ['#documentOriginal', 'download'], ['#documentZoom','zoom'],
    ['#documentApprove', 'check'], ['#documentReturn','edit'],
    ['#detailDocuments button', 'file'],
    ['#customerMessagesHeading', 'comment'], ['#customerTimelineHeading', 'history'],
    ['#customerAccountNav a', el => ({
      '#accountOverview':'grid', '#customerDocumentsPanel':'files',
      '#customerMessagesPanel':'comment', '#customerHistoryPanel':'history'
    })[el.hash]],
    ['#statusMainFields b', el => {
      const value = el.nextElementSibling;
      if (value?.dir === 'ltr') return 'hash';
      if (/days|يوم|دن/i.test(value?.textContent)) return 'calendar';
      if (/SAR|ر\.س|ریال/i.test(value?.textContent)) return 'wallet';
      return el.parentElement.previousElementSibling ? 'building' : 'card';
    }]
  ];
  const decorate = () => {
    for (const [selector, key] of entries) {
      root.querySelectorAll(selector).forEach(el => {
        const name = typeof key === 'string' ? key : key(el);
        if (!name) return;
        const prior = el.querySelector(':scope > svg');
        if (prior && (!prior.dataset.deskGlyph || prior.dataset.deskGlyph === name)) return;
        const svg = window.RomaUI.icon(name);
        if (!svg) return;
        svg.dataset.deskGlyph = name;
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        if (prior) prior.replaceWith(svg);
        else el.prepend(svg);
      });
    }
  };
  let pending = false;
  const observer = new MutationObserver(changes => {
    if (pending || !changes.some(c => [...c.addedNodes].some(n => !n.dataset?.deskGlyph))) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; decorate(); });
  });
  decorate();
  observer.observe(root, {childList:true, subtree:true});
})();
