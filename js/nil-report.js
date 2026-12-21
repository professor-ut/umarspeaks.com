/* NIL Readiness full report. The report content comes from the private scoring service after payment. */
(function () {
  var API = 'https://sixp-checkup.umar-usports.workers.dev';
  var root = document.getElementById('rpt');
  if (!root) return;
  var q = new URLSearchParams(location.search);
  var id = q.get('id'); try { id = id || localStorage.getItem('nilReadinessId'); } catch (e) {}
  var session = q.get('session_id');
  var tries = 0;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function color(v) { return v >= 80 ? '#00694E' : v >= 55 ? '#20786C' : '#C9A227'; }

  function msg(title, text, button) {
    root.innerHTML = '<p class="eyebrow">NIL Readiness Report</p><h1 class="disp" style="font-size:44px">' + esc(title) + '</h1><p style="margin:0;font-size:17px;line-height:1.6;color:#3D5A50">' + text + '</p>' + (button || '');
  }

  function load() {
    if (!id) { msg('No report found.', 'Take the NIL Readiness Score first, then unlock your full report.', '<a class="btn" href="/nil-score.html#quiz" style="align-self:flex-start">Take the assessment</a>'); return; }
    fetch(API + '/nil/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id, session_id: session }) })
      .then(function (r) { return r.json().then(function (d) { return { status: r.status, d: d }; }); })
      .then(function (x) {
        if (x.status === 200) return render(x.d);
        if (x.status === 402 && session && tries < 4) { tries++; msg('Confirming your payment...', 'This takes a few seconds.'); return setTimeout(load, 2500); }
        if (x.status === 402) {
          var btn = x.d.live ? '<button class="btn" id="unlock" style="align-self:flex-start">Unlock the full report · $9.99</button>' : '<a class="btn" href="/nil-score.html#waitlist" style="align-self:flex-start">Tell me when reports open</a>';
          msg('Your full report is locked.', 'Unlock your score, all six categories, your watch areas and next steps.', btn);
          var u = document.getElementById('unlock'); if (u) u.onclick = function () { checkout(u); };
          return;
        }
        msg('Report not found.', 'This report may have expired. Take the NIL Readiness Score again to get a new one.', '<a class="btn" href="/nil-score.html#quiz" style="align-self:flex-start">Take the assessment</a>');
      })
      .catch(function () { msg('We could not load your report.', 'Please refresh the page in a moment.'); });
  }

  function checkout(btn) {
    btn.disabled = true; btn.textContent = 'Opening checkout...';
    fetch(API + '/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: 'nil_report', id: id }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d.url) location.href = d.url; else throw new Error(d.error); })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Unlock the full report · $9.99'; alert((e && e.message) || 'Checkout is unavailable. Please try again.'); });
  }

  function render(r) {
    try { localStorage.setItem('nilReadinessId', id); } catch (e) {}
    if (session) history.replaceState(null, '', location.pathname + '?id=' + encodeURIComponent(id));
    var date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    var bars = r.categories.map(function (c) {
      return '<div class="rb"><div class="rb-l"><span>' + esc(c.name) + '</span><b>' + c.score + '</b></div><div class="rb-t"><span style="width:' + Math.max(c.score, 2) + '%;background:' + color(c.score) + '"></span></div></div>';
    }).join('');
    var watch = r.watch.map(function (w) {
      return '<div class="rw"><h3>' + esc(w.name) + ' <small>' + w.score + ' / 100</small></h3><ol>' + w.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol></div>';
    }).join('');
    root.innerHTML =
      '<div class="r-top"><div><p class="eyebrow">NIL Readiness Report</p><p class="r-sub">Built around Dr. U.T. Muhammad\'s NIL Activity Scale · ' + esc(date) + '</p></div><button class="btn-line no-print" onclick="window.print()">Print or save as PDF</button></div>' +
      '<div class="r-hero"><div class="r-score"><span class="disp">' + r.overall + '</span><small>out of 100</small></div><div><span class="ck-k">Your tier</span><h1 class="disp" style="font-size:40px;margin:4px 0 8px">' + esc(r.tierName) + '</h1><p style="margin:0;font-size:17px;line-height:1.55;color:#3D5A50">' + esc(r.tierText) + '</p></div></div>' +
      (r.exposed ? '<div class="r-flag"><strong>Active but exposed.</strong> ' + esc(r.exposed) + '</div>' : '') +
      '<h2 class="disp r-h">Your Six Categories</h2><div class="r-bars">' + bars + '</div>' +
      '<h2 class="disp r-h">Your NIL Mindset</h2><p class="r-p">These two categories come from Dr. U.T. Muhammad\'s NIL Activity Scale. They show how you see your name, image and likeness as a business asset.</p>' +
      '<div class="r-two"><div><span class="ck-k">Brand Value</span><b class="disp">' + r.mindset.brand + '</b></div><div><span class="ck-k">Business Mindset</span><b class="disp">' + r.mindset.business + '</b></div><div><span class="ck-k">NIL-Entrepreneurship Orientation</span><b class="disp">' + r.orientation.toFixed(2) + '</b><small>on a 1 to 5 scale</small></div></div>' +
      '<h2 class="disp r-h">Your Strength</h2><p class="r-p"><strong>' + esc(r.strength.name) + ' (' + r.strength.score + ').</strong> This is where you are most prepared. Use it as your foundation while you build up your watch areas.</p>' +
      '<h2 class="disp r-h">Your Watch Areas and Next Steps</h2>' + watch +
      '<div class="r-next no-print"><span class="ck-k" style="color:#D9B44A">Part 2 of the NIL assessment</span><h3>Now open: NIL Market Value Estimate</h3><p>Your readiness report is half of the full NIL assessment. See what your audience is worth to businesses, per post, per year and per deal, plus your combined tier.</p><a class="btn-gold" href="/market-value.html">Unlock your market value · $14.99</a></div>' +
      '<p class="r-disc">' + esc(r.disclaimer) + ' © 2026 Umar T. Muhammad, LLC. The NIL Activity Scale is the property of Umar T. Muhammad, LLC. This report is for the athlete\'s personal use.</p>';
  }
  load();
})();
