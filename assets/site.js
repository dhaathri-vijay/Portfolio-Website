const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

$$('[data-copy]').forEach(b => b.addEventListener('click', () => {
  const label = b.textContent, email = b.dataset.copy;
  const done = t => { b.textContent = t; setTimeout(() => b.textContent = label, 1800); };
  const select = () => { const r = document.createRange(); r.selectNodeContents($('#email-text'));
    getSelection().removeAllRanges(); getSelection().addRange(r); done('Press Ctrl or ⌘ + C'); };
  navigator.clipboard ? navigator.clipboard.writeText(email).then(() => done('Copied'), select) : select();
}));

function segment(name, fn) {
  const btns = $$(`[data-seg="${name}"] button`);
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(o => o.setAttribute('aria-pressed', o === b)); fn(b.dataset.v);
  }));
}

/* Housing: follow one repair request */
if ($('#lab-housing')) {
  let phone = 'no', build = 'paper', timers = [];
  const nodes = $$('#lab-housing .node'), status = $('#lab-housing .status');
  const set = (n, cls, title, text) => { n.className = 'node ' + cls; $('strong', n).textContent = title; $('span', n).textContent = text; };
  const idle = () => {
    timers.forEach(clearTimeout); timers = [];
    set(nodes[0], '', 'Resident', phone === 'yes' ? 'Has a smartphone. A sink is leaking.' : 'No smartphone. A sink is leaking.');
    if (phone === 'yes') set(nodes[1], '', 'Mobile app or web', 'Resident submits the request directly.');
    else if (build === 'paper') set(nodes[1], '', 'Paper request form', 'A site manager logs it into the system.');
    else set(nodes[1], 'off', 'Phone app only', 'There is no way in without a phone.');
    set(nodes[2], '', 'Tracked queue', 'Staff and tenant can follow repair progress.');
    status.textContent = '';
  };
  const send = () => {
    idle();
    const lost = phone === 'no' && build === 'app';
    const at = (ms, f) => timers.push(setTimeout(f, ms));
    nodes[0].classList.add('on'); status.textContent = 'Sending…';
    at(550, () => { nodes[0].classList.remove('on'); nodes[1].className = 'node ' + (lost ? 'dead' : 'on'); });
    at(1200, () => {
      if (lost) { nodes[2].classList.add('off'); status.textContent = 'The request is never logged. This resident is left out.'; return; }
      nodes[1].classList.remove('on'); nodes[2].classList.add('on');
      status.textContent = phone === 'no' ? 'Logged. It costs staff one extra step, and nobody is left out.' : 'Logged and trackable.';
    });
  };
  segment('phone', v => { phone = v; idle(); });
  segment('build', v => { build = v; idle(); });
  $('#send').addEventListener('click', send);
  idle();
}

/* Help desk: guardrails on vs off (sample content) */
if ($('#lab-desk')) {
  let guard = 'on', q = 'doc';
  const Q = {
    doc: ['How do I update the banner on a chapter page?', 'Open the page in the site editor, select the banner, replace the image and publish.', 'Source: Website SOP, “Updating page banners”'],
    vague: ['Can I change this form myself?', 'The SOPs cover editing page text, but not changing this form. Please send it to IT.', 'Referred to IT'],
    none: ['How do I reset another volunteer’s password?', 'I couldn’t find this in the SOPs. Please contact IT.', 'Referred to IT']
  };
  const WRONG = {
    vague: 'Sure. Open form settings, edit any field and publish. Changes are safe to make.',
    none: 'Go to Admin, choose Users, and click Reset password next to their name.'
  };
  const chat = $('#lab-desk .chat');
  const draw = () => {
    const [ask, ans, src] = Q[q], bad = guard === 'off' && WRONG[q];
    chat.innerHTML = `<div class="bubble me">${ask}</div><div class="bubble bot${bad ? ' bad' : ''}">${bad || ans}${
      bad ? '<span class="cite">Sounds confident, but no SOP backs it up.</span>'
          : guard === 'on' ? `<span class="cite">${src}</span>` : '<span class="cite">No source shown, so staff can’t check it.</span>'}</div>`;
  };
  segment('guard', v => { guard = v; draw(); });
  segment('q', v => { q = v; draw(); });
  draw();
}

