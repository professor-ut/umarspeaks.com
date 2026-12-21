/* NIL Market Value results. The estimate comes from the private scoring service after payment.
   Preview with sample data: /market-value.html?preview=1 (no scoring service needed).
   Uses the Worker routes /mv/status, /mv/checkout, /mv/estimate and /mv/deal. */
(function () {
  var API = 'https://sixp-checkup.umar-usports.workers.dev';
  var root = document.getElementById('rpt');
  if (!root) return;
  var q = new URLSearchParams(location.search);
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

  var rd = null, rid = null; try { rd = JSON.parse(localStorage.getItem('nilReadiness')); rid = localStorage.getItem('nilReadinessId'); } catch (e) {}
  var comboOpen = false, comboId = q.get('id');
  var needsParent = rd && ((Number(rd.age) > 0 && Number(rd.age) < 18) || /^Grade /.test(String(rd.year || '')));

  function msg(title, text, button) {
    root.innerHTML = '<p class="eyebrow">NIL Market Value</p><h1 class="disp" style="font-size:44px">' + esc(title) + '</h1><p style="margin:0;font-size:17px;line-height:1.6;color:#3D5A50">' + text + '</p>' + (button || '');
  }
  function post(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { return { status: r.status, d: d }; }); });
  }
  function num(v) { v = String(v == null ? '' : v).replace(/[,\s$]/g, ''); return v === '' ? null : Number(v); }

  function form(err) {
    var saved = {}; try { saved = JSON.parse(localStorage.getItem('mvInput')) || {}; } catch (e) {}
    function val(k) { return saved[k] != null ? ' value="' + esc(saved[k]) + '"' : ''; }
    root.innerHTML =
      '<p class="eyebrow">NIL Market Value Estimate · Part 2</p>' +
      '<h1 class="disp" style="font-size:44px">WHAT IS YOUR AUDIENCE WORTH?</h1>' +
      '<p class="r-p">Enter your Instagram numbers. Followers are required. For likes and comments, open your last 12 posts, add them up, and divide by 12. Skip them if you are not sure and we will use the average for athletes.</p>' +
      '<form class="mv-form" id="mvf" novalidate>' +
      '<label>Instagram followers<input name="followers" inputmode="numeric" required' + val('followers') + '></label>' +
      '<label>Average likes per post <small>Optional</small><input name="likes" inputmode="numeric"' + val('likes') + '></label>' +
      '<label>Average comments per post <small>Optional</small><input name="comments" inputmode="numeric"' + val('comments') + '></label>' +
      '</form>' +
      (needsParent && !session ? '<label style="display:flex;gap:10px;align-items:flex-start;font-size:15px;line-height:1.5"><input type="checkbox" id="mvparent" style="width:20px;height:20px;margin-top:2px"> I am the athlete\'s parent or guardian. I approve and am completing this purchase.</label>' : '') +
      (err ? '<p class="mv-err">' + esc(err) + '</p>' : '') +
      (session ? '<button class="btn" id="mvgo" style="align-self:flex-start">See your market value</button>'
        : '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><button class="btn" id="mvgo">Unlock your market value · $14.99</button>' +
          (comboOpen && rid ? '<button class="btn-line" id="mvcombo">Get both reports · $19.99</button>' : '') + '</div>' +
          (comboOpen && rid ? '<p class="r-sub" style="margin:0">Both reports = your NIL Readiness Full Report ($9.99) plus NIL Market Value ($14.99). Save $4.99.</p>' : '')) +
      '<p class="r-disc">An estimate for planning, not a fair-market-value ruling for the College Sports Commission\'s NIL Go review.</p>';
    document.getElementById('mvgo').onclick = function () { submit(false); };
    var c = document.getElementById('mvcombo'); if (c) c.onclick = function () { submit(true); };
  }

  function submit(combo) {
    var f = document.getElementById('mvf');
    var inputs = { followers: num(f.followers.value), likes: num(f.likes.value), comments: num(f.comments.value), postsPerYear: 12 };
    if (inputs.followers === null || !(inputs.followers >= 0)) return form('Enter your follower count as a number.');
    try { localStorage.setItem('mvInput', JSON.stringify(inputs)); } catch (e) {}
    if (session) return estimate(inputs);
    var p = document.getElementById('mvparent');
    if (needsParent && !(p && p.checked)) return form('A parent or guardian needs to approve this purchase.');
    var b = document.getElementById(combo ? 'mvcombo' : 'mvgo'); b.disabled = true; b.textContent = 'Opening checkout...';
    post('/mv/checkout', { readiness: rd, parentOk: !!(p && p.checked), combo: !!combo, id: rid })
      .then(function (x) { if (x.d.url) location.href = x.d.url; else form(x.d.error || 'Checkout is unavailable. Please try again.'); })
      .catch(function () { form('Checkout is unavailable. Please try again.'); });
  }

  function estimate(inputs) {
    msg('Calculating...', 'This takes a few seconds.');
    post('/mv/estimate', { session_id: session, inputs: inputs, readiness: rd })
      .then(function (x) {
        if (x.status === 200) return render(x.d);
        if (x.status === 400) return form((x.d.errors && x.d.errors[0] && x.d.errors[0].message) || 'Please check your numbers.');
        if (x.status === 402 && tries < 4) { tries++; return setTimeout(function () { estimate(inputs); }, 2500); }
        msg('We could not confirm your payment.', 'If you were charged, reach us through the <a href="/contact.html">contact page</a> and we will fix it right away.');
      })
      .catch(function () { msg('We could not load your market value.', 'Please refresh the page in a moment.'); });
  }

  function dealForm() {
    return '<div class="rw no-print" id="mvdeal" style="border-left-color:#D9B44A"><h3>Signed a deal? Help make this tool more accurate.</h3>' +
      '<p class="r-p" style="margin-bottom:12px">Share what a past or current deal paid. No names of people or businesses are asked.</p>' +
      '<form class="mv-form" id="dealf" novalidate>' +
      '<label>Total paid, in dollars<small>Products count at store value</small><input name="amount" inputmode="numeric"></label>' +
      '<label>Number of posts, stories or videos<input name="posts" inputmode="numeric"></label>' +
      '<label>Kind of business<select name="business" style="min-height:48px;border:1px solid #9FC4B8;border-radius:4px;font:inherit"><option value="local">Local business</option><option value="brand">Regional or national brand</option><option value="collective">Collective</option><option value="other">Other</option></select></label>' +
      '</form>' +
      '<div style="display:flex;flex-wrap:wrap;gap:16px;font-size:15px;margin:12px 0">Also included: <label><input type="checkbox" name="x" value="appearance"> Appearance or autographs</label><label><input type="checkbox" name="x" value="camp"> Camp or clinic</label><label><input type="checkbox" name="x" value="ads"> Photo used in ads</label></div>' +
      '<label style="display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.5"><input type="checkbox" id="dealok" style="width:20px;height:20px;margin-top:2px"> ' + (needsParent ? 'The athlete and a parent or guardian agree' : 'I agree') + ' to share this deal\'s details, without the athlete\'s name, to help make NIL estimates more accurate. I can ask to have it deleted at any time through the contact page.</label>' +
      '<p class="mv-err" id="dealerr"></p><button class="btn-line" id="dealgo" style="align-self:flex-start">Share this deal</button></div>';
  }
  function wireDeal() {
    var g = document.getElementById('dealgo'); if (!g) return;
    g.onclick = function () {
      var f = document.getElementById('dealf'), e = document.getElementById('dealerr');
      var extras = [].slice.call(document.querySelectorAll('#mvdeal input[name=x]:checked')).map(function (i) { return i.value; });
      var inp = {}; try { inp = JSON.parse(localStorage.getItem('mvInput')) || {}; } catch (er) {}
      var body = { consent: document.getElementById('dealok').checked, amount: num(f.amount.value), posts: num(f.posts.value), business: f.business.value, extras: extras, followers: inp.followers, likes: inp.likes, comments: inp.comments, readiness: rd };
      if (!body.consent) { e.textContent = 'Please check the consent box.'; return; }
      if (body.amount === null || !(body.posts >= 1)) { e.textContent = 'Enter the amount and the number of posts.'; return; }
      g.disabled = true; g.textContent = 'Sending...';
      post('/mv/deal', body).then(function (x) {
        if (x.status === 200) document.getElementById('mvdeal').innerHTML = '<h3>Thank you.</h3><p class="r-p">Your deal helps every athlete who uses this tool get a more accurate number.</p>';
        else { e.textContent = x.d.error || 'Please try again.'; g.disabled = false; g.textContent = 'Share this deal'; }
      }).catch(function () { e.textContent = 'Please try again.'; g.disabled = false; g.textContent = 'Share this deal'; });
    };
  }

  function yearText(posts) {
    var lo = yr(last.perPost.low * posts), hi = yr(last.perPost.high * posts);
    return '<b>' + usd(lo) + '–' + usd(hi) + '</b><small>At ' + posts + ' sponsored post' + (posts === 1 ? '' : 's') + ' a year</small>';
  }

  function render(r) {
    last = r;
    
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
      '<div class="r-top"><div><p class="eyebrow">NIL Market Value Estimate' + (preview ? ' · Sample preview' : '') + '</p><p class="r-sub">Tool by Dr. U.T. Muhammad · ' + esc(date) + '</p></div><button class="btn-line no-print" onclick="window.print()">Print or save as PDF</button></div>' +
      '<div><h1 class="disp" style="font-size:44px;margin:0 0 6px">YOUR NIL MARKET VALUE</h1><p class="r-p" style="font-size:18px">What Your Audience Is Worth to Businesses</p></div>' +
      '<div><span class="ck-k">Estimated value per sponsored post</span><div class="disp mv-big" style="margin-top:6px">' + rng(r.perPost) + '</div><p class="r-sub">' + r.inputs.followers.toLocaleString('en-US') + ' Instagram followers. ' + esc(eng) + '</p><p class="r-sub" style="margin-top:4px"><strong>Built on published research. Updated as athletes report real deals.</strong></p></div>' +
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
      (comboId && session ? '<div class="r-next no-print"><span class="ck-k" style="color:#D9B44A">Included with your purchase</span><h3>Your NIL Readiness Full Report</h3><p>Your category scores, watch areas and next steps.</p><a class="btn-gold" href="/nil-report.html?id=' + encodeURIComponent(comboId) + '&session_id=' + encodeURIComponent(session) + '">Open your full readiness report</a></div>' : '') +
      (preview ? '' : dealForm()) +
      '<details><summary>How this is calculated</summary><p style="margin:8px 0 0">This estimate uses a published research method that values a post by what businesses pay to reach your followers and to earn likes and comments, updated to today\'s prices. It counts sponsored social media posts only. Appearances, camps and other deals are extra. Sources: Kunkel, Baker, Baker &amp; Doyle (2021), <em>Sport Management Review</em>; Cocco, Kunkel &amp; Baker (2023), <em>Journal of Sport Management</em>.</p></details>' +
      '<p class="r-disc">An estimate for planning, not a fair-market-value ruling for the College Sports Commission\'s NIL Go review. Revenue-sharing payments from your school are separate. © 2026 Umar T. Muhammad, LLC. Tool by Dr. U.T. Muhammad. This report is for the athlete\'s personal use.</p>';

    wireDeal();
    var s = document.getElementById('mvposts');
    s.oninput = function () { document.getElementById('mvn').textContent = s.value; document.getElementById('mvyear').innerHTML = yearText(Number(s.value)); };
  }

  if (preview) return render(SAMPLE);
  if (!rd || !rd.tierName) return msg('Start with your NIL Readiness Score.', 'Your market value builds on your readiness results. Take the free NIL Readiness Score first on this device, then come back.', '<a class="btn" href="/nil-score.html#quiz" style="align-self:flex-start">Take the assessment</a>');
  if (session) {
    var saved = null; try { saved = JSON.parse(localStorage.getItem('mvInput')); } catch (e) {}
    if (saved && saved.followers != null) return estimate(saved);
    return form();
  }
  fetch(API + '/mv/status').then(function (r) { return r.json(); }).then(function (d) {
    comboOpen = !!d.combo;
    if (d.live) return form();
    msg('NIL Market Value opens soon.', 'Join the waitlist to be first when it opens.', '<a class="btn" href="/nil-score.html#waitlist" style="align-self:flex-start">Join the waitlist</a>');
  }).catch(function () { form(); });
})();
