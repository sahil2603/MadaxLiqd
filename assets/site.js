/* ======================= EDIT ME ======================= */
const CONFIG = {
  code: 'MADA',
  referral: 'https://liqd.com/?invite=mada',
  pool: 7500,                 // monthly prize pool in USD
  prizes: [2200,1500,1100,800,600,450,350,250,150,100],                 // prize per place, 1st first, e.g. [3000,1500,1000,600,400,300,250,200,150,100]
  places: 10,                 // places shown on the board
  endsAt: null,               // null = end of current month (UTC), or '2027-01-01T00:00:00Z'
  players: [],                // [{ username:'abc', wagered:12345 }, ...]
  apiUrl: 'https://liqd-mada-leaderboard.sahil-sah2603.workers.dev/', // Cloudflare Worker (keeps the LIQD key secret)
  refreshMs: 60000,
  demo: false,                // true = fake preview players (never use live)
  intro: true                 // splash intro on first visit (add ?intro to the URL to replay it)
};
/* ======================================================= */
document.addEventListener('DOMContentLoaded', () => {
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const usd = n => '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const mask = u => u.length <= 3 ? u[0] + '**' : u.slice(0, 2) + '*'.repeat(Math.min(4, u.length - 3)) + u.slice(-1);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine) and (min-width: 900px)').matches;
const params = new URLSearchParams(location.search);

/* ---------- basics ---------- */
$$('[data-ref]').forEach(a => { a.href = CONFIG.referral; a.rel = 'noopener'; });
$$('[data-pool-text]').forEach(el => el.textContent = usd(CONFIG.pool));
$$('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(CONFIG.code); } catch (e) {}
  const t = b.textContent; b.textContent = 'Copied ✓'; setTimeout(() => b.textContent = t, 1600);
}));
const hdr = $('#hdr');
const prog = $('#progress'), top = $('#totop');
const onScroll = () => {
  hdr.classList.toggle('scrolled', scrollY > 10);
  const max = document.documentElement.scrollHeight - innerHeight, k = max > 0 ? Math.min(1, scrollY / max) : 0;
  prog.style.width = (k * 100).toFixed(2) + '%';
  top.style.setProperty('--p', k.toFixed(3));
  top.classList.toggle('show', scrollY > 600);
};
top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
addEventListener('resize', onScroll);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ---------- intro ---------- */
let seen = false;
try { seen = localStorage.getItem('liqdIntro') === '1'; } catch (e) {}
const wantIntro = !reduce && !params.has('nointro') && CONFIG.intro && (!seen || params.has('intro'));
if (!wantIntro || !$('#intro')) document.documentElement.classList.remove('intro-on');
let startHero = () => {};
if (wantIntro && $('#intro')) {
  const intro = $('#intro');
  intro.querySelectorAll('[data-src]').forEach(i => i.src = i.dataset.src);
  document.body.classList.add('lock');
  const timers = [];
  let finished = false;
  const done = () => {
    if (finished) return; finished = true;
    timers.forEach(clearTimeout);
    intro.classList.add('out'); document.body.classList.remove('lock');
    try { localStorage.setItem('liqdIntro', '1'); } catch (e) {}
    setTimeout(() => { intro.remove(); document.documentElement.classList.remove('intro-on'); }, 1100); startHero();
  };
  const play = () => {
    intro.hidden = false;
    timers.push(setTimeout(() => intro.classList.add('s1'), 720));   // impact: squash, ripples, droplets
    timers.push(setTimeout(() => intro.classList.add('s2'), 980));   // brand rises from the ripple
    timers.push(setTimeout(() => intro.classList.add('s3'), 1750));  // glow pulse on the wordmark
    timers.push(setTimeout(done, 2900));                              // curtain lifts
  };
  // wait (briefly) for the drop + wordmark so nothing pops in late on slow phones
  const imgs = [...intro.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => {}) : Promise.resolve());
  Promise.race([Promise.all(imgs), new Promise(r => setTimeout(r, 1400))]).then(() => { if (!finished) play(); });
  $('.i-skip').addEventListener('click', done);
  addEventListener('keydown', function k(e) { if (e.key === 'Escape') { done(); removeEventListener('keydown', k); } });
} else { setTimeout(() => startHero(), 0); }

