/* Thank-you page: confirms a guide or bundle purchase and gives the download for the guide bought. */
(function () {
  var API = 'https://sixp-checkup.umar-usports.workers.dev';
  var root = document.getElementById('ty');
  if (!root) return;
  var session = new URLSearchParams(location.search).get('session_id');
  var tries = 0;
  function show(html) { root.innerHTML = html; }
  function load() {
    if (!session) { show('<p class="eyebrow">Thank you</p><h1 class="disp" style="font-size:44px">No purchase found.</h1><p style="margin:0;font-size:17px;color:#3D5A50">If you just paid, use the link in your receipt email, or contact us and we will help.</p><a class="btn" href="/contact.html" style="align-self:flex-start">Contact us</a>'); return; }
    fetch(API + '/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session_id: session }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (!x.ok) { if (tries++ < 4) { show('<p class="eyebrow">Confirming your purchase</p><p style="margin:0;color:#3D5A50">This takes a few seconds.</p>'); return setTimeout(load, 2500); } throw new Error(x.d.error); }
        var d = x.d;
        if (d.credit) { try { localStorage.setItem('nilBundleCredit', d.credit); } catch (e) {} }
        var dl = API + '/download?session_id=' + encodeURIComponent(session);
        var guides = {
          guide: ['The Six-P Parent Guide', 'Your 14-page guide, ready to read or print. Licensed for your family: please don\'t share or resell it.'],
          bundle: ['The Six-P Parent Guide', 'Your 14-page guide, ready to read or print. Licensed for your family: please don\'t share or resell it.'],
          athlete_guide: ['The Six-P Athlete Guide', 'Your 12-page guide, ready to read or print. Licensed for you: please don\'t share or resell it.'],
          workbook: ['The NIL Readiness Workbook', 'Your 11-page workbook, ready to print and fill in. Licensed for you: please don\'t share or resell it.'],
          blueprint: ['The Athlete Brand Blueprint', 'Your 9-page kit plus editable Word templates for your media kit, rate card, pitches and deal tracker. Licensed for you: please don\'t share or resell it.'],
          practitioner_guide: ['The Six-P Practitioner Guide', 'Your 12-page guide, ready to read or print. Licensed for your program\'s staff: please don\'t share it outside your program or resell it.']
        };
        var g = guides[d.product] || guides.guide;
        var html = '<p class="eyebrow">Thank you</p><h1 class="disp" style="font-size:44px">Your purchase is confirmed.</h1>' +
          '<div class="ty-item"><span class="ck-k">' + g[0] + '</span><p>' + g[1] + ' Download links work 5 times in total within 30 days.</p><a class="btn" href="' + dl + '">Download the ' + (d.product === 'workbook' ? 'workbook' : d.product === 'blueprint' ? 'kit' : 'guide') + ' (PDF)</a>' +
          (d.product === 'blueprint' ? ' <a class="btn-line" href="' + dl + '&file=templates">Download the Word templates</a>' : '') + '</div>';
        if (d.product === 'bundle') {
          html += '<div class="ty-item"><span class="ck-k">NIL Readiness Full Report · Included</span><p>Have your athlete take the NIL Readiness Score on this device. The full report unlocks automatically, no extra payment.</p><a class="btn-line" href="/nil-score.html#quiz">Take the NIL Readiness Score</a></div>';
        }
        html += '<p style="margin:0;font-size:14px;color:#5B7469">Bookmark this page: your download link works from here. Stripe also emailed you a receipt.</p>';
        show(html);
      })
      .catch(function (e) { show('<p class="eyebrow">Thank you</p><h1 class="disp" style="font-size:40px">We are still confirming your payment.</h1><p style="margin:0;font-size:17px;color:#3D5A50">' + ((e && e.message) || 'Please refresh this page in a minute.') + '</p>'); });
  }
  load();
})();
