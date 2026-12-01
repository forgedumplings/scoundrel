// The skiff's rowlock is the single pivot shared by the oar and both hands.
// Pieces use drawing coordinates so the same rig works on phones and wide tables.
const boat = `
<svg class="sw-boat" viewBox="0 0 310 150" aria-hidden="true">
  <defs>
    <pattern id="oilskin" patternUnits="userSpaceOnUse" width="24" height="15" viewBox="81 156 72 46" preserveAspectRatio="xMidYMid slice">
      <image href="./assets/skipper.webp" width="196" height="360"/>
    </pattern>
    <linearGradient id="lamp" x2="0" y2="1">
      <stop stop-color="#fff0b9"/><stop offset=".4" stop-color="#f6c96d"/><stop offset="1" stop-color="#a26b36"/>
    </linearGradient>
    <radialGradient id="halo"><stop stop-color="#ffda79" stop-opacity=".68"/><stop offset=".34" stop-color="#ffc761" stop-opacity=".25"/><stop offset="1" stop-color="#eeb45e" stop-opacity="0"/></radialGradient>
    <image id="hull-plate" href="./assets/skiff.webp" x="14" y="47" width="282" height="73" preserveAspectRatio="none"/>
    <clipPath id="waterline"><path d="M0 0H310V100Q286 99 268 107Q249 112 222 116L211 115.1Q189 118 166 116L151 117.5Q126 115.8 112 116.2L100 114.4Q76 115 60 111.3L48 111.4Q26 107 0 108Z"/></clipPath>
    <clipPath id="near-rail"><path d="M13 74Q50 84 102 87Q194 94 244 77Q278 67 297 48V121H13Z"/></clipPath>
  </defs>
  <g data-contact>
    <path d="M16 112q26-9 58-4l83 3q70-1 120-17-25 18-62 23-54 8-96 4.5-34-1-53-4.6-31-4-50-4.9Z" fill="#183a33" opacity=".58"/>
    <g fill="none" stroke="#e2dbb1" opacity=".72" stroke-linecap="round">
      <path d="M4 110q26-7 41 .8m-27 3.1q13-4 28-1.9m3 .8 11-.1m6 3.9q15-1 21 1.2m80 2.4q38 1.9 66-7.4m3-1q18-3.7 34-12.8m-2-.5q17-3 28-12.3" stroke-width="1"/>
      <path d="M39 118q15-2.5 26-.8m14.2 2q15.2 1.7 28.5.7m74.4 3.4q20 .9 32-2.4m36-11q13-2.2 19-6.8m-8.8 7q12-.8 24.2-9.2m-268.2 7q8-3 17.5-1.8" stroke-width=".62"/>
    </g>
  </g>
  <g data-rock>
    <g stroke="#1d302b" stroke-width="1.7" stroke-linejoin="round">
      <!-- Interior and near rail bracket the seated figure in deck space. -->
      <use href="#hull-plate" clip-path="url(#waterline)"/>
      <!-- A seated pair of bent legs, behind the near gunwale. -->
      <path d="M199 83q-12 6-26 4l-13-6-3 10-11 2-3-3 5-3 6-18q2-4 7-2l15 6 15.5-1Z" fill="#414a3e"/>
      <path d="M209 84q-6 8-21 7l-19-8-4 11-12 1-2-3 6-4 5-16q2-6 8-3l17 6 14-1Z" fill="#59604c"/>
      <path d="m165 75 5 3 12 3m-9-5 14 5m-33 7 9-2" fill="none" stroke="#a7a080" stroke-width=".9"/>
      <g data-torso><image href="./assets/skipper.webp" x="178" y="21" width="36" height="67" preserveAspectRatio="none"/></g>
      <g clip-path="url(#waterline)"><use href="#hull-plate" clip-path="url(#near-rail)"/></g>
      <g fill="none" stroke-linecap="round">
        <path d="m25 103.7 6.7 1.9m1.7.7 7 1.5 6 .4m8.5 2 9.5 1.2m20.3 2.1 9.2.6m34.6 3.4 11-.4m69.3-1.6 12.5-1.7m9.8.3 13.8-3.9m5.1-1.6 9-2.7 7.1-4.5m1.1-.9 6.6-4" stroke="#dbd9b6" stroke-width="1.1"/>
        <path d="M26 105.5q11 4 17.4 4.7m11.4 2.2 13.6 1.6m174.1-2.5q13-3.8 23.7-9.3" stroke="#9eaa90" stroke-width=".6"/>
      </g>
      <path d="M152 90l-2-6 1-4.7 2.7.2 2.3 5.5-1 6" fill="#b3a078" stroke-width="1"/>
      <g fill="#c1ad7a" stroke="none">
        <circle cx="39" cy="89" r=".92"/><circle cx="62" cy="96" r=".82"/><circle cx="86" cy="100" r=".95"/><circle cx="112" cy="103" r=".79"/><circle cx="139" cy="105" r=".87"/><circle cx="165" cy="105.6" r=".92"/><circle cx="193" cy="104.5" r=".9"/><circle cx="218" cy="101.6" r=".9"/><circle cx="243" cy="95" r=".88"/><circle cx="267" cy="83.9" r=".86"/>
      </g>
      <path d="M260 78q2.5-21 .8-48-1.1-6.9-6.7-6.4-3.6.4-4 5" fill="none" stroke="#242e25" stroke-width="3.2"/>
      <path d="M259.2 74q2.2-21.1.5-40.3m-3.5-9.4-2.5-.5" fill="none" stroke="#ac9b70" stroke-width=".9"/>
      <g data-lantern>
        <g transform="translate(250 29)">
          <ellipse data-glow cx="0" cy="11" rx="23" ry="24" fill="url(#halo)" stroke="none"/>
          <path d="M-2 6q-1-4 .6-6 1.4-.9 2 1v4" fill="none" stroke-width=".9"/>
          <path d="m-4.2 7 1.3 11.6 5.6.1L4.2 7Z" fill="url(#lamp)" stroke-width="1"/>
          <path d="m-4.8 7 .7-2 2.2-1.5 3.7.2L4 5l1 2Zm1.4 11.7 6.8.1-.4 1.8-6 .1Z" fill="#6b6240" stroke-width=".85"/>
          <path d="m-1.7 7 .5 11m3-11-.8 11" fill="none" stroke="#655a3b" stroke-width=".56"/>
        </g>
      </g>
      <g data-fararm><g data-upper></g><g data-lower></g></g>
      <g data-oar>
        <path d="m-125-.5 6.3-3.2 20.5-.8 9 2.1L34-1.1l4.7-1.1 3 .6 1 1.1-.8 1.8-3.3.6-5.7-1L-90 1.8l-9.6 2.5-18.4.2-6.4-2Z" fill="#927b55" stroke-width="1.4"/>
        <path d="M-119 .2q7-2.6 18.7-2.5m-16.1 4.2 19.3-3.1m13.7.4L28-.4" fill="none" stroke="#d0bc8e" stroke-width="1"/>
        <path d="m-15-1.4 0 2.5 11 .2V-1.6Z" fill="#766346" stroke-width=".5"/>
      </g>
      <g data-neararm><g data-upper></g><g data-lower></g></g>
    </g>
  </g>
  <g data-splash stroke="#e6dfb9" stroke-linecap="round" fill="none">
    <path d="m-16 3 7 1m-6-5 5 2m4-7 2 4m3 5q5 1 10-.8m-3-4 3-2m1 5h5" stroke-width="1.3"/>
    <path d="m-8 7 9-1m4 2 9-.8m-22-10 2 1" stroke-width=".8"/>
  </g>
</svg>`;