/* ---------- hero ticker + liquid fill ---------- */
const tickEl = $('#ticker'), liq = $('#liquid');
startHero = () => {
  if (!tickEl) return;
  const end = CONFIG.pool, t0 = performance.now(), dur = 1900;
  if (reduce) { tickEl.textContent = end.toLocaleString('en-US'); liq.style.setProperty('--fill', .46); return; }
  (function step(t) {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    tickEl.textContent = Math.round(end * e).toLocaleString('en-US');
    liq.style.setProperty('--fill', (e * .46).toFixed(3));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
};

/* ---------- marquee ---------- */
(function () {
  const words = ['CODE ' + CONFIG.code, usd(CONFIG.pool) + ' MONTHLY', 'LIQD ORIGINALS', 'CASINO + SPORTS', '12 CRYPTOS', 'EVERY BET COUNTS'];
  const html = words.map(w => `<span>${esc(w)}<em>◆</em></span>`).join('');
  if ($('#track')) $('#track').innerHTML = html + html + html + html;
})();

/* ---------- goo drips ---------- */
$$('.drips').forEach(d => {
  const n = innerWidth < 760 ? 5 : 8;
  for (let i = 0; i < n; i++) {
    const x = (4 + Math.random() * 92) + '%', dur = (2.8 + Math.random() * 2.4) + 's', lag = (-Math.random() * 5) + 's';
    ['i', 'b'].forEach(tag => { const s = document.createElement(tag); s.style.setProperty('--x', x); s.style.setProperty('--d', dur); s.style.setProperty('--l', lag); d.appendChild(s); });
  }
});

/* ---------- WebGL liquid hero (desktop) ---------- */
const band = $('#heroBand'), cv = $('#fluid');
let clickAt = [-9999, -9999, -99], glTime = 0;
if (fine && !reduce && cv) (function () {
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;uniform vec2 r;uniform float t;uniform vec2 m;uniform vec3 c;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return v;}
  void main(){
    vec2 uv=gl_FragCoord.xy/r;vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
    vec2 mp=(m-.5*r)/r.y;float d=length(p-mp);
    p+=(p-mp)*.12*exp(-d*3.5);
    vec2 cp=(c.xy-.5*r)/r.y;float ct=t-c.z;float cd=length(p-cp);
    float rip=sin(cd*36.-ct*10.)*exp(-cd*3.5)*exp(-ct*1.4)*step(0.,ct);
    p+=normalize(p-cp+1e-4)*rip*.025;
    float T=t*.07;
    vec2 q=vec2(fbm(p*1.5+T),fbm(p*1.5+vec2(5.2,1.3)-T));
    vec2 w=vec2(fbm(p*1.5+3.*q+vec2(1.7,9.2)+T*1.4),fbm(p*1.5+3.*q+vec2(8.3,2.8)-T));
    float f=fbm(p*1.5+3.*w);
    vec3 col=mix(vec3(0.),vec3(.012,.04,.2),smoothstep(.3,.75,f));
    col=mix(col,vec3(.075,.31,.97),smoothstep(.66,.92,f)*.42);
    col+=vec3(.56,.69,1.)*(1.-smoothstep(0.,.014,abs(f-.68)))*.16;
    col+=vec3(.3,.45,1.)*exp(-d*4.)*.22;
    col+=vec3(.6,.75,1.)*abs(rip)*.55;
    col*=mix(.2,.85,smoothstep(.15,.8,uv.x));
    col*=smoothstep(0.,.25,uv.y);
    gl_FragColor=vec4(col,1.);
  }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return;
  const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = k => gl.getUniformLocation(pr, k), uR = U('r'), uT = U('t'), uM = U('m'), uC = U('c');
  let scale = .5, W = 1, H = 1, mx = 0, my = 0, tx = 0, ty = 0, vis = true, t0 = performance.now();
  const size = () => { const b = cv.getBoundingClientRect(); W = Math.max(1, Math.round(b.width * scale)); H = Math.max(1, Math.round(b.height * scale)); cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); tx = mx = W * .7; ty = my = H * .5; };
  size(); addEventListener('resize', size);
  band.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); tx = (e.clientX - b.left) * scale; ty = (b.height - (e.clientY - b.top)) * scale; });
  window.__ripple = (x, y) => { const b = cv.getBoundingClientRect(); clickAt = [(x - b.left) * scale, (b.height - (y - b.top)) * scale, glTime]; };
  band.addEventListener('pointerdown', e => window.__ripple(e.clientX, e.clientY));
  new IntersectionObserver(es => { if (!document.documentElement.classList.contains('has-gl')) return; vis = es[0].isIntersecting; if (vis) loop(); }).observe(band);
  document.documentElement.classList.add('has-gl'); requestAnimationFrame(() => cv.classList.add('on'));
  let raf = 0, last = 0; const probe = [];
  function loop(now) {
    cancelAnimationFrame(raf);
    if (!vis) return;
    if (now && probe.length < 75) { if (probe.prev) probe.push(now - probe.prev); probe.prev = now;
      if (probe.length === 75) { const m = probe.slice().sort((a, b) => a - b)[37];
        if (m > 26) { // weak GPU: fall back to the light CSS glow
          document.documentElement.classList.remove('has-gl'); cv.classList.remove('on'); vis = false; return; } } }
    if (now && now - last < 32) { raf = requestAnimationFrame(loop); return; }
    last = now || performance.now();
    glTime = (performance.now() - t0) / 1000;
    mx += (tx - mx) * .08; my += (ty - my) * .08;
    gl.uniform2f(uR, W, H); gl.uniform1f(uT, glTime); gl.uniform2f(uM, mx, my); gl.uniform3f(uC, clickAt[0], clickAt[1], clickAt[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = requestAnimationFrame(loop);
  }
  loop();
})();

