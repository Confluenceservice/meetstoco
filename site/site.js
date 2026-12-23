/* Stoco site forms.
   Where sign-ups go is set here. Options for each form:
   - { type: 'mailchimp', url: 'https://XXXX.us1.list-manage.com/subscribe/post?u=...&id=...' }
     (the "form action" URL from Mailchimp > Audience > Signup forms > Embedded form)
   - { type: 'sheet', url: 'https://script.google.com/macros/s/.../exec' }
     a Google Sheet, through the Apps Script web app (see SETUP.md)
   - { type: 'post', url: '/api/...' }  any endpoint that accepts JSON
   - no url yet: the form offers a ready-written email instead.                       */
var SHEET_URL = 'https://script.google.com/macros/s/AKfycbzuJbcBu52SAi9atDpoISjZREilSdGReTAJDpFuQE2qN8INMkZMKLK5yLU5fl36R84s3g/exec'; // paste the Apps Script web app URL here (ends in /exec)
var STOCO_FORMS = {
  waitlist: { type: 'sheet', url: SHEET_URL, fallbackEmail: 'hello@meetstoco.com' },
  pilot:    { type: 'sheet', url: SHEET_URL, fallbackEmail: 'care@meetstoco.com' }
};

(function () {
  function data(form) {
    var out = {};
    Array.prototype.forEach.call(form.elements, function (el) { if (el.name) out[el.name] = el.value.trim(); });
    return out;
  }
  function status(form, html) {
    var el = form.parentNode.querySelector('.form-status');
    if (el) el.innerHTML = html;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mailtoFallback(form, cfg, d) {
    var subject = form.dataset.kind === 'pilot' ? 'Pilot enquiry' : 'Please add me to the Stoco waitlist';
    var body = Object.keys(d).filter(function (k) { return ['kind','page','website'].indexOf(k) < 0; }).map(function (k) { return k + ': ' + d[k]; }).join('\n');
    var href = 'mailto:' + cfg.fallbackEmail + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    status(form, 'We couldn’t send that just now. <a href="' + esc(href) + '">Email it to ' + esc(cfg.fallbackEmail) + ' instead</a>, and we’ll reply soon.');
  }
  function thanks(form) {
    status(form, form.dataset.kind === 'pilot'
      ? 'Thank you. We’ll be in touch within two working days.'
      : 'Thank you. You’re on the list, and we’ll be in touch before launch.');
    form.reset();
  }
  function mailchimp(url, d, done, fail) {
    var cb = 'mc' + Date.now();
    var q = url.replace('/post?', '/post-json?') + '&EMAIL=' + encodeURIComponent(d.email || '') +
      (d.name ? '&FNAME=' + encodeURIComponent(d.name) : '') +
      (d.organisation ? '&COMPANY=' + encodeURIComponent(d.organisation) : '') + '&c=' + cb;
    var s = document.createElement('script');
    var timer = setTimeout(function () { cleanup(); fail(); }, 10000);
    function cleanup() { clearTimeout(timer); delete window[cb]; s.remove(); }
    window[cb] = function (res) { cleanup(); (res && res.result === 'success') || /already subscribed/i.test(res && res.msg) ? done() : fail(); };
    s.onerror = function () { cleanup(); fail(); };
    s.src = q; document.head.appendChild(s);
  }
  Array.prototype.forEach.call(document.querySelectorAll('form.js-form'), function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = data(form);
      if (!form.checkValidity() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) {
        status(form, 'Please fill in your name and a valid email address.'.replace(form.dataset.kind === 'pilot' ? '' : 'your name and ', ''));
        var bad = form.querySelector(':invalid') || form.querySelector('[type=email]'); if (bad) bad.focus();
        return;
      }
      var cfg = STOCO_FORMS[form.dataset.kind] || {};
      var btn = form.querySelector('button'); btn.disabled = true;
      status(form, 'Sending…');
      var done = function () { btn.disabled = false; thanks(form); };
      var fail = function () { btn.disabled = false; mailtoFallback(form, cfg, d); };
      if (d.website) return thanks(form); // spam trap: people never see or fill this field
      d.kind = form.dataset.kind; d.page = location.pathname;
      if (cfg.type === 'sheet' && cfg.url) {
        // Apps Script can't send CORS headers, so the reply can't be read: a network error means failure.
        return fetch(cfg.url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })
          .then(done).catch(fail);
      }
      if (cfg.type === 'mailchimp' && cfg.url) return mailchimp(cfg.url, d, done, fail);
      if (cfg.type === 'post' && cfg.url) {
        return fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
          .then(function (r) { r.ok ? done() : fail(); }).catch(fail);
      }
      fail();
    });
  });
})();
