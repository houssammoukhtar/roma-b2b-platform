;(() => {
  'use strict';

  function init() {
    const figures = document.getElementById('figures');
    if (!figures || !window.IntersectionObserver || !window.requestAnimationFrame || !window.matchMedia) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) return;

    const targets = new Map();
    for (const el of figures.querySelectorAll('bdi[data-roma-count]')) {
      const text = el.textContent.trim();
      // Animate the displayed digits only. Keep the original label for assistive technology.
      const match = /^\+(\d{1,3})(?:([.,])(\d{1,2}))?([kMB]?)$/.exec(text);
      if (!match || el.childElementCount) continue;
      const [, whole, separator, decimal, suffix] = match;
      const value = Number(whole + (decimal || ''));
      if (value > 0) targets.set(el, { value, separator, suffix, places: decimal?.length || 0 });
    }
    function format(item, count) {
      const digits = String(count).padStart(item.places + 1, '0');
      const number = item.places
        ? digits.slice(0, -item.places) + item.separator + digits.slice(-item.places)
        : digits;
      return '+' + number + item.suffix;
    }
    if (!targets.size) return;

    const duration = 1250;
    const running = new Map();
    let frame = 0;

    function finish(el) {
      const item = running.get(el);
      if (!item) return;
      // Restore the same text node, not an approximation produced by the formatter.
      if (item.source.parentNode === el) el.replaceChildren(...item.source.childNodes);
      running.delete(el);
      targets.delete(el);
      observer.unobserve(el);
      if (!running.size) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      if (!targets.size) {
        observer.disconnect();
        document.removeEventListener('visibilitychange', visibility);
        window.removeEventListener('pagehide', stop);
        reduce.removeEventListener?.('change', visibility);
      }
    }

    function tick(now) {
      for (const [el, item] of running) {
        const t = Math.max(0, (now - item.start) / duration);
        if (t >= 1 || !el.isConnected || document.hidden || reduce.matches) {
          finish(el);
          continue;
        }
        const count = Math.floor(item.value * t * (1.78 - 0.78 * t));
        if (item.last === count) continue;
        item.last = count;
        item.face.dataset.frame = format(item, count);
      }
      if (running.size) frame = requestAnimationFrame(tick);
    }

    function begin(el) {
      const target = targets.get(el);
      if (!target || running.has(el) || document.hidden || reduce.matches) return;
      // The original text reserves the final width and is the only accessible value.
      const source = document.createElement('span');
      const face = document.createElement('span');
      source.className = 'roma-count-source';
      face.className = 'roma-count-face';
      face.setAttribute('aria-hidden', 'true');
      face.dataset.frame = format(target, 0);
      source.append(...el.childNodes);
      el.append(source, face);
      running.set(el, { ...target, source, face, start: performance.now(), last: 0 });
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function stop() {
      for (const el of running.keys()) finish(el);
    }

    function visibility() {
      if (document.hidden || reduce.matches) {
        observer.disconnect();
        stop();
        return;
      }
      for (const el of targets.keys()) observer.observe(el);
    }

    // Avoid using up the animation when only a sliver appears at the viewport edge.
    const visibleRatio = 0.65;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= visibleRatio) begin(entry.target);
        else if (!entry.isIntersecting) finish(entry.target);
      }
    }, { threshold: [0, visibleRatio] });
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', stop);
    reduce.addEventListener?.('change', visibility);
    visibility();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