/* ---------- drop: fades + sinks as the hero scrolls away ---------- */
const dScroll = $('#dScroll');
if (!reduce && dScroll) {
  let ticking = false;
  const heroScroll = () => {
    ticking = false;
    const k = Math.min(1, Math.max(0, scrollY / Math.max(1, band.offsetHeight)));
    dScroll.style.transform = `translateY(${(k * 70).toFixed(2)}%) scale(${(1 - k * .55).toFixed(3)})`;
    dScroll.style.opacity = (1 - k).toFixed(3);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(heroScroll); } }, { passive: true });
  heroScroll();
}

/* ---------- drop: 3D tilt + jelly ---------- */
const tilt = $('#dTilt'), jelly = $('#dJelly');
if (tilt) {
if (fine && !reduce) band.addEventListener('pointermove', e => {
  const b = $('#stage').getBoundingClientRect();
  const cl = v => Math.max(-.5, Math.min(.5, v));
  const x = cl((e.clientX - (b.left + b.width / 2)) / b.width), y = cl((e.clientY - (b.top + b.height / 2)) / b.height);
  tilt.style.setProperty('--ry', (x * 26).toFixed(2) + 'deg'); tilt.style.setProperty('--rx', (-y * 22).toFixed(2) + 'deg');
});
band.addEventListener('pointerleave', () => { tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg'); });
const poke = e => {
  jelly.classList.remove('wob'); void jelly.offsetWidth; jelly.classList.add('wob');
  if (window.__ripple && e && e.clientX) window.__ripple(e.clientX, e.clientY);
};
jelly.addEventListener('click', poke);
jelly.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(); } });
}