const sleeve = `<path d="M-.5-4.3Q3-4.7 7-3.9L16.1-3 17.4-.1 15.1 3.3 6.6 4.2.1 4.2Q-4.7 1-3.3-2.1Z" fill="url(#oilskin)" stroke="#493d2f" stroke-width=".7"/>
  <path d="M2-2.8q3.3-.6 7.6.2M4.5 2.2l4.6-1.7m.7 2 5-2.3" stroke="#bc8c5b" stroke-width=".55" fill="none"/>`;
const forearm = `<path d="M0-2.9Q7.1-3.4 12.8-2.3L16-1.3l.2 2.8-4.1 1.3L2.6 3.9Q-3 4-3-.2Z" fill="url(#oilskin)" stroke="#423729" stroke-width=".72"/>
  <path d="M2.5-1.7 8-.8m2.5-1L9.4 1.5m4.3-2.9-1.4 3" stroke="#b79361" stroke-width=".52" fill="none"/>
  <path d="M14.6-1.9q2 .2 3.7-.3l2.6-.7 2.5.7-.1 1.1-2.5.4 1.9.7-.5 1-3.4.9-4.6-.8Z" fill="#bba17a" stroke-width=".85"/>`;

const beasts = Object.freeze({
  eel: { x: 9, width: 92, height: 70 },
  diver: { x: 21, width: 72, height: 69 },
  wraith: { x: 10, width: 93, height: 73 },
  leviathan: { x: 0, width: 137, height: 77 }
});

