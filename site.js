// Waitlist: saves the email to Rehang's database (insert-only; nobody can read the list from the web).
const SUPABASE_URL = 'https://rbhdcdkugeieqryufkou.supabase.co';
const PUBLIC_KEY = 'sb_publishable_IwdtAcVuVlDH8O5xRzvJMA_hjOs-q18';
const params = new URLSearchParams(location.search);
const source = (() => { // where this visit started, remembered while they click around the site
  const from = document.referrer.replace(/^https?:\/\/([^/]+).*/, '$1');
  let s = params.get('ref') || params.get('utm_source') || (from === location.host ? '' : from);
  try { s = s || sessionStorage.getItem('from') || 'direct'; sessionStorage.setItem('from', s); } catch { s = s || 'direct'; }
  return s.slice(0, 60);
})();
// After joining: links to the test versions, only while they're switched on in Supabase (table test_links).
const safe = (u, hosts) => { try { const x = new URL(u); return x.protocol === 'https:' && hosts.includes(x.hostname) ? x.href : ''; } catch { return ''; } };
async function offerTest(box) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/test_links?select=phone,url,group_url`, { headers: { apikey: PUBLIC_KEY } });
    const rows = r.ok ? await r.json() : [];
    const ios = rows.find((x) => x.phone === 'iphone'), droid = rows.find((x) => x.phone === 'android');
    const buttons = [];
    if (ios) buttons.push(['Try it on iPhone', safe(ios.url, ['testflight.apple.com'])]);
    if (droid) { if (droid.group_url) buttons.push(['Android 1: join the testers', safe(droid.group_url, ['groups.google.com'])]); buttons.push([droid.group_url ? 'Android 2: get the app' : 'Try it on Android', safe(droid.url, ['play.google.com'])]); }
    const good = buttons.filter((b) => b[1]);
    if (!good.length) return;
    box.innerHTML = '<h3>Want to try it early?</h3><p>It’s a test version, so expect a few rough spots. For adults 18 and over.' + (droid ? '' : ' Android is coming soon.') + '</p><div class="go2"></div>';
    for (const [label, href] of good) { const a = document.createElement('a'); a.textContent = label; a.href = href; a.target = '_blank'; a.rel = 'noopener'; box.lastChild.append(a); }
    box.hidden = false;
  } catch { /* they're still on the list */ }
}
document.querySelectorAll('form.wl').forEach((form) => {
  const msg = form.nextElementSibling;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = form.email.value.trim().toLowerCase();
    if (form.website.value) return; // bot
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { msg.textContent = 'Please enter a valid email.'; return; }
    const btn = form.querySelector('button'); btn.disabled = true; msg.textContent = 'Saving…';
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/waitlist`, {
        method: 'POST',
        headers: { apikey: PUBLIC_KEY, Authorization: `Bearer ${PUBLIC_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ email, source }),
      });
      if (r.ok || r.status === 409) { msg.textContent = "You're on the list! We'll email you when Rehang is ready."; form.reset(); offerTest(msg.nextElementSibling); }
      else { msg.textContent = 'Something went wrong. Please try again in a minute.'; }
    } catch { msg.textContent = 'Something went wrong. Please check your connection.'; }
    btn.disabled = false;
  });
});
if (document.querySelector('.lit')) {
// Closet: tap a piece and its spot lights up.
const lit = document.querySelector('.lit'), answer = document.querySelector('.answer'), tags = [...document.querySelectorAll('.tag')];
const show = (b) => {
  document.querySelectorAll('.pieces button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  const [l, t, w, h] = b.dataset.box.split(',');
  Object.assign(lit.style, { left: l + '%', top: t + '%', width: w + '%', height: h + '%' });
  tags.forEach((x) => x.classList.toggle('on', x.textContent === b.dataset.spot));
  answer.textContent = `${b.innerText.trim()}: spot ${b.dataset.spot}, ${b.dataset.where.toLowerCase()}`;
};
document.querySelectorAll('.pieces button').forEach((b) => b.addEventListener('click', () => show(b)));
show(document.querySelector('.pieces button'));
}
if (document.querySelector('.booth')) {
// Try it on: a tab for each kind of day, three outfits under each. Tap one to see it in the mirror.
const press = (all, on) => all.forEach((x) => x.setAttribute('aria-pressed', x === on));
const tabs = [...document.querySelectorAll('.tabs button')], racks = [...document.querySelectorAll('.opts')];
const figs = [...document.querySelectorAll('.mirror figure')], outfits = [...document.querySelectorAll('.opts > button')];
const wear = (b) => { press([...b.parentNode.children].filter((x) => x.tagName === 'BUTTON'), b); figs.forEach((f, k) => { f.hidden = k !== outfits.indexOf(b); }); };
const mirror = document.querySelector('.mirror');
// Keep all of her on screen after a tap, below the sticky top bar.
const show = () => { const r = mirror.getBoundingClientRect(), bar = document.querySelector('.bar').offsetHeight;
  if (r.top < bar - 1 || r.bottom > innerHeight + 1) scrollBy({ top: r.top - bar - Math.max(0, (innerHeight - bar - r.height) / 2), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
const fetchTab = (n) => figs.slice(n * 3, n * 3 + 3).forEach((f) => { f.querySelector('img').loading = 'eager'; });
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { fetchTab(0); o.disconnect(); } }, { rootMargin: '400px' }).observe(mirror);
outfits.forEach((b) => b.addEventListener('click', () => { wear(b); show(); }));
tabs.forEach((t, n) => t.addEventListener('click', () => {
  fetchTab(n); press(tabs, t); racks.forEach((r, k) => { r.hidden = k !== n; });
  wear(racks[n].querySelector(':scope > button[aria-pressed=true]')); show();
}));
const ticks = [...document.querySelectorAll('.bag input')];
ticks.forEach((t) => t.addEventListener('change', () => { document.querySelector('.left').textContent = ticks.filter((x) => !x.checked).length; }));
}
// The moving clip plays by itself when you scroll to it, and pauses when you leave.
(()=>{const v=document.getElementById('movevid');if(!v||!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
let stopped=false,mine=false;v.addEventListener('pause',()=>{if(!mine&&!v.ended)stopped=true});
new IntersectionObserver(([e])=>{if(e.isIntersecting&&!stopped&&!v.ended)v.play().catch(()=>{});else if(!e.isIntersecting&&!v.paused){mine=true;v.pause();setTimeout(()=>{mine=false},50)}},{threshold:.5}).observe(v)})();

// Phone menu closes when you tap away.
document.addEventListener('click', (e) => { const m = document.querySelector('.menu[open]'); if (m && !m.contains(e.target)) m.removeAttribute('open'); });