/* ---------- buttons: magnetic + ripple ---------- */
$$('.btn').forEach(b => b.addEventListener('pointerdown', e => {
  const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, d = document.createElement('span');
  d.className = 'rp'; d.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
  b.appendChild(d); setTimeout(() => d.remove(), 700);
}));
if (fine && !reduce) $$('.mag').forEach(b => {
  b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
  b.addEventListener('pointerleave', () => b.style.transform = '');
});

/* ---------- cursor blob ---------- */
if (fine && !reduce) (function () {
  const bl = $('.blob'); let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; bl.classList.add('on'); }, { passive: true });
  document.addEventListener('pointerleave', () => bl.classList.remove('on'));
  document.addEventListener('pointerover', e => bl.classList.toggle('big', !!e.target.closest('a,button,[role=button]')));
  (function f() {
    const dx = x - cx, dy = y - cy; cx += dx * .2; cy += dy * .2;
    const v = Math.min(Math.hypot(dx, dy) / 60, .6), a = Math.atan2(dy, dx) * 180 / Math.PI;
    bl.style.transform = `translate(${cx}px,${cy}px) rotate(${a}deg) scale(${1 + v},${1 - v * .45})`;
    requestAnimationFrame(f);
  })();
})();

/* ---------- podium tilt + spotlight ---------- */
function bindSpot(el) {
  if (!el || !fine || reduce) return;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
    if (!el.classList.contains('cta')) { el.style.setProperty('--ry', ((px - .5) * 14).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - py) * 12).toFixed(2) + 'deg'); }
  });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
}
bindSpot($('#cta'));

/* ---------- countdown ---------- */
const raceEnd = () => { if (CONFIG.endsAt) return new Date(CONFIG.endsAt); const n = new Date(); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1)); };
if ($('#t-d')) (function tick() {
  let s = Math.max(0, Math.floor((raceEnd() - Date.now()) / 1000)); const p = v => String(v).padStart(2, '0');
  $('#t-d').textContent = p(Math.floor(s / 86400)); s %= 86400;
  $('#t-h').textContent = p(Math.floor(s / 3600)); s %= 3600;
  $('#t-m').textContent = p(Math.floor(s / 60)); $('#t-s').textContent = p(s % 60);
  setTimeout(tick, 1000);
})();

/* ---------- odometer ---------- */
function odo(el, value) {
  const s = value == null ? '—' : usd(value);
  if (el.dataset.v === s) return; el.dataset.v = s;
  if (value == null || reduce) { el.textContent = s; el.dataset.len = ''; return; }
  const chars = [...s];
  if (el.dataset.len !== String(chars.length)) {
    el.dataset.len = chars.length;
    el.innerHTML = chars.map(ch => /\d/.test(ch) ? `<span class="oc"><span class="os">${'0123456789'.split('').map(d => `<span>${d}</span>`).join('')}</span></span>` : `<span>${ch}</span>`).join('');
  }
  const strips = el.querySelectorAll('.os'); let i = 0;
  requestAnimationFrame(() => chars.forEach(ch => { if (/\d/.test(ch)) { strips[i].style.transform = `translateY(-${ch * 10}%)`; i++; } }));
}

