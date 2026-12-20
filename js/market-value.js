/* NIL Market Value results. The estimate comes from the private scoring service after payment.
   Preview with sample data: /market-value.html?preview=1 (no scoring service needed). */
(function () {
  var API = 'https://sixp-checkup.umar-usports.workers.dev';
  var root = document.getElementById('rpt');
  if (!root) return;
  var q = new URLSearchParams(location.search);
  var id = q.get('id'); try { id = id || localStorage.getItem('nilReadinessId'); } catch (e) {}
  var session = q.get('session_id');
  var preview = q.get('preview') === '1';
  var last = null, tries = 0;

  var SAMPLE = {
    ok: true, version: '1.2',
    inputs: { followers: 20000, likes: 1080, comments: 40, usedDefaultEngagement: true, postsPerYear: 12, verified: false },
    perPost: { low: 620, high: 990 },
    perYear: { low: 7400, high: 12000, posts: 12 },
    fullPotential: { low: 32000, high: 51500, posts: 52 },
    typicalDeal: { low: 2200, high: 3500, posts: 3.5 },
    peer: { label: null, percentile: null, note: 'Peer comparison coming as more athletes join.' },
    profile: { key: 'contender', name: 'Contender', text: 'You are prepared, and your audience is still growing. Focus on growing and engaging your audience.' },
    benchmarks: { medianDeal: 115, nonP5Average: 906 }
  };
  var PROFILES = [
    ['contender', 'Contender', 'Ready · audience still growing'],
    ['playoffReady', 'Playoff Ready', 'Ready · higher market value'],
    ['preseason', 'Preseason', 'Building readiness · audience still growing'],
    ['breakout', 'Breakout', 'Building readiness · higher market value']
  ];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function usd(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  function rng(r) { return usd(r.low) + '–' + usd(r.high); }
  function yr(v) { return v < 10000 ? Math.round(v / 100) * 100 : Math.round(v / 500) * 500; }

  function msg(title, text, button) {
    root.innerHTML = '<p class="eyebrow">NIL Market Value</p><h1 class="disp" style="font-size:44px">' + esc(title) + '</h1><p style="margin:0;font-size:17px;line-height:1.6;color:#3D5A50">' + text + '</p>' + (button || '');
  }

  function form(err) {
    root.innerHTML =
      '<span class="mv-beta">Beta</span><p class="eyebrow">NIL Market Value · Part 2</p>' +
      '<h1 class="disp" style="font-size:44px">WHAT IS YOUR AUDIENCE WORTH?</h1>' +
      '<p class="r-p">Enter your Instagram numbers. Followers are required. For likes and comments, open your last 12 posts, add them up, and divide by 12. Skip them if you are not sure and we will use the average for athletes.</p>' +
      '<form class="mv-form" id="mvf" novalidate>' +
      '<label>Instagram followers<input name="followers" inputmode="numeric" required></label>' +
      '<label>Average likes per post <small>Optional</small><input name="likes" inputmode="numeric"></label>' +
      '<label>Average comments per post <small>Optional</small><input name="comments" inputmode="numeric"></label>' +
      '</form>' + (err ? '<p class="mv-err">' + esc(err) + '</p>' : '') +
      '<button class="btn" id="mvgo" style="align-self:flex-start">See my market value</button>';
    document.getElementById('mvgo').onclick = submit;
  }

  function num(v) { v = String(v || '').replace(/[,\s]/g, ''); return v === '' ? null : Number(v); }

  function submit() {
    var f = document.getElementById('mvf');
    var body = { id: id, session_id: session, followers: num(f.followers.value), likes: num(f.likes.value), comments: num(f.comments.value), postsPerYear: 12 };
    if (body.followers === null || !(body.followers >= 0)) return form('Enter your follower count as a number.');
    try { sessionStorage.setItem('mvInput', JSON.stringify(body)); } catch (e) {}
    request(body);
  }

  function request(body) {
    msg('Calculating...', 'This takes a few seconds.');
    fetch(API + '/nil/market-value', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { return { status: r.status, d: d }; }); })
      .then(function (x) {
        if (x.status === 200) return render(x.d);
        if (x.status === 400) return form((x.d.errors && x.d.errors[0] && x.d.errors[0].message) || 'Please check your numbers.');
        if (x.status === 402 && session && tries < 4) { tries++; return setTimeout(function () { request(body); }, 2500); }
        if (x.status === 402) {
          var btn = x.d.live ? '<button class="btn" id="unlock" style="align-self:flex-start">Unlock your market value</button>' : '<a class="btn" href="/nil-score.html#waitlist" style="align-self:flex-start">Tell me when it opens</a>';
          msg('Your market value is locked.', 'Unlock your value per post and per year, your combined tier and how to grow your number.', btn);
          var u = document.getElementById('unlock'); if (u) u.onclick = function () { checkout(u); };
          return;
        }
        if (x.status === 403) return msg('A parent or guardian needs to approve this.', 'Athletes under 18 need permission from a parent or guardian, who completes the purchase.');
        msg('We could not find your readiness results.', 'Take the NIL Readiness Score first. Your market value builds on it.', '<a class="btn" href="/nil-score.html#quiz" style="align-self:flex-start">Take the assessment</a>');
      })
      .catch(function () { msg('We could not load your market value.', 'Please refresh the page in a moment.'); });
  }

  function checkout(btn) {
    btn.disabled = true; btn.textContent = 'Opening checkout...';
    fetch(API + '/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: 'nil_market_value', id: id }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d.url) location.href = d.url; else throw new Error(d.error); })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Unlock your market value'; alert((e && e.message) || 'Checkout is unavailable. Please try again.'); });
  }

  function yearText(posts) {
    var lo = yr(last.perPost.low * posts), hi = yr(last.perPost.high * posts);
    return '<b>' + usd(lo) + '–' + usd(hi) + '</b><small>At ' + posts + ' sponsored post' + (posts === 1 ? '' : 's') + ' a year</small>';
  }

  function render(r) {
    last = r;
    if (session && id) history.replaceState(null, '', location.pathname + '?id=' + encodeURIComponent(id));
    var date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    var grid = PROFILES.map(function (p) {
      return '<div class="' + (p[0] === r.profile.key ? 'on' : '') + '"><b>' + p[1] + '</b><span>' + p[2] + '</span></div>';
    }).join('');
    var eng = r.inputs.usedDefaultEngagement
      ? 'You skipped likes or comments, so this uses the average engagement for athletes (5.6% of followers). Athletes who enter their real numbers often see a higher estimate.'
      : 'Based on the likes and comments you entered.';
    var peer = r.peer && r.peer.percentile != null
      ? '<p class="r-p">Compared with other ' + esc(r.peer.label) + ' athletes, your estimate is higher than <strong>' + r.peer.percentile + '%</strong>.</p>'
      : (r.peer && r.peer.note ? '<p class="r-p" style="color:#5B7469">' + esc(r.peer.note) + '</p>' : '');

    root.innerHTML =
      '<div class="r-top"><div><p class="eyebrow">NIL Market Value' + (preview ? ' · Sample preview' : '') + '</p><p class="r-sub">Tool by Dr. U.T. Muhammad · ' + esc(date) + '</p></div><button class="btn-line no-print" onclick="window.print()">Print or save as PDF</button></div>' +
      '<div><h1 class="disp" style="font-size:44px;margin:0 0 6px">YOUR NIL MARKET VALUE</h1><p class="r-p" style="font-size:18px">What Your Audience Is Worth to Businesses</p></div>' +
      '<div><span class="ck-k">Estimated value per sponsored post</span><div class="disp mv-big" style="margin-top:6px">' + rng(r.perPost) + '</div><p class="r-sub">' + r.inputs.followers.toLocaleString('en-US') + ' Instagram followers. ' + esc(eng) + '</p></div>' +
      '<div class="mv-range">' +
        '<div id="mvyear">' + yearText(r.perYear.posts) + '</div>' +
        '<div><b>' + rng(r.typicalDeal) + '</b><small>A typical deal includes 3–4 posts</small></div>' +
        '<div><b>Up to ' + usd(r.fullPotential.high) + '</b><small>If every week had a sponsored post (52 a year). Few athletes reach this.</small></div>' +
      '</div>' +
      '<div class="mv-slider no-print"><label for="mvposts" class="ck-k">Sponsored posts a year: <span id="mvn">' + r.perYear.posts + '</span></label><input type="range" id="mvposts" min="1" max="52" value="' + r.perYear.posts + '"></div>' +
      '<div class="mv-check"><strong>Reality check.</strong> Most NIL deals are small. Half of all deals athletes reported through Teamworks in 2023–24 paid ' + usd(r.benchmarks.medianDeal) + ' or less, while a few large deals pulled the average up to $4,422.</div>' +
      peer +
      '<h2 class="disp r-h">Your Combined Tier</h2>' +
      '<div class="r-hero"><div class="r-score" style="min-width:200px"><span class="disp" style="font-size:40px">' + esc(r.profile.name) + '</span><small>Readiness + market value</small></div><div><p class="r-p" style="font-size:18px">' + esc(r.profile.text) + '</p></div></div>' +
      '<div><div class="mv-axis" style="margin-bottom:6px">Lower market value → higher market value</div><div class="mv-grid">' + grid + '</div></div>' +
      (r.profile.key === 'breakout' ? '<div class="r-flag"><strong>Before you say yes.</strong> Your audience is ahead of your readiness. Start with the lowest category in your NIL Readiness Report.</div>' : '') +
      '<h2 class="disp r-h">Grow Your Value</h2>' +
      '<div class="rw" style="border-left-color:#00694E"><ol>' +
        '<li><strong>Show who you are off the field.</strong> Research on athlete brands finds lifestyle, character and connection with fans shape a brand more than performance or looks.</li>' +
        '<li><strong>Talk with your followers.</strong> Comments count for more per person than likes. Reply, ask questions, go live.</li>' +
        '<li><strong>Build before the big moment.</strong> Followings grow most around big events, like signing day, the playoffs or the draft, and active accounts gain the most.</li>' +
      '</ol></div>' +
      '<details><summary>How this is calculated</summary><p style="margin:8px 0 0">This estimate uses a published research method that values a post by what businesses pay to reach your followers and to earn likes and comments, updated to today\'s prices. It counts sponsored social media posts only. Appearances, camps and other deals are extra. Sources: Kunkel, Baker, Baker &amp; Doyle (2021), <em>Sport Management Review</em>; Cocco, Kunkel &amp; Baker (2023), <em>Journal of Sport Management</em>.</p></details>' +
      '<p class="r-disc">An estimate for planning, not a fair-market-value ruling for the College Sports Commission\'s NIL Go review. Revenue-sharing payments from your school are separate. © 2026 Umar T. Muhammad, LLC. Tool by Dr. U.T. Muhammad. This report is for the athlete\'s personal use.</p>';

    var s = document.getElementById('mvposts');
    s.oninput = function () { document.getElementById('mvn').textContent = s.value; document.getElementById('mvyear').innerHTML = yearText(Number(s.value)); };
  }

  if (preview) return render(SAMPLE);
  if (!id) return msg('Start with your NIL Readiness Score.', 'Your market value builds on your readiness results.', '<a class="btn" href="/nil-score.html#quiz" style="align-self:flex-start">Take the assessment</a>');
  var saved = null; try { saved = JSON.parse(sessionStorage.getItem('mvInput')); } catch (e) {}
  if (session && saved) { saved.session_id = session; return request(saved); }
  form();
})();