/* Backtesting: before and after the demo (sample numbers) */
if ($('#lab-trade')) {
  const D = {
    rule: {ret:'+8.4%', dd:'−11.2%', sh:'0.92', y:[150,138,142,120,128,108,116,96,104,88,92,74]},
    ml:   {ret:'+12.1%', dd:'−19.7%', sh:'0.81', y:[150,128,146,100,132,82,124,90,62,108,70,52]}
  };
  const WORDS = {
    ret:'Total return: how much the money grew or shrank over the test period.',
    dd:'Max drawdown: the biggest fall from a high point before recovering. It shows how bad it could have felt.',
    sh:'Sharpe ratio: return earned for each unit of risk taken. Higher is better.'
  };
  const dash = $('.dash'), def = $('.define');
  const show = k => {
    const d = D[k], pts = d.y.map((y, i) => `${10 + i*52.7},${y}`).join(' ');
    $('#line').setAttribute('points', pts);
    ['ret','dd','sh'].forEach(m => $('#' + m).textContent = d[m]);
  };
  segment('strategy', show);
  segment('view', v => { dash.classList.toggle('after', v === 'after');
    def.textContent = v === 'after' ? 'Risk now comes first. Tap a metric name to see it in plain English.' : 'Return, drawdown and Sharpe sit under the chart with no explanation.'; });
  $$('.metric button').forEach(b => b.addEventListener('click', () => def.textContent = WORDS[b.dataset.w]));
  show('rule');
}

/* Story rail */
const links = $$('.rail a');
if (links.length) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.hash === '#' + e.target.id));
  }), {rootMargin: '-25% 0px -65% 0px'});
  $$('.step').forEach(s => io.observe(s));
  links[0].classList.add('on');
}

/* Sparkle burst */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function burst(x, y, n = 8, spread = 90) {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'), a = Math.random() * 6.283, d = spread * (.4 + Math.random() * .6);
    s.className = 'spark fly'; s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--c:${['#c23d84','#9aab6a','#8fa4c6','#ec9fbf'][i % 4]}`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 800);
  }
}
/* Case file folder */
const cabinet = $('.cabinet');
if (cabinet) {
  const folder = $('.folder'), files = $$('.file');
  const set = open => {
    cabinet.classList.toggle('open', open); folder.setAttribute('aria-expanded', open);
    $('.label .t').textContent = open ? 'Close' : 'Open case studies';
    files.forEach(f => f.tabIndex = open ? 0 : -1);
    try { sessionStorage.setItem('folder', open ? '1' : ''); } catch (e) {}
  };
  let was = false; try { was = !!sessionStorage.getItem('folder'); } catch (e) {}
  set(was);
  folder.addEventListener('click', () => {
    const open = !cabinet.classList.contains('open'); set(open);
    const r = folder.getBoundingClientRect(); if (open) burst(r.left + r.width / 2, r.top, 18, 220);
  });
  /* a closed file opens the folder first */
  files.forEach(f => f.addEventListener('click', e => { if (!cabinet.classList.contains('open')) { e.preventDefault(); set(true); } }));
}

/* About: sparkle on the habit icons */
$$('.habit').forEach(h => h.addEventListener('click', () => {
  const r = $('.gem', h).getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 12, 130);
}));

/* Rotating title: Product Manager / Developer / Designer */
const swap = $('.swap');
if (swap) {
  const words = $$('span', swap); let k = 0;
  setInterval(() => {
    const prev = words[k]; prev.classList.remove('on'); prev.classList.add('out');
    k = (k + 1) % words.length; words[k].classList.remove('out'); words[k].classList.add('on');
    setTimeout(() => prev.classList.remove('out'), 650);
  }, 2400);
}