/* ---------- leaderboard ---------- */
const LABEL = ['1ST', '2ND', '3RD'];
const CROWN = '<svg class="pcrown" viewBox="0 0 30 24" aria-hidden="true"><defs><linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#c9962e"/></linearGradient></defs><path fill="url(#gc)" d="M2 20 0 5l8 6 7-10 7 10 8-6-2 15z"/><rect x="2" y="21" width="26" height="3" rx="1" fill="#c9962e"/></svg>';
const prizeFor = i => CONFIG.prizes[i] != null ? usd(CONFIG.prizes[i]) : 'TBA';
const initials = u => u ? u.slice(0, 2).toUpperCase() : '?';
const podium = $('#podium'), rowsEl = $('#rows'), rowMap = new Map(); let lastRank = new Map();
if (podium) {
const WAVE = '<svg class="wave" viewBox="0 0 1200 28" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14 Q150 0 300 14 T600 14 T900 14 T1200 14 V28 H0Z"/></svg>';
const rnd = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
podium.innerHTML = [1, 0, 2].map(i => `
  <div class="pcol p${i + 1}" data-i="${i}">
    <div class="who">
      ${i === 0 ? '<div class="rays" aria-hidden="true"></div>' + CROWN : ''}
      <div class="av">?</div>
      <div class="plabel">${LABEL[i]}</div>
      <div class="pname">Open spot</div>
      <div class="pwag">Wagered <span class="odo">—</span></div>
      <div class="pprize">${prizeFor(i)}</div>
    </div>
    <div class="ped">
      <div class="liq">
        <div class="body"></div>${WAVE}${WAVE.replace('class="wave"', 'class="wave w2"')}
        <div class="sheen"></div>
        ${[0, 1, 2, 3].map(() => `<i class="bub" style="--x:${rnd(10, 85)}%;--d:${rnd(2.5, 4.5)}s;--l:-${rnd(0, 4)}s"></i>`).join('')}
        <span class="num" aria-hidden="true">${i + 1}</span>
      </div>
      <div class="spill" aria-hidden="true"><div class="lip"></div>${[0, 1, 2, 3].map(() => `<i style="--x:${rnd(5, 88)}%;--d:${rnd(2.4, 4)}s;--l:-${rnd(0, 4)}s"></i>`).join('')}</div>
    </div>
  </div>`).join('');

function flash(el) { el.classList.remove('up-flash'); void el.offsetWidth; el.classList.add('up-flash'); clearTimeout(el._f); el._f = setTimeout(() => el.classList.remove('up-flash'), 1500); }

function render(players) {
  const sorted = [...players].sort((a, b) => b.wagered - a.wagered).slice(0, CONFIG.places);
  const newRank = new Map(sorted.map((p, i) => [p.username, i]));
  const top = sorted[0] ? sorted[0].wagered : 1;
  $$('#podium .pcol').forEach(col => {
    const i = +col.dataset.i, p = sorted[i];
    col.querySelector('.av').textContent = p ? initials(p.username) : '?';
    col.querySelector('.pname').textContent = p ? mask(p.username) : 'Open spot';
    odo(col.querySelector('.odo'), p ? p.wagered : null);
    if (p && lastRank.has(p.username) && lastRank.get(p.username) > i) flash(col);
  });
  const first = new Map(); rowMap.forEach((el, k) => first.set(k, el.getBoundingClientRect().top));
  const keep = new Set();
  for (let j = 3; j < CONFIG.places; j++) {
    const p = sorted[j], key = p ? 'u:' + p.username : 'e:' + j;
    let el = rowMap.get(key);
    if (!el) {
      el = document.createElement('div'); el.className = 'trow'; el.setAttribute('role', 'row');
      el.innerHTML = '<span><span class="rk"></span></span><span class="nm"></span><span class="wg"><span class="bar"><i></i></span><span class="odo"></span></span><span class="pz"></span>';
      rowMap.set(key, el);
    }
    el.querySelector('.rk').textContent = '#' + (j + 1);
    el.querySelector('.nm').innerHTML = p ? `<span class="mini">${esc(initials(p.username))}</span>${esc(mask(p.username))}<span class="arrow">▲</span>` : '<span class="mini">?</span>—';
    el.querySelector('.bar i').style.width = p ? Math.max(4, p.wagered / top * 100).toFixed(1) + '%' : '0%';
    odo(el.querySelector('.odo'), p ? p.wagered : null);
    el.querySelector('.pz').textContent = prizeFor(j);
    rowsEl.appendChild(el); keep.add(key);
    if (p && lastRank.has(p.username) && lastRank.get(p.username) > j) flash(el);
  }
  rowMap.forEach((el, k) => { if (!keep.has(k)) { el.remove(); rowMap.delete(k); } });
  if (!reduce) rowMap.forEach((el, k) => {
    if (first.has(k)) {
      const dy = first.get(k) - el.getBoundingClientRect().top;
      if (dy) { el.style.transition = 'none'; el.style.transform = `translateY(${dy}px)`; requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transition = 'transform .8s cubic-bezier(.2,.8,.2,1)'; el.style.transform = ''; })); }
    } else el.animate([{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' });
  });
  lastRank = newRank;
  $('#lb-note').textContent = sorted.length ? 'Usernames are partly hidden for privacy.' : 'The board fills up as players wager with code ' + CONFIG.code + '.';
}

async function loadBoard() {
  if (!CONFIG.apiUrl) return render(CONFIG.players);
  try { const r = await fetch(CONFIG.apiUrl, { cache: 'no-store' }); const d = await r.json(); render(Array.isArray(d) ? d : (d.players || [])); }
  catch (e) { render(CONFIG.players); }
}

if (CONFIG.demo) {
  document.body.classList.add('is-demo');
  const names = ['cobaltwhale', 'liquidking', 'dripgod', 'splashzone', 'tidecaller', 'wavebreaker', 'deepblue', 'icegrinder', 'flowstate', 'puddlepro', 'rainmaker', 'currentx'];
  const demo = names.map((u, i) => ({ username: u, wagered: Math.round(180000 / (i + 1.3) + Math.random() * 4000) }));
  render(demo);
  setInterval(() => {
    const p = demo[Math.floor(Math.random() * demo.length)]; p.wagered += Math.round(1500 + Math.random() * 9000);
    render(demo);
  }, 9000);
} else {
  loadBoard();
  if (CONFIG.apiUrl) setInterval(loadBoard, CONFIG.refreshMs);
}
}

