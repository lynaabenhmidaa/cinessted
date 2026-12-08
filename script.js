const $ = s => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = v => Math.min(1, Math.max(0, v));

/* Tower beam: follows the pointer, sweeps when idle */
const hero = $('.hero'), beam = $('.beam'), tower = $('.tower');
let aim = null, angle = 180, idle;
hero.addEventListener('pointermove', e => {
  aim = e; clearTimeout(idle); idle = setTimeout(() => aim = null, 2500);
});
function sweep(t) {
  const h = hero.getBoundingClientRect(), r = tower.getBoundingClientRect();
  const x = r.left - h.left + r.width / 2, y = r.top - h.top + r.height * .25;
  let goal = calm ? 195 : 190 + Math.sin(t / 1800) * 35;
  if (aim) goal = (Math.atan2(aim.clientY - h.top - y, aim.clientX - h.left - x) * 180 / Math.PI + 360) % 360;
  angle += (((goal - angle + 540) % 360) - 180) * .08;
  Object.assign(beam.style, { left: x + 'px', top: y + 'px', rotate: angle + 'deg' });
  requestAnimationFrame(sweep);
}
requestAnimationFrame(sweep);

/* Clapper */
const clap = $('.clap');
clap.addEventListener('click', () => {
  clap.classList.remove('snap'); void clap.offsetWidth; clap.classList.add('snap');
});

/* Sundial programme, driven by scroll */
const colors = [[9, 251, 240, 221], [12.5, 255, 215, 90], [15, 255, 194, 14], [16, 40, 98, 184], [18, 7, 29, 69]];
function day() {
  const box = $('.day').getBoundingClientRect(), stage = $('.stage');
  const p = clamp(-box.top / (box.height - stage.offsetHeight));
  const t = 9 + p * 9, mins = Math.round(t * 12) * 5;
  $('#clock').textContent = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

  const i = Math.max(1, colors.findIndex(c => c[0] >= t));
  const a = colors[i - 1], b = colors[i], k = clamp((t - a[0]) / (b[0] - a[0]));
  stage.style.background = `rgb(${[1, 2, 3].map(n => a[n] + (b[n] - a[n]) * k)})`;
  stage.classList.toggle('night', t >= 15.6);

  $('.sun').style.left = `${10 + p * 80}%`;
  $('.sun').style.top = `${58 - Math.sin(p * Math.PI * .9 + .1) * 40}%`;
  $('.shadow').style.transform = `skewX(${(.5 - p) * 130}deg) scaleY(${-(.25 + Math.abs(p - .5) * .4)})`;

  const [title, text] = t < 13 ? ['Ateliers', 'Ateliers pratiques, de 9h à 13h']
    : t < 16 ? ['Entracte', 'Projections à partir de 16h']
    : ['Projections', 'Courts métrages, de 16h à 18h'];
  $('#what').textContent = title;
  $('#detail').textContent = text;
}
addEventListener('scroll', day, { passive: true });
addEventListener('resize', day);
day();

/* A thousand eyes */
const canvas = $('canvas'), ctx = canvas.getContext('2d');
let eyes = [], w, h, size, shut = false, target = { x: 0, y: 0 };
function dot(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function draw() {
  ctx.clearRect(0, 0, w, h);
  for (const e of eyes) {
    const dx = target.x - e.x, dy = target.y - e.y, d = Math.hypot(dx, dy) || 1;
    const near = Math.max(0, 1 - d / 220), r = size * (.3 + near * .16), m = Math.min(r * .45, d);
    if (shut) { ctx.fillStyle = '#2862b8'; ctx.fillRect(e.x - r, e.y, r * 2, 2); continue; }
    dot(e.x, e.y, r, near ? '#fbf0dd' : '#2862b8');
    dot(e.x + dx / d * m, e.y + dy / d * m, r * .5, near > .5 ? '#ffc20e' : '#071d45');
  }
}
function resize() {
  const ratio = devicePixelRatio || 1;
  w = canvas.clientWidth; h = canvas.clientHeight;
  canvas.width = w * ratio; canvas.height = h * ratio; ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const cols = Math.round(Math.sqrt(1000 * w / h)), rows = Math.ceil(1000 / cols);
  size = Math.min(w / cols, h / rows);
  eyes = Array.from({ length: 1000 }, (_, i) => ({ x: (i % cols + .5) * w / cols, y: (Math.floor(i / cols) + .5) * h / rows }));
  target = { x: w / 2, y: h / 2 }; draw();
}
function look(e) {
  const box = canvas.getBoundingClientRect();
  target = { x: e.clientX - box.left, y: e.clientY - box.top };
  requestAnimationFrame(draw);
}
canvas.addEventListener('pointermove', look);
canvas.addEventListener('pointerdown', e => {
  shut = true; look(e); setTimeout(() => { shut = false; draw(); }, 180);
});
addEventListener('resize', resize); resize();

/* Tear the ticket: the form prints out */
const ENDPOINT = ''; // paste your form URL here (e.g. from Formspree)
const form = $('#form'), msg = $('#msg');

$('.stub').addEventListener('click', () => {
  $('.ticket').classList.add('torn');
  form.hidden = false;
  msg.textContent = 'Remplissez le formulaire.';
  form.elements.nom.focus({ preventScroll: true });
});

function popup(nom, demo) {
  const mots = ['Camarade', 'Comrade', 'Compañero'];
  $('#salut').textContent = `Merci, ${mots[Math.floor(Math.random() * mots.length)]} ${nom} !`;
  $('#suite').textContent = demo
    ? ''
    : 'On vous contacte très bientôt.';
  $('#popup').showModal();
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = new FormData(form);
  if (!data.has('choix')) {
    msg.textContent = 'Choisissez au moins une option.';
    return;
  }
  const nom = data.get('nom');
  if (!ENDPOINT) return popup(nom, true);

  msg.textContent = 'Envoi en cours…';
  try {
    const res = await fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error();
    form.reset();
    form.hidden = true;
    msg.textContent = 'Inscription envoyée.';
    popup(nom);
  } catch {
    msg.textContent = 'L’envoi a échoué. Réessayez.';
  }
});/* Tag façon La Haine */
const tag = $('.tag');
new IntersectionObserver(([e]) => tag.classList.toggle('on', e.isIntersecting), { threshold: .6 })
  .observe(tag);