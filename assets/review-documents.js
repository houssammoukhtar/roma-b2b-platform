(() => {
  'use strict';
  const catalog = new URL('vendor/pdfjs-6.5.438/', document.currentScript.src);
  let library;
  const pdfLibrary = () => library ??= import(new URL('pdf.min.mjs', catalog)).then(pdf => {
    pdf.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', catalog).href;
    return pdf;
  }).catch(error => {
    library = undefined;
    throw error;
  });

  window.romaReviewDocuments = (root, copy, onSelect) => {
    const files = root.querySelector('#detailDocuments');
    const mobileFile = root.querySelector('#mobileDocumentSelect');
    const mobileStatus = root.querySelector('#mobileDocumentStatus');
    const viewer = root.querySelector('#documentViewer');
    const viewport = root.querySelector('#documentViewport');
    const message = root.querySelector('#documentMessage');
    const title = root.querySelector('#documentTitle');
    const original = root.querySelector('#documentOriginal');
    const controls = root.querySelector('#documentControls');
    const previous = root.querySelector('#documentPrevious');
    const next = root.querySelector('#documentNext');
    const pageLabel = root.querySelector('#documentPage');
    const zoomButton = root.querySelector('#documentZoom');
    const widePreview = window.matchMedia('(min-width: 901px)');
    let applicationId, entries = [], active, showing, paint;

    function close() {
      if (!showing) return;
      const old = showing;
      showing = null;
      old.abort.abort();
      if (old.url) URL.revokeObjectURL(old.url);
      if (old.loading) old.loading.destroy().catch(() => {});
      viewport.replaceChildren();
    }

    function updateControls(state) {
      controls.hidden = false;
      previous.hidden = next.hidden = pageLabel.hidden = !state.pdf;
      previous.disabled = state.page === 1;
      next.disabled = !state.pdf || state.page === state.pdf.numPages;
      if (state.pdf) pageLabel.textContent = copy('previewPage') + ' ' + state.page + ' / ' + state.pdf.numPages;
      zoomButton.textContent = copy(state.zoom ? (state.pdf && widePreview.matches ? 'previewFitPage' : 'previewFit') : 'previewZoom');
    }

    async function render(state) {
      if (!viewport.clientWidth) return;
      const currentPaint = paint = {};
      updateControls(state);
      const page = await state.pdf.getPage(state.page);
      if (showing !== state || paint !== currentPaint) return;
      const natural = page.getViewport({scale: 1});
      const availableWidth = Math.max(1, viewport.clientWidth - 16);
      const availableHeight = parseFloat(getComputedStyle(viewport).maxHeight) - 16;
      const fitPage = widePreview.matches && Number.isFinite(availableHeight) && availableHeight > 0;
      const fittedWidth = fitPage ? Math.min(availableWidth, availableHeight * natural.width / natural.height) : availableWidth;
      const width = state.zoom ? Math.max(availableWidth, fittedWidth * 1.7) : fittedWidth;
      const cssScale = Math.min(4, width / natural.width);
      const density = Math.min(2, window.devicePixelRatio || 1, 2800 / (Math.max(natural.width, natural.height) * cssScale));
      const frame = page.getViewport({scale: cssScale * density});
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(frame.width);
      canvas.height = Math.ceil(frame.height);
      canvas.style.width = Math.round(natural.width * cssScale) + 'px';
      canvas.setAttribute('role','img');
      canvas.setAttribute('aria-label', title.textContent + ' · ' + pageLabel.textContent);
      await page.render({canvas, viewport: frame, annotationMode: 0}).promise;
      if (showing !== state || paint !== currentPaint) return;
      viewport.replaceChildren(canvas);
      viewport.scrollTo(0, 0);
      message.hidden = true;
    }

    function showError(state) {
      if (showing !== state) return;
      viewport.replaceChildren();
      message.hidden = false;
      message.textContent = copy('previewUnavailable');
      controls.hidden = true;
    }

    async function open(entry) {
      close();
      active = entry.id;
      onSelect(entry.section);
      mobileFile.value = active;
      mobileStatus.textContent = entry.review;
      mobileStatus.dataset.status = entry.status || '';
      const state = showing = {abort: new AbortController(),page: 1,zoom: false};
      for (const button of files.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.documentId === active));
      viewer.hidden = false;
      controls.hidden = true;
      title.textContent = entry.title;
      original.href = 'b2b-api.php?action=download&doc=' + encodeURIComponent(entry.id);
      message.textContent = copy('previewLoading');
      message.hidden = false;
      try {
        const params = new URLSearchParams({action:'preview_file',id:applicationId,doc:entry.id});
        const response = await fetch('b2b-api.php?' + params, {signal:state.abort.signal,cache:'no-store'});
        if (!response.ok) throw new Error('preview-request');
        const blob = await response.blob();
        if (showing !== state) return;
        if (blob.type === 'application/pdf') {
          const pdf = await pdfLibrary();
          const buffer = await blob.arrayBuffer();
          if (showing !== state) return;
          state.loading = pdf.getDocument({
            data:buffer,isEvalSupported:false,enableXfa:false,
            cMapUrl:new URL('cmaps/', catalog).href,cMapPacked:true,
            standardFontDataUrl:new URL('standard_fonts/', catalog).href,
            wasmUrl:new URL('wasm/', catalog).href,iccUrl:new URL('iccs/', catalog).href
          });
          state.pdf = await state.loading.promise;
          if (showing === state) await render(state);
        } else if (blob.type.startsWith('image/')) {
          const photo = document.createElement('img');
          photo.alt = entry.title;
          state.url = URL.createObjectURL(blob);
          photo.src = state.url;
          await photo.decode();
          if (showing !== state) return;
          viewport.replaceChildren(photo);
          updateControls(state);
          message.hidden = true;
        } else throw new Error('preview-type');
      } catch {
        showError(state);
      }
    }

    function go(delta) {
      const state = showing;
      if (!state?.pdf) return;
      state.page = Math.max(1, Math.min(state.pdf.numPages, state.page + delta));
      render(state).catch(() => showError(state));
    }
    previous.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    zoomButton.addEventListener('click', () => {
      const state = showing;
      if (!state) return;
      state.zoom = !state.zoom;
      if (state.pdf) render(state).catch(() => showError(state));
      else {
        viewport.classList.toggle('is-zoomed', state.zoom);
        updateControls(state);
      }
    });
    const resize = new ResizeObserver(([entry]) => {
      if (showing?.pdf && entry.contentRect.width > 0 && showing.width !== entry.contentRect.width) {
        const state = showing;
        state.width = entry.contentRect.width;
        render(state).catch(() => showError(state));
      }
    });
    resize.observe(viewport);
    mobileFile.addEventListener('change', () => {
      const entry = entries.find(item => item.id === mobileFile.value);
      if (entry) open(entry);
    });

    return {
      show(id, documents) {
        const keep = id === applicationId ? active : null;
        close();
        applicationId = id;
        entries = documents;
        files.replaceChildren();
        mobileFile.replaceChildren(...entries.map(entry => new Option(entry.title, entry.id)));
        viewer.hidden = !entries.length;
        root.querySelector('#documentsEmpty').hidden = !!entries.length;
        for (const entry of entries) {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.documentId = entry.id;
          const name = document.createElement('strong');
          name.textContent = entry.title;
          button.append(name);
          if (entry.review) {
            const status = document.createElement('small');
            status.textContent = entry.review;
            status.dataset.status = entry.status;
            button.append(status);
          }
          button.addEventListener('click', () => {
            viewport.classList.remove('is-zoomed');
            open(entry);
          });
          files.append(button);
        }
        viewport.classList.remove('is-zoomed');
        const first = entries.find(entry => entry.id === keep) || entries.find(entry => entry.status === 'rejected') || entries[0];
        if (first) open(first);
      },
      close
    };
  };
})();