/* ---------- perf: pause off-screen animations ---------- */
const offIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)), { rootMargin: '120px 0px' });
$$('main > section, main > .hero-band, main > .tape, main > .drips, main > div > .feat, main > div > .stack, main > .phero').forEach(el => offIO.observe(el));

/* ---------- reveal ---------- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
$$('.rv:not(.in)').forEach(el => io.observe(el));

/* ---------- GSAP scroll story ---------- */
function story() {
  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  // drop leaves the hero, falling toward the race
  // (drop scroll-out handled by heroScroll below)
  // splash + trophy rise in the promo card
  if ($('#pTrophy')) {
  gsap.fromTo('#pTrophy', { yPercent: 60, opacity: 0, scale: .85 }, { yPercent: 0, opacity: 1, scale: 1, ease: 'power3.out',
    scrollTrigger: { trigger: '#promo', start: 'top 92%', end: 'top 45%', scrub: true } });
  gsap.fromTo('#pTrophy', { rotateY: -16 }, { rotateY: 16, ease: 'none', transformPerspective: 900,
    scrollTrigger: { trigger: '#race', start: 'top bottom', end: 'bottom top', scrub: true } });
  }
  // steps slide in, coins turn as you pass
  if ($('#coins')) gsap.fromTo('#coins', { rotate: -16, scale: .85 }, { rotate: 12, scale: 1.04, ease: 'none',
    scrollTrigger: { trigger: '#coins', start: 'top bottom', end: 'bottom top', scrub: true } });
}
if (window.gsap) story(); else addEventListener('load', story);
});

