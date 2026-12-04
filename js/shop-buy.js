/* Turns "Notify me" into "Buy" buttons once checkout is live. */
(function () {
  var API = 'https://sixp-checkup.umar-usports.workers.dev';
  var btns = document.querySelectorAll('[data-buy]');
  if (!btns.length) return;
  fetch(API + '/store/status').then(function (r) { return r.json(); }).then(function (s) {
    if (!s.live) return;
    document.querySelectorAll('[data-buy]').forEach(function (b) {
      var p = b.getAttribute('data-buy');
      var label = b.closest('article') && b.closest('article').querySelector('small');
      if (label) label.remove();
      if (p === 'nil') { b.textContent = 'Start the assessment'; b.setAttribute('href', 'nil-score.html#quiz'); b.className = 'btn'; return; }
      b.textContent = 'Buy now'; b.className = 'btn'; b.setAttribute('href', '#');
      b.addEventListener('click', function (e) {
        e.preventDefault(); b.textContent = 'Opening checkout...';
        fetch(API + '/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: p }) })
          .then(function (r) { return r.json(); })
          .then(function (c) { if (c.url) location.href = c.url; else throw new Error(c.error); })
          .catch(function (err) { b.textContent = 'Buy now'; alert((err && err.message) || 'Checkout is unavailable. Please try again.'); });
      });
    });
  }).catch(function () {});
})();