const scene =
  `<div class="sw-sea" aria-hidden="true">
  <div class="sw-coast"></div><div class="sw-tidewash"></div>
  <svg class="sw-atmosphere" viewBox="0 0 800 260" preserveAspectRatio="none" aria-hidden="true">
    <g data-ripples fill="none" stroke="#dbddba" stroke-linecap="round" opacity=".65">
      <path d="M20 214q12-1.8 21-1m19 26q12-1.6 22-1.1m91-15q8-2 17-1.5m174 25q17-1.9 29-1m65-26 21-1.8m13-1 8 .3m75 11q15-1.4 22-.7m46-12 12-1.2m87 20 17-.6" stroke-width=".85"/>
      <path d="M82 194l9-.4m40 53 14 .5m100-40 17-.4m237 38 12-.2m11-.8 13-1m121 5 26-1.5m60-35 15-1" stroke-width=".56"/>
    </g>
    <g data-birds stroke="#344b40" fill="none" stroke-linecap="round">
      <path d="M482 51q2-1.8 5 .5 1.5-2.6 5-3m9-5.5q2-.8 3.7.8 1.9-1.6 3.6-1.5m6 8.8 2 .8 3-1.6" stroke-width="1"/>
    </g>
  </svg>
  <div class="sw-travel">` +
  boat +
  `</div>
  <div class="sw-encounter"><svg class="sw-enemy" viewBox="0 0 146 80" aria-hidden="true">
    <defs><clipPath id="surface"><rect x="-3" y="-10" width="160" height="84"/></clipPath></defs>
    <g clip-path="url(#surface)"><g data-breach><image data-beast preserveAspectRatio="xMidYMax meet"/></g></g>
    <g data-wash fill="none" stroke="#dedbb5" stroke-linecap="round">
      <path d="M2 69q9 1 17-1m5 3q15-2 22 0m7 1q8 1 16-.9m22-.7q13 1.9 22-.6m8-2.5q13-.4 19-4" stroke-width="2.25"/>
      <path d="m11 73 7 .1m12 .3 12-1m37 1.9 12-.2m15-1 10-1m11-3.1 8-1.3" stroke-width=".78"/>
    </g>
  </svg></div>
</div>`;

const rad = Math.PI / 180;
const sin = Math.sin,
  cos = Math.cos;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
function rotate(x, y, a) {
  return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
}
function attr(el, transform) {
  el.setAttribute('transform', transform);
}
function poseArm(arm, shoulder, hand) {
  // Fix shoulder and palm to their two independent anchors; solve the elbow
  // between them on the outside of the coat. Sleeve cuffs overlap the pivot.
  const dx = hand[0] - shoulder[0],
    dy = hand[1] - shoulder[1];
  const span = Math.max(0.1, Math.hypot(dx, dy));
  const upper = 16.4,
    lower = 20,
    x = clamp((upper * upper - lower * lower + span * span) / (2 * span), -upper, upper);
  const away = Math.sqrt(Math.max(0, upper * upper - x * x)),
    ux = dx / span,
    uy = dy / span;
  const elbow = [shoulder[0] + x * ux + away * uy, shoulder[1] + x * uy - away * ux];
  const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) / rad;
  attr(arm[0], 'translate(' + shoulder + ') rotate(' + angle(shoulder, elbow) + ')');
  const reach = Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1]);
  attr(arm[1], 'translate(' + elbow + ') rotate(' + angle(elbow, hand) + ') scale(' + reach / lower + ' 1)');
}