/* ================= multi-page: nav state + liquid page transition ================= */
const clean = p => p.replace(/\/index(\.html)?$/, '/').replace(/\.html$/, '');
// tidy the address bar: /index.html -> /, /perks.html -> /perks
if (/^https?:$/.test(location.protocol) && clean(location.pathname) !== location.pathname) {
  history.replaceState(null, '', clean(location.pathname) + location.search + location.hash);
}
(function () {
  const page = document.body.dataset.page;
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === page));
  const wipe = document.getElementById('wipe');
  if (!wipe) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // arriving from another page: start covered, then drain away
  const arrive = () => {
    if (!document.documentElement.classList.contains('wipe-in')) return;
    try { sessionStorage.removeItem('liqdWipe'); } catch (e) {}
    requestAnimationFrame(() => requestAnimationFrame(() => {
      wipe.classList.add('drain');
      document.documentElement.classList.remove('wipe-in');
      setTimeout(() => wipe.classList.remove('drain'), 1100);
    }));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrive); else arrive();
  // back/forward cache: never leave the screen covered
  addEventListener('pageshow', e => { if (e.persisted) { wipe.classList.remove('cover', 'drain'); document.documentElement.classList.remove('wipe-in'); } });
  // leaving: liquid rises, then navigate
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || reduce || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    const last = url.pathname.split('/').pop();
    if (url.origin !== location.origin || (last.includes('.') && !last.endsWith('.html'))) return;
    if (clean(url.pathname) === clean(location.pathname)) return; // same page (incl. #anchors)
    e.preventDefault();
    try { sessionStorage.setItem('liqdWipe', '1'); } catch (err) {}
    wipe.classList.remove('drain'); wipe.classList.add('cover');
    setTimeout(() => { location.href = url.href; }, 680);
  });
})();

