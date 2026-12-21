/* NIL Readiness Score
   Questions load from Dr. U.T. Muhammad's private scoring service; they are not stored in this file.
   The NIL Activity Scale is (c) 2026 Umar T. Muhammad, LLC. All rights reserved. */
(function () {
  var API = 'https://sixp-checkup.umar-usports.workers.dev';
  var root = document.getElementById('nil');
  if (!root) return;

  var Q = null; // questions from the service
  var state = { step: 0, info: {}, answers: {} };
  var YEARS = ['Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'College year 1', 'College year 2', 'College year 3', 'College year 4', 'College year 5 or more', 'Graduate student'];

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function top() { var y = root.getBoundingClientRect().top + window.pageYOffset - 24; window.scrollTo({ top: y, behavior: 'smooth' }); }
  function steps() { return 2 + Q.sections.length; }

  function fallback() {
    root.innerHTML = '<p class="eyebrow">Opening soon</p><h2 class="disp" style="font-size:40px">The assessment is almost ready.</h2>' +
      '<p style="margin:0;font-size:17px;line-height:1.6;color:#3D5A50">Join the newsletter and you will be the first to know when it opens.</p>' +
      '<a class="btn" href="newsletter.html" style="align-self:flex-start">Notify me when it opens</a>';
  }

  function start() {
    root.innerHTML = '<p class="eyebrow">About 5 minutes · 25 questions</p><h2 class="disp" style="font-size:40px">Check your NIL readiness.</h2>' +
      '<p style="margin:0;font-size:17px;line-height:1.6;color:#3D5A50">Answer honestly; there are no wrong answers. You will see your tier free at the end.</p>';
    var b = el('button', { type: 'button', class: 'btn', style: 'align-self:flex-start' }, 'Start the assessment');
    b.onclick = function () { render(); top(); };
    root.appendChild(b);
  }

  function header() {
    root.innerHTML = '';
    root.appendChild(el('p', { class: 'eyebrow' }, 'Step ' + (state.step + 1) + ' of ' + steps()));
    root.appendChild(el('div', { class: 'ck-bar', 'aria-hidden': 'true' }, '<span style="width:' + Math.round((state.step + 1) / steps() * 100) + '%"></span>'));
  }

  function render() {
    header();
    var form = el('form', { class: 'ck-form', novalidate: '' });
    if (state.step === 0) {
      root.appendChild(el('h3', { class: 'disp', style: 'font-size:32px' }, 'About You'));
      var ages = '<option value="">Select age</option>';
      for (var a = 13; a <= 30; a++) ages += '<option' + (state.info.age == a ? ' selected' : '') + '>' + a + '</option>';
      var yrs = '<option value="">Select grade or year</option>' + YEARS.map(function (y) { return '<option' + (state.info.year === y ? ' selected' : '') + '>' + y + '</option>'; }).join('');
      form.innerHTML =
        '<div class="ck-field"><label for="n-age">Age</label><select id="n-age" class="field" required>' + ages + '</select></div>' +
        '<div class="ck-field"><label for="n-year">Grade or year in school</label><select id="n-year" class="field" required>' + yrs + '</select></div>' +
        '<div class="ck-field"><label for="n-sport">Main sport</label><input id="n-sport" class="field" maxlength="60" required placeholder="Basketball, football, track..." value="' + esc(state.info.sport || '') + '"></div>';
    } else if (state.step === 1) {
      root.appendChild(el('h3', { class: 'disp', style: 'font-size:32px' }, 'Your NIL Background'));
      var defs = '<div class="nil-defs"><strong>Before you start, a few definitions:</strong><ul>' +
        Q.definitions.map(function (d) { return '<li><strong>' + esc(d[0]) + '</strong> ' + esc(d[1]) + '</li>'; }).join('') + '</ul></div>';
      form.appendChild(el('div', null, defs));
      Q.background.forEach(function (q, qi) {
        var fs = el('fieldset', { class: 'ck-q' });
        fs.appendChild(el('legend', null, '<span>' + (qi + 1) + '.</span> ' + esc(q.text)));
        q.options.forEach(function (opt, i) {
          var id = 'n-' + q.id + '-' + i;
          fs.appendChild(el('label', { for: id, class: 'ck-opt' }, '<input type="radio" id="' + id + '" name="' + q.id + '" value="' + i + '"' + (state.answers[q.id] === i ? ' checked' : '') + '> <span>' + esc(opt) + '</span>'));
        });
        form.appendChild(fs);
      });
    } else {
      var s = Q.sections[state.step - 2];
      root.appendChild(el('h3', { class: 'disp', style: 'font-size:32px' }, esc(s.title.replace(/\b\w/g, function (c) { return c.toUpperCase(); }).replace(/\bAnd\b/g, 'and'))));
      root.appendChild(el('p', { class: 'ck-intro' }, esc(s.intro) + ' How much do you agree with each statement?'));
      s.items.forEach(function (it, qi) {
        var fs = el('fieldset', { class: 'ck-q nil-likert' });
        fs.appendChild(el('legend', null, '<span>' + (qi + 1) + '.</span> ' + esc(it[1])));
        var row = el('div', { class: 'nil-scale' });
        Q.scale.forEach(function (lab, i) {
          var v = i + 1, id = 'n-' + it[0] + '-' + v;
          row.appendChild(el('label', { for: id, class: 'ck-opt' }, '<input type="radio" id="' + id + '" name="' + it[0] + '" value="' + v + '"' + (state.answers[it[0]] === v ? ' checked' : '') + '> <span>' + esc(lab) + '</span>'));
        });
        fs.appendChild(row);
        form.appendChild(fs);
      });
    }
    var nav = el('div', { class: 'ck-nav' });
    if (state.step > 0) { var back = el('button', { type: 'button', class: 'btn-line' }, 'Back'); back.onclick = function () { save(form, false); state.step--; render(); top(); }; nav.appendChild(back); }
    var last = state.step === steps() - 1;
    nav.appendChild(el('button', { type: 'submit', class: 'btn' }, last ? 'See my tier' : 'Continue'));
    form.appendChild(nav);
    form.appendChild(el('p', { class: 'ck-err', role: 'alert' }));
    form.appendChild(el('p', { class: 'nil-notice' }, esc(Q.notice)));
    form.onsubmit = function (e) {
      e.preventDefault();
      var miss = save(form, true);
      if (miss) { form.querySelector('.ck-err').textContent = miss; return; }
      if (!last) { state.step++; render(); top(); } else submit(form);
    };
    root.appendChild(form);
  }

  function save(form, check) {
    if (state.step === 0) {
      var age = form.querySelector('#n-age').value, year = form.querySelector('#n-year').value, sport = form.querySelector('#n-sport').value.trim();
      state.info = { age: age ? Number(age) : '', year: year, sport: sport };
      return check && (!age || !year || !sport) ? 'Please choose your age and year, and enter your main sport.' : '';
    }
    var ids = state.step === 1 ? Q.background.map(function (q) { return q.id; }) : Q.sections[state.step - 2].items.map(function (it) { return it[0]; });
    var miss = 0;
    ids.forEach(function (id) {
      var c = form.querySelector('input[name="' + id + '"]:checked');
      if (c) state.answers[id] = Number(c.value); else miss++;
    });
    return check && miss ? 'Please answer every question on this page (' + miss + ' left).' : '';
  }

  function submit(form) {
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = 'Scoring...';
    var checkupId = null; try { checkupId = sessionStorage.getItem('sixpCheckupId'); } catch (e) {}
    var credit = null; try { credit = localStorage.getItem('nilBundleCredit'); } catch (e) {}
    var body = { age: state.info.age, year: state.info.year, sport: state.info.sport, answers: state.answers, checkupId: checkupId, credit: credit };
    fetch(API + '/nil', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (!x.ok) throw new Error(x.d && x.d.error || 'error');
        try { localStorage.setItem('nilReadinessId', x.d.id); localStorage.setItem('nilReadiness', JSON.stringify({ tierName: x.d.tierName, age: state.info.age, year: state.info.year, sport: state.info.sport })); if (x.d.paid) localStorage.removeItem('nilBundleCredit'); } catch (e) {}
        preview(x.d); top();
      })
      .catch(function (err) {
        btn.disabled = false; btn.textContent = 'See my tier';
        form.querySelector('.ck-err').textContent = (err && err.message && err.message !== 'error' && err.message.indexOf('fetch') < 0) ? err.message : 'We could not reach the scoring service. Please try again in a moment.';
      });
  }

  function preview(d) {
    root.innerHTML = '';
    root.appendChild(el('p', { class: 'eyebrow' }, 'Your free preview'));
    root.appendChild(el('div', { class: 'ck-card ck-align' }, '<span class="ck-k">Your NIL readiness</span><span class="disp ck-v">' + esc(d.tierName) + '</span><span>' + esc(d.tierText) + '</span>'));
    if (d.exposed) root.appendChild(el('div', { class: 'ck-flag' }, '<strong>Active but exposed.</strong> ' + esc(d.exposed)));
    var offer;
    if (d.paid) {
      offer = '<span class="ck-k">Full report · Included</span><h4>Your Full Report Is Ready</h4><p>Your Family Bundle includes this report. See your score in all six categories, your watch areas and next steps.</p><a class="btn-gold" href="/nil-report.html?id=' + encodeURIComponent(d.id) + '">Open my full report</a>';
    } else if (d.live) {
      offer = '<span class="ck-k">Full report · $9.99</span><h4>See Exactly Where You Stand</h4><p>Your overall score, all six category scores, your NIL mindset from the NIL Activity Scale, your strength, your two watch areas and three next steps for each, on a printable page. Playbook Plus members get it included.</p><button type="button" class="btn-gold" id="nil-unlock">Unlock the full report · $9.99</button><p style="margin:10px 0 0;font-size:14px">Want your dollar value too? <a href="/market-value.html">Get both reports with NIL Market Value for $21.99</a> (save $2.99).</p>';
    } else {
      offer = '<span class="ck-k">Full report · $9.99</span><h4>See Exactly Where You Stand</h4><p>Your overall score, all six category scores, your NIL mindset from the NIL Activity Scale, your strength, your two watch areas and three next steps for each, on a printable page.</p><p><strong>Checkout opens soon.</strong> Your answers are saved on this device, so you can unlock this report without starting over. Playbook Plus members get it included.</p><a class="btn-gold" href="#waitlist">Tell me when reports open</a>';
    }
    root.appendChild(el('div', { class: 'ck-nil' }, offer));
    var ub = document.getElementById('nil-unlock');
    if (ub) ub.onclick = function () {
      ub.disabled = true; ub.textContent = 'Opening checkout...';
      fetch(API + '/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: 'nil_report', id: d.id }) })
        .then(function (r) { return r.json(); })
        .then(function (c) { if (c.url) location.href = c.url; else throw new Error(c.error); })
        .catch(function (e) { ub.disabled = false; ub.textContent = 'Unlock the full report · $9.99'; alert((e && e.message) || 'Checkout is unavailable. Please try again.'); });
    };
    var again = el('button', { type: 'button', class: 'btn-line', style: 'align-self:flex-start' }, 'Start over');
    again.onclick = function () { state = { step: 0, info: {}, answers: {} }; render(); top(); };
    root.appendChild(again);
    root.appendChild(el('p', { class: 'nil-notice' }, 'For education only. This is not legal, financial or tax advice.'));
  }

  function prefill() {
    var id = null; try { id = sessionStorage.getItem('sixpCheckupId'); } catch (e) {}
    if (!id) return Promise.resolve();
    return fetch(API + '/nil/prefill', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ checkupId: id }) })
      .then(function (r) { return r.json(); })
      .then(function (p) {
        if (p && p.age >= 13) state.info.age = p.age;
        if (p && p.grade && YEARS.indexOf(p.grade) > -1) state.info.year = p.grade;
        if (p && p.sport) state.info.sport = p.sport;
      }).catch(function () {});
  }

  fetch(API + '/nil/questions')
    .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
    .then(function (q) { Q = q; return prefill(); })
    .then(start)
    .catch(fallback);
})();
