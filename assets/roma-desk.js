/* Visual embellishments only. The workflow owns text, actions, role checks and visibility. */
(() => {
  const root = document.querySelector('#statusApp, .roma-review .desk-main, .roma-review main');
  if (!root || !window.RomaUI?.icon) return;
  const decorate = (el, name) => {
    if (!el || !name) return;
    const prior = el.querySelector(':scope > svg');
    if (prior && (!prior.dataset.deskGlyph || prior.dataset.deskGlyph === name)) return;
    const svg = window.RomaUI.icon(name);
    if (!svg) return;
    svg.dataset.deskGlyph = name;
    if (prior) prior.replaceWith(svg);
    else el.prepend(svg);
  };

  // Only observe containers rebuilt by the workflow. Search results, the PDF canvas,
  // text entry and history changes need no decoration or full workspace scan.
  const callbacks = new Map();
  const observer = new MutationObserver(records => {
    const updated = new Set();
    for (const {target, addedNodes} of records) {
      if (addedNodes.length === 1 && addedNodes[0].dataset?.deskGlyph) continue;
      updated.add(target);
    }
    for (const el of updated) callbacks.get(el)(el);
  });
  const watch = (id, draw) => {
    const el = root.querySelector('#' + id);
    if (!el) return;
    draw(el);
    callbacks.set(el, draw);
    observer.observe(el, {childList:true});
  };
  if (root.id === 'statusApp') {
    const anchors = {'#accountOverview':'grid', '#customerDocumentsPanel':'files',
      '#customerMessagesPanel':'comment', '#customerHistoryPanel':'history'};
    root.querySelectorAll('#customerAccountNav a').forEach(el => decorate(el, anchors[el.hash]));
    decorate(root.querySelector('#documentsHeading'), 'files');
    decorate(root.querySelector('#customerMessagesHeading'), 'comment');
    decorate(root.querySelector('#customerTimelineHeading'), 'history');
    decorate(root.querySelector('#customerSections > summary'), 'clipboard');
    watch('statusDocs', list => list.querySelectorAll('.flow-doc a').forEach(el => decorate(el, 'download')));
    watch('statusMainFields', fields => {
      fields.querySelectorAll('b').forEach(el => {
        const value = el.nextElementSibling;
        const text = value?.textContent || '';
        const icon = value?.dir === 'ltr' ? 'hash' : /days|يوم|دن/i.test(text) ? 'calendar'
          : /SAR|ر\.س|ریال/i.test(text) ? 'wallet' : el.parentElement.previousElementSibling ? 'building' : 'card';
        decorate(el, icon);
      });
    });
    return;
  }
  const icons = {
    reviewDocumentsTab:'files',reviewDocumentsTitle:'files',reviewSectionsTab:'clipboard',
    reviewRefresh:'rotate',documentOriginal:'download',documentApprove:'check',documentReturn:'edit',
    detailClose:'arrow'
  };
  for (const [id, name] of Object.entries(icons)) decorate(root.querySelector('#' + id), name);
  const decisions = {approve:'checkCircle',reject:'close',request_changes:'edit',
    begin_review:'clipboard',send_to_accounting:'wallet',activate:'check'};
  root.querySelectorAll('[data-decision]').forEach(button => decorate(button, decisions[button.dataset.decision]));
  const metrics = {submitted:'clock',under_review:'clipboard',waiting_customer:'comment',
    active:'checkCircle',accounting_pending:'wallet',changes_requested:'edit'};
  watch('deskMetrics', group => {
    for (const button of group.children) decorate(button, metrics[button.dataset.deskMetric] || 'inbox');
  });
  watch('documentZoom', button => decorate(button, 'zoom'));
  watch('detailDocuments', list => {
    for (const button of list.children) decorate(button, 'file');
  });
  watch('reviewExtras', extras => {
    const editor = extras.querySelector('.desk-code-editor');
    decorate(root.querySelector('#reviewDecisionTab'), editor ? 'wallet' : 'shield');
    decorate(editor?.querySelector('button'), 'check');
    extras.querySelectorAll('.flow-panel:has(.desk-message-time) > h3').forEach(el => decorate(el, 'comment'));
  });
  watch('modernWorkflow', panel => panel.querySelectorAll('.desk-section-actions button')
    .forEach(button => decorate(button, button.nextElementSibling ? 'check' : 'edit')));
})();