/* ================= liquid floor: reflection + droplet ripples under the MADA wordmark ================= */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pool(stage) {
    const img = stage.querySelector('.pool-src'), cv = stage.querySelector('.pool-cv');
    if (!img || !cv) return;
    const ctx = cv.getContext('2d'), off = document.createElement('canvas'), octx = off.getContext('2d');
    const rc = document.createElement('canvas'), rctx = rc.getContext('2d');
    const surfFrac = parseFloat(stage.dataset.surface || '');   // optional fixed surface (fraction of stage height)
    let W = 0, H = 0, dpr = 1, ready = false, vis = true, drops = [], rips = [], src = null, outImg = null, nextDrop = 0, last = 0, t0 = performance.now();
        const size = () => {
      const r = stage.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const ir = img.getBoundingClientRect();
      if (img.naturalWidth && ir.width) {           // flipped copy of the wordmark at display size
        off.width = Math.round(ir.width * dpr); off.height = Math.round(ir.height * dpr);
        octx.setTransform(1, 0, 0, -1, 0, off.height); octx.clearRect(0, 0, off.width, off.height);
        octx.drawImage(img, 0, 0, off.width, off.height); src = null; ready = true;
      }
    };
    const geom = () => {
      const s = stage.getBoundingClientRect(), r = img.getBoundingClientRect();
      const left = r.left - s.left, top = r.top - s.top, w = r.width, h = r.height, bottom = top + h;
      const surf = isFinite(surfFrac) ? H * surfFrac : bottom + 4;
      return { left, top, w, h, bottom, surf };
    };
    function frame(now) {
      if (!vis) return;
      requestAnimationFrame(frame);
      if (now - last < 32) return; last = now;
      if (!ready) { size(); if (!ready) return; }
      const t = (now - t0) / 1000, g = geom(), reflH = Math.min(H - g.surf - 2, g.h * 0.75);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      if (reflH <= 4 || g.w < 10) return;
      // droplets fall onto the surface
      if (!reduce && now > nextDrop && stage.dataset.drops !== 'off') {
        drops.push({ x: g.left + g.w * (0.08 + Math.random() * 0.84), y: Math.max(0, g.top - 30), vy: 0 });
        nextDrop = now + 1200 + Math.random() * 1600;
      }
      drops = drops.filter(d => {
        d.vy += 0.9; d.y += d.vy;
        if (d.y >= g.surf) { rips.push({ x: d.x, t: 0 }); return false; }
        const gr = ctx.createRadialGradient(d.x - 1.5, d.y - 2, 0.5, d.x, d.y, 5);
        gr.addColorStop(0, '#e3ecff'); gr.addColorStop(0.5, '#5b86ff'); gr.addColorStop(1, 'rgba(19,80,247,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(d.x, d.y, 3.2, 4.6, 0, 0, 7); ctx.fill();
        return true;
      });
      rips.forEach(r => r.t += 0.032); rips = rips.filter(r => r.t < 2.4);
      // reflection: per-pixel displacement (gentle swell + ripple rings), fade + blue tint baked in
      const sc = Math.min(dpr, 1.5), RW = Math.max(1, Math.round(g.w * sc)), RH = Math.max(1, Math.round(reflH * sc));
      if (!src || src.width !== Math.round(g.w * sc)) {
        const tc = document.createElement('canvas'); tc.width = RW; tc.height = Math.max(1, Math.round(g.h * sc));
        const tx = tc.getContext('2d'); tx.drawImage(off, 0, 0, tc.width, tc.height);
        src = tx.getImageData(0, 0, tc.width, tc.height);
      }
      if (rc.width !== RW || rc.height !== RH) { rc.width = RW; rc.height = RH; outImg = null; }
      if (!outImg) outImg = rctx.createImageData(RW, RH);
      const sd = src.data, od = outImg.data, SW = src.width, SH = src.height, sub = (g.bottom - g.surf) * sc;
      const rr = rips.map(r => ({ x: (r.x - g.left) * sc, R: r.t * 110 * sc, a: (1 - r.t / 2.4) * 6 * sc }));
      for (let y = 0; y < RH; y++) {
        const depth = y / RH, fade = 0.55 * (1 - depth) * (1 - depth * 0.3), amp = (1 + 3 * depth) * sc;
        const ph = y * 0.11 / sc + t * 1.9, ey = y / 0.22;
        for (let x = 0; x < RW; x++) {
          let dx = Math.sin(ph + x * 0.013 / sc) * amp, dy = 0;
          for (let i = 0; i < rr.length; i++) {
            const r = rr[i], ex = x - r.x, d = Math.sqrt(ex * ex + ey * ey) || 1, k = d - r.R;
            if (k > -40 * sc && k < 40 * sc) { const w = Math.cos(k * 0.22 / sc) * Math.exp(-k * k / (500 * sc * sc)) * r.a; dx += ex / d * w; dy += ey / d * w * 0.3; }
          }
          const sx = (x + dx) | 0, sy = (sub + y * 1.2 + dy) | 0, o = (y * RW + x) << 2;
          if (sx < 0 || sx >= SW || sy < 0 || sy >= SH) { od[o + 3] = 0; continue; }
          const p = (sy * SW + sx) << 2;
          od[o] = sd[p] * 0.7 + 6; od[o + 1] = sd[p + 1] * 0.7 + 25; od[o + 2] = sd[p + 2] * 0.7 + 78; od[o + 3] = sd[p + 3] * fade;
        }
      }
      rctx.putImageData(outImg, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.drawImage(rc, g.left, g.surf, g.w, reflH);
      // surface line + ripple rings
      const lg = ctx.createLinearGradient(g.left - 60, 0, g.left + g.w + 60, 0);
      lg.addColorStop(0, 'rgba(143,176,255,0)'); lg.addColorStop(0.5, 'rgba(190,210,255,.8)'); lg.addColorStop(1, 'rgba(143,176,255,0)');
      ctx.fillStyle = lg; ctx.fillRect(g.left - 60, g.surf - 1, g.w + 120, 1.5);
      for (const r of rips) {
        const rad = r.t * 110, a = (1 - r.t / 2.4) * 0.7;
        ctx.strokeStyle = `rgba(160,190,255,${a.toFixed(3)})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(r.x, g.surf + 2, rad, rad * 0.22, 0, 0, 7); ctx.stroke();
      }
      if (reduce) vis = false;   // one still frame only
    }
    const start = () => { vis = true; requestAnimationFrame(frame); };
    if (img.complete && img.naturalWidth) size(); else img.addEventListener('load', size, { once: true });
    addEventListener('resize', () => { ready = false; });
    new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !vis) start(); vis = v; }, { rootMargin: '100px' }).observe(stage);
    start();
  }
  window.__pool = pool;
  document.querySelectorAll('.pool').forEach(pool);
})();
