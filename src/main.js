import '@fontsource/dela-gothic-one/latin.css';
import '@fontsource-variable/figtree';
import './style.css';
import { STATIONS } from './data.js';
import { createScene } from './scene.js';
import { createSound } from './sound.js';

const $ = (q) => document.querySelector(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- panels, built from data.js ----------
const chips = (list) => `<ul class="chips">${list.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const out = (label, url, name) => url ? `<a href="${url}" target="_blank" rel="noopener" aria-label="${name}: ${label}">${label}</a>` : '';
const project = (c) => `<li class="row"><b>${c.stat}</b><div><h3>${c.title}${c.sub ? ` <span>${c.sub}</span>` : ''}</h3>
  <p>${c.statLabel}${c.stack ? `<br>${c.stack}` : ''}</p>
  <p class="go">${out('Live demo', c.live, c.title)}${out('Code', c.code, c.title)}${out('Certificate', c.cert, c.title)}</p></div></li>`;
const slot = (x) => {
  const [head, body] = [].concat(x);
  return `<div class="slot"><h3>${head}</h3><p>${body || 'Details coming soon'}</p></div>`;
};

STATIONS.forEach((s, i) => {
  $('#line').insertAdjacentHTML('beforeend', `
  <section class="stop ${i % 2 ? 'right' : 'left'}" id="${s.id}" style="--c:${s.color}">
    <div class="panel">
      <div class="top"><span class="num">${i + 1}</span><span>${s.tag}</span></div>
      <div class="body">
        <h2>${s.name}</h2>
        <p class="when">${s.when}</p>
        ${s.big ? `<p class="big">${s.big.join(' <i>&amp;</i> ')}</p><p>${s.bigLabel}</p>` : ''}
        ${s.text ? `<p class="lead">${s.text}</p>` : ''}
        ${s.points ? `<ul class="points">${s.points.map((p) => `<li>${p}</li>`).join('')}</ul>` : ''}
        ${s.chips ? chips(s.chips) : ''}
        ${s.cards ? `<ul class="rows">${s.cards.map(project).join('')}</ul>` : ''}
        ${s.lines ? Object.entries(s.lines).map(([k, v]) => `<div class="skill"><h3>${k}</h3>${chips(v)}</div>`).join('') : ''}
        ${s.links ? `<div class="links">${s.links.map(([t, u]) => `<a class="btn" href="${u}"${u.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`).join('')}</div>` : ''}
        ${s.slots ? `<div class="slots">${s.slots.map(slot).join('')}</div>` : ''}
      </div>
    </div>
  </section>`);
  $('#map').insertAdjacentHTML('beforeend', `<a href="#${s.id}" style="--c:${s.color}" title="${s.name}" aria-label="${s.name}"></a>`);
});

const sections = [...document.querySelectorAll('.stop')];
const panels = sections.map((x) => x.querySelector('.panel'));
const dots = [...$('#map').children];

// ---------- scroll position -> position on the line ----------
let centres = [0];
function measure() {
  const vh = innerHeight;
  const phone = innerWidth <= 800;
  sections.forEach((sec, i) => {
    const h = panels[i].offsetHeight;
    // tall panels scroll through instead of being cut off
    panels[i].style.top = `${phone ? vh - h - 12 : Math.max(76, (vh - h) / 2 + 24)}px`;
    if (h > vh - 88 && !phone) panels[i].style.top = `${vh - h - 16}px`;
    sec.style.minHeight = i === sections.length - 1 ? `${vh}px` : `${vh * 1.1 + h}px`;
  });
  centres = [0, ...sections.map((sec, i) => {
    const top = sec.getBoundingClientRect().top + scrollY;
    return i === sections.length - 1 ? top : top + (sec.offsetHeight - vh) / 2;
  })];
}
function position() {
  const y = scrollY;
  let i = 0;
  while (i < centres.length - 2 && y > centres[i + 1]) i++;
  return i + Math.min(1, Math.max(0, (y - centres[i]) / (centres[i + 1] - centres[i])));
}
const goTo = (i, behavior = 'smooth') => scrollTo({ top: centres[i], behavior: calm ? 'auto' : behavior });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  goTo(sections.findIndex((x) => `#${x.id}` === a.getAttribute('href')) + 1);
});

// ---------- start ----------
const sound = createSound();
const found = new Set();
let world = null;

async function start() {
  await Promise.all([document.fonts.load('80px "Dela Gothic One"'), document.fonts.load('800 40px "Figtree Variable"')]).catch(() => {});
  measure();
  try {
    world = createScene($('#world'), {
      calm,
      onToken(i) {
        found.add(i);
        sound.coin();
        $('#count').textContent = found.size;
        dots[i - 1].classList.add('got');
        if (found.size === STATIONS.length) $('#won').classList.add('show');
      },
    });
  } catch (err) {
    console.warn('3D is unavailable, showing the plain version.', err);
    document.body.classList.add('flat', 'ready');
    return;
  }
  world.setSides([0, ...STATIONS.map((_, i) => (i % 2 ? 1 : -1))]);
  world.jump(position());
  addEventListener('resize', measure);
  const watcher = new ResizeObserver(measure);
  panels.forEach((p) => watcher.observe(p));
  $('#sound').hidden = false;
  $('#sound').onclick = () => {
    const on = sound.toggle();
    $('#sound').textContent = on ? 'Sound on' : 'Sound off';
    $('#sound').setAttribute('aria-pressed', on);
  };

  let last = performance.now(), current = -1;
  const loop = (now) => {
    const dt = Math.min(0.25, Math.max(0.001, (now - last) / 1000));
    last = now;
    world.setGoal(position());
    const { s, speed } = world.frame(dt);
    if (document.visibilityState === 'visible' && now > 4000) world.watch(dt);
    sound.ride(speed, dt);
    $('.hero').classList.toggle('gone', s > 0.12);
    panels.forEach((p, i) => p.classList.toggle('open', Math.abs(s - i - 1) < 0.3));
    const here = Math.round(s);
    if (here !== current) {
      if (current !== -1 && here) sound.chime();
      current = here;
      dots.forEach((d, i) => d.toggleAttribute('aria-current', i === here - 1));
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame((now) => {
    last = now;
    loop(now);
    document.body.classList.add('ready');
  });
}
start();