let instance = 0;
export function createStage(el) {
  const id = 'sw-stage-' + ++instance + '-';
  el.innerHTML = scene
    .replace(/id="([^"]+)"/g, (_, v) => 'id="' + id + v + '"')
    .replace(/url\(#([^)]+)\)/g, (_, v) => 'url(#' + id + v + ')')
    .replace(/href="#([^"]+)"/g, (_, v) => 'href="#' + id + v + '"');
  const get = (sel) => el.querySelector(sel);
  const prepareArm = (name) => {
    const arm = [get('[data-' + name + '] [data-upper]'), get('[data-' + name + '] [data-lower]')];
    arm[0].innerHTML = sleeve.replace('url(#oilskin)', 'url(#' + id + 'oilskin)');
    arm[1].innerHTML = forearm.replace('url(#oilskin)', 'url(#' + id + 'oilskin)');
    return arm;
  };
  const arms = [prepareArm('fararm'), prepareArm('neararm')];
  const sea = get('.sw-sea'),
    travel = get('.sw-travel'),
    rock = get('[data-rock]'),
    oar = get('[data-oar]'),
    coast = get('.sw-coast');
  const torso = get('[data-torso]'),
    lantern = get('[data-lantern]'),
    glow = get('[data-glow]'),
    splash = get('[data-splash]');
  const ripples = get('[data-ripples]'),
    birds = get('[data-birds]'),
    beast = get('[data-beast]'),
    enemy = get('.sw-enemy');
  const breach = get('[data-breach]'),
    contact = get('[data-contact]');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  let state = { tide: 'ebb', crossing: 0, status: 'sailing' },
    reaction = null,
    activeArt = '',
    visible = true,
    stopped = false;
  let raf = 0,
    lastPaint = 0,
    tide = 0,
    progress = 0,
    clock = 1.2;
  function sync(next) {
    state = next;
    sea.dataset.tide = state.tide;
    sea.dataset.reach = state.crossing >= 4 ? 'harbour' : state.crossing >= 1 ? 'sound' : 'coast';
    sea.dataset.storm = String(state.crossing === 4);
    sea.dataset.ending = state.status;
  }
  function play(event, next) {
    sync(next);
    reaction = { event, start: performance.now() };
    activeArt = Object.hasOwn(beasts, event.art) ? event.art : '';
    if (activeArt) {
      const shape = beasts[activeArt];
      beast.setAttribute('href', './assets/rise-' + activeArt + '.webp');
      beast.setAttribute('x', shape.x);
      beast.setAttribute('y', 73 - shape.height);
      beast.setAttribute('width', shape.width);
      beast.setAttribute('height', shape.height);
    }
    redraw();
  }
  function paint(now, seconds) {
    const still = media.matches,
      t = still ? 1.2 : clock,
      e = reaction?.event;
    const time = reaction ? (now - reaction.start) / 1000 : 10;
    const attack = !still && e && time < 1.82 ? Math.pow(sin((Math.PI * time) / 1.82), 2) : 0;
    const beat = !still && e && time < 1.6 ? sin((Math.PI * time) / 1.6) ** 2 * sin(time * 9) : 0;
    const delta = still ? 1 : 1 - Math.exp(-seconds * 3.7);
    tide += (Number(state.tide === 'flood') - tide) * delta;
    const target = (state.crossing || 0) / 5 + (state.status === 'won' ? 0.38 : 0);
    progress += (target - progress) * delta;
    const stroke = t * 2.03,
      lean = 3 + sin(stroke) * 5.2 + beat * (e?.type === 'hazard' ? -9 : 3);
    const sway = still ? 0 : sin(t * 1.76) * 1.35 + sin(t * 0.83) * 0.7;
    const lift = still ? 0 : sin(t * 1.76 + 0.8) * 1.8 + sin(t * 0.96) * 0.7;
    const damage = e?.hullDelta < 0,
      heel = beat * (damage ? 7.5 : 2.4);
    const rowAngle = -19 + sin(stroke - 0.85) * 8 + beat * 2;
    const a = rowAngle * rad,
      pivot = [152, 84];
    const handAt = (length) => [pivot[0] + length * cos(a), pivot[1] + length * sin(a)];
    const shoulder = (x, y) => {
      const p = rotate(x, y, lean * rad);
      return [202 + p[0], 80 + p[1]];
    };
    const heelEnd = state.status === 'lost' ? 9.5 : 0;
    attr(
      rock,
      'translate(0 ' +
        (lift - tide * 6.3 + heelEnd * 0.3) +
        ') rotate(' +
        (sway + heel + heelEnd) +
        ' 166 98)'
    );
    attr(torso, 'rotate(' + lean + ' 202 80)');
    attr(contact, 'translate(0 ' + (lift * 0.33 - tide * 6.3) + ')');
    attr(oar, 'translate(' + pivot + ') rotate(' + rowAngle + ')');
    poseArm(arms[0], shoulder(-6, -28), handAt(32));
    poseArm(arms[1], shoulder(1, -28), handAt(40));
    attr(lantern, 'rotate(' + (-sway * 1.8 - heel * 0.65 + (still ? 0 : sin(t * 1.3) * 2.3)) + ' 250 29)');
    glow.style.opacity = String(
      (e?.type === 'relic' ? 0.76 + attack * 0.24 : 0.78) + (still ? 0 : sin(t * 5.6) * 0.07)
    );
    const blade = handAt(-119);
    attr(splash, 'translate(' + blade[0] + ' ' + (blade[1] + lift - tide * 6.3) + ')');
    splash.setAttribute('opacity', String(still ? 0 : clamp((sin(stroke - 0.85) * -1 + 0.05) * 1.4) * 0.8));
    attr(
      ripples,
      'translate(' + (still ? 0 : sin(t * 0.49) * 6) + ' ' + (-tide * 5.1 + (still ? 0 : sin(t * 0.77))) + ')'
    );
    attr(
      birds,
      'translate(' + (still ? 0 : sin(t * 0.17) * 23) + ' ' + (still ? 0 : sin(t * 0.47) * 1.5) + ')'
    );
    travel.style.transform =
      'translateX(' +
      (progress * 13 + (still ? 0 : sin(t * 0.49) * 0.4) + attack * (damage ? -1.25 : 1.4)) +
      '%)';
    coast.style.transform =
      'translate(' +
      -progress * 0.52 +
      '%, ' +
      -tide * 0.94 +
      '%) scale(' +
      (1 + progress * 0.012 + tide * 0.007) +
      ')';
    const life = activeArt && time < 2 ? clamp(time / 0.22) * clamp((2 - time) / 0.48) : 0;
    enemy.style.opacity = String(life);
    if (life) {
      const rise = still ? 0 : 38 * (1 - life);
      attr(breach, 'translate(0 ' + rise + ')');
      enemy.style.transform =
        'translate(' +
        (-3.7 * life + progress * 45) +
        '%, ' +
        (lift - tide * 5) +
        'px) rotate(' +
        (still ? 0 : sin(time * 3.4) * 2.8) +
        'deg)';
    }
    if (time > 2.1 && reaction) {
      reaction = null;
      activeArt = '';
    }
  }
  function tick(now) {
    raf = 0;
    if (stopped || !visible || document.hidden) return;
    const step = lastPaint ? (now - lastPaint) / 1000 : 1 / 30;
    if (step >= 0.033 || !lastPaint || media.matches) {
      const dt = Math.min(step, 0.1);
      clock += dt;
      paint(now, dt);
      lastPaint = now;
    }
    if (!media.matches || reaction) raf = requestAnimationFrame(tick);
  }
  function redraw() {
    if (raf) cancelAnimationFrame(raf);
    lastPaint = 0;
    tick(performance.now());
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    redraw();
  });
  observer.observe(el);
  media.addEventListener('change', redraw);
  document.addEventListener('visibilitychange', redraw);
  redraw();
  return {
    sync(next) {
      sync(next);
      // A restored voyage or rolled-back Practice room starts at its own
      // waterline, with no transient encounter from the previous hand.
      reaction = null;
      activeArt = '';
      enemy.style.opacity = '0';
      beast.removeAttribute('href');
      progress = (state.crossing || 0) / 5 + (state.status === 'won' ? 0.38 : 0);
      tide = Number(state.tide === 'flood');
      redraw();
    },
    play,
    cancel() {
      stopped = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      media.removeEventListener('change', redraw);
      document.removeEventListener('visibilitychange', redraw);
    }
  };
}
