document.documentElement.classList.add('js');
if (window.top !== window.self) { try { window.top.location.replace(window.self.location.href); } catch (e) { document.documentElement.hidden = true; } }
  // ---------- SETTINGS ----------
  // 1. Installer links (a GitHub Release or any file host; only shown after the trial form is sent):
  const DOWNLOADS = {
    win:        'https://drive.google.com/drive/folders/1zhmQKpcOEM5lN7VKjrwjEkBQWy5eKNvd?usp=sharing',
    'mac-arm':  'https://drive.google.com/drive/folders/1GKe8CMSyT6cKGhOMVzvGs-DOIxsoe08W?usp=sharing',
    'mac-intel':'https://drive.google.com/drive/folders/18GpSUM92HI2A3fmfu-9fxm61f3QjozJM?usp=sharing',
  };
  // 2. Where registrations go. REGISTER_ENDPOINT is your own Google Apps Script web app (see
  //    registrations/Code.gs): it writes each registration to your Google Sheet, emails you, and emails
  //    the person their download link. Until it is set, the old formsubmit.co address is used.
  const REGISTER_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzs0sLqEcocx44v5jZsIcoq9xkVvyCA71_uDsB1DEmPwJ75LptGpQRv423AkLvflIy3mg/exec';
  const REGISTER_SECRET = '';   // same word as SECRET in Code.gs, or '' for none
  const FORM_ENDPOINT = 'https://formsubmit.co/ajax/info@pulpitlive.app';
  // 3. The PayPal payment link for "Pulpit Live - Lifetime License" (launch price ₱2,499, about US$40):
  const PAYPAL_LINK = 'https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=naraivanbrent%40gmail.com&item_name=Pulpit+Live+-+Lifetime+License+(one+church,+2+computers)&item_number=PULPITLIVE-LIFETIME&amount=2499.00&currency_code=PHP&no_shipping=1&no_note=0&cn=Church+name+(as+it+should+appear+on+the+license)+and+the+email+for+the+key&return=https%3A%2F%2Fpulpitlive.app%2F%23paid&cbt=Return+to+Pulpit+Live';

  document.getElementById('paypalBtn').href = PAYPAL_LINK;
  document.getElementById('lnkWin').href = DOWNLOADS.win;
  document.getElementById('lnkArm').href = DOWNLOADS['mac-arm'];
  document.getElementById('lnkIntel').href = DOWNLOADS['mac-intel'];

  // reveal on scroll
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    document.querySelectorAll('.rv').forEach((el) => io.observe(el));
  } else { document.documentElement.classList.remove('js'); }

  // the scrolling first page: the step nearest the reading line sets the picture
  (() => {
    const stage = document.getElementById('stage'), bubble = document.getElementById('bubble'), key = document.getElementById('keycap');
    const beats = [...document.querySelectorAll('.beat')], go = document.querySelectorAll('.places a');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const phone = window.matchMedia('(max-width: 860px)');
    let now = beats[0], timers = [];
    const later = (f, ms) => timers.push(setTimeout(f, still ? 0 : ms));
    function words(list, n, from) {
      bubble.replaceChildren(...list.slice(0, n).flatMap((w, i) => {
        const node = i >= from ? Object.assign(document.createElement('mark'), { textContent: w }) : document.createTextNode(w);
        return i ? [document.createTextNode(' '), node] : [node];
      }));
    }
    function enter(b) {
      timers.forEach(clearTimeout); timers = [];
      const d = b.dataset;
      stage.dataset.place = d.place; stage.dataset.view = d.base;
      stage.toggleAttribute('data-live', 'live' in d);
      ['wired', 'stand'].forEach((c) => stage.classList.toggle(c, b.classList.contains(c)));
      go.forEach((a) => { if (a.dataset.go === d.place) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      key.textContent = d.key || ''; key.classList.toggle('on', !!d.key);
      bubble.replaceChildren();
      let t = 350;
      if (d.say) {
        const list = d.say.split(' ');
        list.forEach((w, i) => { later(() => words(list, i + 1, +d.from), t); t += 170; });
        t += 250;
      } else if (d.key) t = 900;
      later(() => { stage.dataset.view = d.view; }, t);
    }
    let queued = false;
    function look() {
      queued = false;
      const h = window.innerHeight, top = phone.matches ? stage.getBoundingClientRect().bottom : 0;
      const line = phone.matches ? top + (h - top) * 0.4 : h * 0.55;
      let hit = beats[0];
      for (const b of beats) if (b.getBoundingClientRect().top <= line) hit = b;
      if (hit !== now) { now = hit; enter(hit); }
    }
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(look); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); look();
    const open = () => setTimeout(() => stage.classList.add('go'), 200);
    if (document.readyState === 'complete') open(); else addEventListener('load', open);
    setTimeout(open, 2500); // a slow video must not hold it back
  })();

  // copy buttons
  function copyText(t, btn) {
    const done = () => { const old = btn.textContent; btn.textContent = 'copied'; setTimeout(() => { btn.textContent = old; }, 1200); };
    try { navigator.clipboard.writeText(t).then(done, () => { window.getSelection().selectAllChildren(btn.previousElementSibling || btn.parentElement); }); } catch (e) { window.getSelection().selectAllChildren(btn.parentElement); }
  }
  document.querySelectorAll('.copybtn[data-copy]').forEach((b) => b.addEventListener('click', () => copyText(b.dataset.copy, b)));

  // computer: pre-select from the browser — Windows, or a Mac with Apple Silicon or Intel
  const osSel = document.getElementById('os');
  const ua = navigator.userAgent;
  function macChip() {
    // Chrome and Edge say the processor type directly
    if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
      return navigator.userAgentData.getHighEntropyValues(['architecture']).then((v) => (v.architecture === 'x86' ? 'mac-intel' : v.architecture === 'arm' ? 'mac-arm' : guessFromGraphics())).catch(guessFromGraphics);
    }
    return Promise.resolve(guessFromGraphics());
  }
  function guessFromGraphics() {
    // Safari and Firefox: the graphics chip name gives it away ("Apple M2" vs "Intel Iris")
    try {
      const gl = document.createElement('canvas').getContext('webgl');
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      const name = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : '';
      if (/intel|amd|radeon/i.test(name)) return 'mac-intel';
    } catch (e) { /* fall through */ }
    return 'mac-arm'; // almost every Mac sold since 2020
  }
  if (/Macintosh|Mac OS X/.test(ua)) { osSel.value = 'mac-arm'; macChip().then((v) => { osSel.value = v; }); }
  else if (/Windows/.test(ua)) osSel.value = 'win';

  // trial form → form service (emails info@pulpitlive.app) → download appears
  const form = document.getElementById('trialForm'), msg = document.getElementById('formMsg'), btn = document.getElementById('trialBtn');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { msg.textContent = 'Please fill in every field.'; form.reportValidity(); return; }
    btn.disabled = true; msg.textContent = 'Registering…';
    const bot = !!form._honey.value;
    let ok = false;
    if (bot) {
      ok = true;                                   // a spam trap filled in: pretend, keep nothing
    } else if (REGISTER_ENDPOINT) {
      // your own script: a JSON body as text/plain needs no preflight, and the reply says ok:true
      const payload = { name: form.name.value, church: form.church.value, address: form.address.value, email: form.email.value, phone: form.phone.value, os: osSel.value, secret: REGISTER_SECRET };
      try {
        const r = await fetch(REGISTER_ENDPOINT, { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' });
        const j = r.ok ? await r.json().catch(() => ({ ok: false })) : { ok: false };
        ok = !!j.ok;
      } catch (err) { ok = false; }
    } else if (FORM_ENDPOINT) {
      const data = new FormData(form);
      data.append('_subject', 'Pulpit Live trial registration — ' + form.church.value);
      data.append('platform', osSel.options[osSel.selectedIndex].text);
      data.append('_replyto', data.get('email'));
      data.append('_template', 'table');
      data.append('_captcha', 'false');
      try { const r = await fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } }); ok = r.ok; } catch (err) { ok = false; }
    }
    btn.disabled = false; msg.textContent = '';
    const url = DOWNLOADS[osSel.value];
    document.getElementById('dlBtn').href = url;
    const fb = document.getElementById('fallback');
    if (!ok) {
      const t = 'Pulpit Live trial registration\nName: ' + form.name.value + '\nChurch: ' + form.church.value + '\nAddress: ' + form.address.value + '\nEmail: ' + form.email.value + '\nContact: ' + form.phone.value + '\nComputer: ' + osSel.options[osSel.selectedIndex].text;
      document.getElementById('fallbackText').value = t;
      fb.hidden = false;
      document.getElementById('copyReg').onclick = (ev) => copyText(t, ev.target);
    } else { fb.hidden = true; }
    document.getElementById('dl').hidden = false;
    document.getElementById('dl').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

// How to install: Windows / Mac tabs; follows the computer picked in the trial form
(() => {
  const tabs = document.querySelectorAll('.install .tab');
  if (!tabs.length) return;
  const show = (os) => {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.os === os)));
    document.querySelectorAll('.install [data-panel]').forEach((p) => {
      const on = p.dataset.panel === os;
      p.hidden = !on;
      const f = p.querySelector('iframe[data-src]');
      if (on && f && !f.src) f.src = f.dataset.src;   // load the Drive player only when its tab is shown
    });
  };
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.os)));
  const sel = document.getElementById('os');
  const pick = () => show(sel && sel.value.startsWith('mac') ? 'mac' : 'win');
  if (sel) sel.addEventListener('change', pick);
  pick();
  setTimeout(pick, 800); // after the Mac chip check settles
})();
