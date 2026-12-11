/* MADA x Dooble — shared social ticker for Streamlabs browser sources */
(function () {
  const Q = new URLSearchParams(location.search);
  const ICON = {
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L1.9 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg>',
    yt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15.1V8.9l5.8 3.1-5.8 3.1Z"/></svg>',
    dc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18.2 18.2 0 0 0-5.6 0L8.6 3a19.5 19.5 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18.1a19.8 19.8 0 0 0 6 3l1.3-2a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2a19.7 19.7 0 0 0 6-3c.5-5.2-.8-9.7-3.4-13.7ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.5 8 10.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z"/></svg>',
    dooble: '<img src="assets/dooble_icon.webp" alt="">'
  };
  const ITEMS = [
    { k: 'x', label: 'FOLLOW ON X', handle: '@BadMadaFKR', c: '#FFFFFF' },
    { k: 'yt', label: 'SUBSCRIBE ON YOUTUBE', handle: '@TheBadMada', c: '#FF3B3B' },
    { k: 'dc', label: 'JOIN THE DISCORD', handle: Q.get('discord') || 'MADA COMMUNITY', c: '#8C96FF' },
    { k: 'dooble', label: 'PLAY ON DOOBLE · CODE', handle: (Q.get('code') || 'MADA').toUpperCase(), c: '#9B7BFF' }
  ];
  const HOLD = (+Q.get('hold') || 5) * 1000;

  window.TICKER_ITEMS = ITEMS; window.TICKER_ICON = ICON;
  window.mountTicker = function (root) {
    root.innerHTML = '<div class="tk-ico"></div><div class="tk-txt"><div class="tk-slot"></div></div><div class="tk-dots">' + ITEMS.map(() => '<b></b>').join('') + '</div><div class="tk-bar"><i></i></div>';
    const ico = root.querySelector('.tk-ico'), slot = root.querySelector('.tk-slot'), bar = root.querySelector('.tk-bar i'), dots = root.querySelectorAll('.tk-dots b');
    let i = -1;
    function show() {
      i = (i + 1) % ITEMS.length;
      const it = ITEMS[i];
      root.style.setProperty('--tc', it.c);
      dots.forEach((d, n) => d.classList.toggle('on', n === i));
      ico.classList.remove('pop'); void ico.offsetWidth;
      ico.innerHTML = ICON[it.k]; ico.classList.add('pop');
      const old = slot.querySelector('.tk-line');
      const el = document.createElement('div');
      el.className = 'tk-line in';
      el.innerHTML = '<span class="tk-label">' + it.label + '</span><span class="tk-handle">' + it.handle + '</span>';
      slot.appendChild(el);
      if (old) { old.classList.add('out'); setTimeout(() => old.remove(), 700); }
      bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)'; void bar.offsetWidth;
      bar.style.transition = 'transform ' + HOLD + 'ms linear'; bar.style.transform = 'scaleX(1)';
    }
    show(); setInterval(show, HOLD);
  };
})();

/* ---- shared motion helpers ---- */
window.fx = {
  // wrap each letter so it can be animated one by one
  split(el, cls, inner) {
    const t = el.textContent; el.textContent = '';
    let word = null; [...t].forEach((ch, i) => { if (ch === ' ') { el.appendChild(document.createTextNode(' ')); word = null; return; } if (!word) { word = document.createElement('span'); word.style.whiteSpace = 'nowrap'; word.style.display = 'inline-block'; el.appendChild(word); } const s = document.createElement('span'); s.className = cls; s.style.setProperty('--i', i); if (inner) { const n = document.createElement('span'); n.className = inner; n.textContent = ch; s.appendChild(n); } else s.textContent = ch; word.appendChild(s); });
  },
  // shockwave + sparks from the centre of an element
  burst(host, n) {
    n = n || 18;
    const sh = document.createElement('i'); sh.className = 'shock'; host.appendChild(sh); setTimeout(() => sh.remove(), 1000);
    for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.className = 'spark'; s.style.setProperty('--r', (360 / n * i + Math.random() * 12) + 'deg'); s.style.setProperty('--d', (120 + Math.random() * 160) + 'px'); host.appendChild(s); setTimeout(() => s.remove(), 1000); }
  },
  // ambient particles rising from an element
  motes(host, n) {
    for (let i = 0; i < n; i++) { const m = document.createElement('i'); m.className = 'mote'; m.style.left = (Math.random() * 100) + '%'; m.style.setProperty('--t', (4 + Math.random() * 4) + 's'); m.style.setProperty('--dl', (-Math.random() * 8) + 's'); m.style.setProperty('--x', ((Math.random() - .5) * 60) + 'px'); host.appendChild(m); }
  }
};

/* scale a fixed 1920x1080 layout to whatever size the browser source / window is */
window.fit1080 = function () {
  const go = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); document.body.style.transformOrigin = '0 0'; document.body.style.transform = Math.abs(k - 1) < 0.001 ? '' : 'scale(' + k + ')'; };
  go(); addEventListener('resize', go);
};
