import { CATALOG, CROSSINGS, newVoyage, playCard, inspectCard, isValidSave } from './engine.mjs';
import { createStage } from './stage.mjs';
import { createSound } from './sound.mjs';

const $ = (selector) => document.querySelector(selector);
const SAVE = 'scoundrel.r2.voyage',
  SOUND = 'scoundrel.r2.sound';
const device = {
  read(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
};
const paths = {
  book: '<path d="M2.5 4.5q5.3-1.8 9.5 1v15q-4.5-3.1-9.5-1.1Zm19 0q-5.3-1.8-9.5 1v15q4.5-3.1 9.5-1.1Z"/>',
  log: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M8 3v18m3-13h5m-5 4h5"/>',
  silent: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 0 5 6m0-6-5 6"/>',
  sound: '<path d="M2 9h4l5-4v14l-5-4H2Zm13-2q5 5 0 10m3-13q8 8 0 16"/>',
  restart: '<path d="M5 8a8 8 0 1 1-1 6m1-11v5h5"/>',
  hull: '<path d="m2 13 3 6h13l4-7-11 3Zm9 2V3l7 8h-7M9 6l-5 6h5"/>',
  shield: '<path d="m12 2 8 3v6q-.3 6.5-8 11-7.7-4.5-8-11V5Z"/><path d="M12 5v13"/>',
  wave: '<path d="M2 8q3 2.7 6 0t6 0 8 0M2 13q3 2.7 6 0t6 0 8 0M4 18q3 2 6 0t7 0"/>',
  helm: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 1v9m0 4v9M1 12h9m4 0h9M4 4l6.4 6.4m3.2 3.2L20 20M4 20l6.4-6.4m3.2-3.2L20 4"/>',
  arrow: '<path d="M4 12h15m-5-5 5 5-5 5"/>',
  quill: '<path d="M3 21 15 8M7 17Q6 6 21 2q-.5 6-3 9l-5 1 1 2q-3.5 4-7 3Z"/>',
  wind: '<path d="M1 9h14c5 0 5-6 1-6-2 0-3 1-3 2m-9 8h16c4 0 4 6 0 6-1.3 0-2-.5-2.4-1.3M6 17h4"/>',
  x: '<path d="m5 5 14 14M19 5 5 19"/>',
  hazard: '<path d="m12 2 9 18H3Z"/><path d="M12 8v5m0 2v1"/>',
  gear: '<circle cx="12" cy="4.5" r="2"/><path d="M12 7v14M8 10h8M3 15q.5 5 9 6 8-1 9-6m-18 0 3 1m15-1-3 1"/>',
  supply: '<path d="m12 2 9 5v10l-9 5-9-5V7Z"/><path d="M8 12h8m-4-4v8"/>',
  relic: '<path d="M5 17q3-3 3-8a4 4 0 0 1 8 0q0 5 3 8Zm5 2q2 4 4 0M12 3V1"/>',
  done: '<path d="m5 16 11-11 2 2-11 11-3 1Zm14 3L6 6M5 8 3 5l2-2 3 2ZM17 15l3 2 1 3-3 1-2-3Z"/>',
  flag: '<path d="M5 22V3q4-3 8 0t7 0v10q-3 3-7 0t-8 0"/>'
};
function icon(name) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[name] +
    '</svg>'
  );
}
function icons(scope) {
  for (const node of scope.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
}
const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const cap = (word) => word[0].toUpperCase() + word.slice(1);
function readVoyage() {
  try {
    const value = JSON.parse(device.read(SAVE));
    if (isValidSave(value)) return value;
  } catch {}
  return newVoyage({ firstVoyage: true });
}
// Recover the four positions at the start of a crossing, so a reload or a
// fast second tap never shifts an unplayed card underneath the player's finger.
function dealtCards(saved) {
  let replay = newVoyage(saved),
    cards = replay.hand;
  for (const entry of saved.log) {
    const result = playCard(replay, entry.uid);
    replay = result.state;
    if (result.event.advanced) cards = replay.hand;
  }
  return cards;
}
let state = readVoyage(),
  slots = dealtCards(state);
// playCard returns a new state. The original voyage and its card placement
// stay in this checkpoint until the player leaves Practice.
let practice = null;
let saved = device.write(SAVE, JSON.stringify(state));
const stage = createStage($('#water')),
  audio = createSound(),
  dialog = $('#sheet');
let soundWanted = device.read(SOUND) === 'on',
  resultTimer;
let gesture = null,
  suppress = null;
icons(document);

function cardRule(design, tide) {
  if (design.type === 'hazard')
    return ['ebb', 'flood']
      .map(
        (t) =>
          '<span class="' + (t === tide ? 'active-cost' : '') + '">' + cap(t) + ' ' + design[t] + '</span>'
      )
      .join('<span class="sep">·</span>');
  if (design.type === 'relic') return '<span>+1 hull</span><span class="sep">·</span><span>+2 brace</span>';
  return design.type === 'gear'
    ? '<span>Gain ' + design.brace + ' brace</span>'
    : '<span>Repair ' + design.hull + ' hull</span>';
}
function drawCards(entering = false) {
  const focusUid = document.activeElement?.dataset?.uid;
  const live = new Set(state.hand.map((c) => c.uid));
  $('#cards').innerHTML = slots
    .map((c, i) => {
      const d = CATALOG[c.art],
        spend = !live.has(c.uid);
      if (spend)
        return (
          '<div class="spent" aria-label="' +
          d.title +
          ' played">' +
          icon('done') +
          '<span>Played</span></div>'
        );
      const pred = practice?.finished ? null : inspectCard(state, c.uid),
        rank = d.type === 'hazard' ? d[state.tide] : d.brace || d.hull;
      const label =
        d.title +
        ', ' +
        d.type +
        '. ' +
        (pred ? pred.summary + '. Next tide ' + pred.nextTide + '.' : 'Voyage ended.');
      return (
        '<button type="button" class="card' +
        (entering ? ' deal-in' : '') +
        '" data-uid="' +
        c.uid +
        '" data-art="' +
        c.art +
        '" data-type="' +
        d.type +
        '" style="--i:' +
        i +
        '" aria-label="' +
        label +
        '" ' +
        (pred ? '' : 'disabled') +
        '>' +
        '<span class="card-top"><span class="card-meta"><span>' +
        icon(d.type) +
        '</span>' +
        d.type +
        '</span><span class="face-value">' +
        rank +
        '</span></span>' +
        '<span class="plate"><img alt="" draggable="false" src="./assets/cards/' +
        c.art +
        '.webp"></span>' +
        '<span class="card-bottom"><span class="card-name">' +
        d.title +
        '</span><span class="card-rule">' +
        cardRule(d, state.tide) +
        '</span></span></button>'
      );
    })
    .join('');
  if (focusUid)
    ($('#cards [data-uid="' + focusUid + '"]') || $('#cards .card:not(:disabled)'))?.focus({
      preventScroll: true
    });
}
function meter(key, value, max) {
  $('#' + key).innerHTML = value + '<small>/ ' + max + '</small>';
  $('#' + key + '-meter').innerHTML = Array.from(
    { length: max },
    (_, i) => '<i class="' + (i < value ? 'on' : '') + '"></i>'
  ).join('');
}
const waypoints = [
  [27, 22],
  [38, 56],
  [26, 92],
  [42, 128],
  [33, 166],
  [50, 203]
];
function plotCourse(crossing) {
  const points = waypoints.map((p) => p.join(' ')).join(' ');
  const stops = waypoints
    .map(([x, y], i) => {
      const active = i === crossing,
        reached = i < crossing || state.status === 'won';
      const pin =
        '<path d="M0 -3.6 3.6 0 0 3.6 -3.6 0Z" fill="' +
        (active ? '#e0bb7c' : reached ? '#8fa895' : '#273a36') +
        '" stroke="' +
        (active ? '#e0bb7c' : '#8b9c88') +
        '"/>';
      return (
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')">' +
        (active ? '<circle r="7.2" fill="#243631" stroke="#b69a64" stroke-width=".7"/>' : '') +
        pin +
        '<text x="13" y="4" fill="' +
        (active ? '#f2d9ab' : reached ? '#b8c8b9' : '#a8b6a8') +
        '">' +
        CROSSINGS[i] +
        '</text></g>'
      );
    })
    .join('');
  $('#stops').innerHTML =
    '<svg class="course-chart" viewBox="0 0 200 225" role="img" aria-label="Crossing ' +
    (crossing + 1) +
    ' of six, ' +
    CROSSINGS[crossing] +
    '">' +
    '<defs><pattern id="chart-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#879d871b" stroke-width=".7"/></pattern></defs>' +
    '<rect width="200" height="225" fill="url(#chart-grid)"/>' +
    '<g stroke="#889b7f" stroke-linejoin="round"><path fill="#9ca37a22" stroke-opacity=".36" d="m207 -7-39 0-14 11 9 5-6 9 9 9-9 5 7 4-5 7 9 8-5 12 8 2-7 13 11-3-4 10 9-2-5 12 12-4 1 15 13-6Zm-7 121-10 2-6 15-9-1-3 10-10 4 5 6-6 8 8 1-1 8 12-3-4 12 9-3-1 12 7-1-3 13 12 11Zm-43-37-6 5 4 4-6 3 4 5 5-3-1-4 5-4Z"/>' +
    '<path fill="none" stroke-opacity=".22" d="m159 0-13 8 7 7-3 7 7 8-5 5 4 9-1 8 4 8-3 12 8 3-1 10m32 19-16 9-5 11-10 4-4 9-10 7 3 6-2 8 8 4-2 10 9-1-1 8M6 182l6-3 3-9 7-1-2 7-5 5 1 5-7 2Z"/></g>' +
    '<polyline fill="none" stroke="#bdab796e" stroke-width="1.2" stroke-dasharray="2.5 3" points="' +
    points +
    '"/>' +
    stops +
    '</svg>';
}
function draw(event = null, entering = false) {
  const crossing = practice?.checkpoint.crossing ?? state.crossing;
  $('#crossing').textContent = 'Crossing ' + roman[crossing] + ' / VI';
  $('#place').textContent = CROSSINGS[crossing];
  meter('hull', state.hull, 12);
  meter('brace', state.brace, 6);
  $('#tide').textContent = cap(state.tide);
  $('#next-tide').textContent = 'Next play brings ' + (state.tide === 'ebb' ? 'flood' : 'ebb');
  plotCourse(crossing);
  const beats = state.played - crossing * 3;
  $('#hand-title').textContent = practice ? 'Practice crossing' : 'Crossing hand';
  $('#play-count').innerHTML =
    '<span class="beats" aria-hidden="true">' +
    [0, 1, 2].map((i) => '<i class="' + (i < beats ? 'on' : '') + '"></i>').join('') +
    '</span><span>' +
    beats +
    ' / 3 played</span>' +
    (practice
      ? '<button type="button" data-exit-practice aria-label="Return to voyage">Return</button>'
      : '');
  drawCards(entering);
  const last = state.log.at(-1);
  $('#feedback').textContent = !saved
    ? 'Storage unavailable. This voyage lasts until you close the page.'
    : last
      ? last.message
      : 'Reach the Last Light. Hold a card to inspect it.';
  if (practice) {
    $('#feedback').textContent =
      state.played === practice.checkpoint.played
        ? 'Your voyage is paused. Try a card order.'
        : last.title + ' · ' + last.summary;
  }
  $('.feedback .result-open')?.remove();
  if (!practice && state.status !== 'sailing') {
    const button = document.createElement('button');
    button.textContent = 'Voyage result';
    button.className = 'result-open';
    button.onclick = showResult;
    $('.feedback').append(button);
  }
  for (const key of ['hull', 'brace', 'tide']) {
    if (event && (key === 'tide' || event[key + 'Delta'])) {
      const el = $('#' + key);
      el.classList.remove('stat-pulse');
      void el.offsetWidth;
      el.classList.add('stat-pulse');
    }
  }
  const scene = crossing === state.crossing ? state : { ...state, crossing };
  if (event) stage.play(event, scene);
  else stage.sync(scene);
}
function makeMove(uid) {
  if (practice?.finished) return;
  const result = playCard(state, uid);
  if (!result.event) return;
  state = result.state;
  if (practice) {
    practice.finished = result.event.advanced || state.status !== 'sailing';
  } else {
    if (result.event.advanced) slots = state.hand;
    saved = device.write(SAVE, JSON.stringify(state));
  }
  if (soundWanted) {
    audio.setEnabled(true);
    audio.play(result.event);
  }
  draw(result.event, !practice && result.event.advanced);
  if (practice?.finished) showPracticeResult();
  else if (state.status !== 'sailing')
    resultTimer = setTimeout(() => {
      if (!dialog.open) showResult();
    }, 850);
}
function updateSound() {
  const b = $('#sound');
  b.innerHTML =
    '<span>' +
    icon(soundWanted ? 'sound' : 'silent') +
    '</span><span class="nav-word">Sound ' +
    (soundWanted ? 'on' : 'off') +
    '</span>';
  b.setAttribute('aria-label', 'Sound ' + (soundWanted ? 'on' : 'off'));
  b.setAttribute('aria-pressed', String(soundWanted));
  b.title = soundWanted ? 'Mute sound' : 'Enable sound';
  b.firstElementChild.setAttribute('data-icon', soundWanted ? 'sound' : 'silent');
  if (!window.AudioContext && !window.webkitAudioContext) {
    b.disabled = true;
    b.title = 'Sound unavailable in this browser';
    b.setAttribute('aria-label', b.title);
  }
}
function setSound(on) {
  audio.setEnabled(on);
  soundWanted = audio.enabled;
  updateSound();
}
$('#sound').onclick = () => {
  setSound(!soundWanted);
  device.write(SOUND, soundWanted ? 'on' : 'off');
};
function sheet(kicker, title, content) {
  clearGesture();
  $('#sheet-body').innerHTML =
    '<p class="eyebrow">' + kicker + '</p><h2 id="sheet-title">' + title + '</h2>' + content;
  if (!dialog.open) dialog.showModal();
  $('#dismiss').focus({ preventScroll: true });
}
function action(name, title, ghost = false) {
  return (
    '<button type="button" class="action' +
    (ghost ? ' ghost' : '') +
    '" data-action="' +
    name +
    '">' +
    title +
    '</button>'
  );
}
function guide() {
  const row = (symbol, body) => '<li><span>' + icon(symbol) + '</span><span>' + body + '</span></li>';
  const canPractice = !practice && state.status === 'sailing';
  sheet(
    'Saltwake',
    'Field guide',
    '<p class="intro">Sail six crossings to the Last Light. Keep at least one hull to make port.</p><ul class="guide-list">' +
      row(
        'flag',
        '<strong>Choose three of four.</strong> Play the cards in any order. The fourth travels with you into the next crossing.'
      ) +
      row(
        'wave',
        '<strong>Each play turns the tide.</strong> Read the highlighted ebb or flood value on a hazard before you play it.'
      ) +
      row(
        'shield',
        '<strong>Brace absorbs damage.</strong> Each point blocks one hazard damage and is spent. The rest comes off your hull.'
      ) +
      row(
        'supply',
        '<strong>Gear and supplies.</strong> Gear builds up to 6 brace. Supplies repair up to 12 hull. The Tide Bell gives you a little of both.'
      ) +
      '</ul><p class="key-hint">Tap a card to play. Hold to inspect and release to keep it. On a keyboard, use 1–4 to play a position or hold Space on a focused card to inspect.</p>' +
      (canPractice
        ? '<p>Practice pauses your voyage so you can try the remaining cards in this crossing.</p>'
        : '') +
      '<div class="sheet-actions">' +
      action('close', 'Back to sea') +
      (canPractice ? action('practice', 'Practice this crossing', true) : '') +
      '</div>'
  );
}
function startPractice() {
  if (!practice) {
    if (state.status !== 'sailing') return;
    practice = { checkpoint: state, slots, finished: false };
  }
  practice.finished = false;
  state = practice.checkpoint;
  slots = practice.slots;
  dialog.close();
  draw();
  $('#cards .card:not(:disabled)')?.focus({ preventScroll: true });
}
function returnToVoyage() {
  if (!practice) return;
  state = practice.checkpoint;
  slots = practice.slots;
  practice = null;
  clearGesture();
  if (dialog.open) dialog.close();
  draw();
  $('#cards .card:not(:disabled)')?.focus({ preventScroll: true });
}
function showPracticeResult() {
  let outcome;
  if (state.status === 'lost') outcome = state.log.at(-1).title + ' would sink the skiff.';
  else if (state.status === 'won') outcome = 'You would reach Last Light with ' + state.hull + ' hull.';
  else
    outcome =
      'You would carry <strong>' +
      CATALOG[state.hand[0].art].title +
      '</strong> into ' +
      CROSSINGS[state.crossing] +
      ' with ' +
      state.hull +
      ' hull and ' +
      state.brace +
      ' brace.';
  sheet(
    'Practice · ' + CROSSINGS[practice.checkpoint.crossing],
    'Crossing result',
    '<p class="intro">' +
      outcome +
      '</p><div class="sheet-actions">' +
      action('retry-practice', 'Try again') +
      action('return', 'Return to voyage', true) +
      '</div>'
  );
}
function log() {
  const voyage = practice?.checkpoint ?? state;
  const entries = voyage.log.length
    ? '<ol class="log-list">' +
      [...voyage.log]
        .reverse()
        .map(
          (e) =>
            '<li><span>' +
            String(e.played).padStart(2, '0') +
            '</span><div><strong>' +
            e.title +
            '</strong> · ' +
            cap(e.tide) +
            '<br>' +
            e.summary +
            ' · ' +
            CROSSINGS[e.crossing] +
            '</div></li>'
        )
        .join('') +
      '</ol>'
    : '<p class="intro">You have just cast off from the Narrows. Your plays will be recorded here.</p>';
  sheet('Crossing ' + roman[voyage.crossing] + ' / VI', 'Voyage log', entries);
}
function showResult() {
  if (state.status === 'sailing') return;
  const won = state.status === 'won';
  sheet(
    'Voyage complete',
    won ? 'Last Light reached' : 'Lost at sea',
    '<p class="intro">' +
      (won
        ? 'Your skiff slips inside the harbour light.'
        : 'The sea takes the skiff at ' + CROSSINGS[state.crossing] + '.') +
      ' You played ' +
      state.played +
      ' cards and finished with ' +
      state.hull +
      ' hull.</p><div class="sheet-actions">' +
      action('new', 'Sail again') +
      action('log', 'Voyage log', true) +
      '</div>'
  );
}
function restart() {
  sheet(
    'Saltwake',
    'Start a new voyage?',
    '<p class="intro">' +
      (state.status === 'sailing' ? 'Your current passage will end. ' : '') +
      'A fresh deck awaits at the Narrows.</p><div class="sheet-actions">' +
      action('new', 'Cast off') +
      action('close', 'Stay here', true) +
      '</div>'
  );
}
function newRun() {
  clearTimeout(resultTimer);
  practice = null;
  dialog.close();
  state = newVoyage();
  slots = state.hand;
  saved = device.write(SAVE, JSON.stringify(state));
  draw(null, true);
}
$('#guide').onclick = guide;
$('#log').onclick = log;
$('#history').onclick = log;
$('#restart').onclick = restart;
$('#dismiss').onclick = () => dialog.close();
$('#play-count').addEventListener('click', (e) => {
  if (e.target.closest('[data-exit-practice]')) returnToVoyage();
});
// Includes Escape, the native dismiss button, and a tap on the backdrop.
dialog.addEventListener('close', () => {
  if (!dialog.open && practice?.finished) returnToVoyage();
});
dialog.addEventListener('click', (e) => {
  const selected = e.target.closest('[data-action]')?.dataset.action;
  if (selected === 'practice' || selected === 'retry-practice') startPractice();
  else if (selected === 'return') returnToVoyage();
  else if (selected === 'new') newRun();
  else if (selected === 'log') log();
  else if (selected === 'close' || e.target === dialog) dialog.close();
});
function clearGesture() {
  if (gesture) clearTimeout(gesture.timer);
  gesture = null;
  $('#peek').hidden = true;
}
function preview(button) {
  const pred = inspectCard(state, button.dataset.uid);
  if (!pred) return;
  const tip = $('#peek'),
    box = button.getBoundingClientRect();
  tip.innerHTML = '<strong>' + pred.title + '</strong>' + pred.summary + ' · Next tide ' + cap(pred.nextTide);
  tip.hidden = false;
  const bounds = tip.getBoundingClientRect();
  tip.style.left =
    Math.max(8, Math.min(innerWidth - bounds.width - 8, box.left + (box.width - bounds.width) / 2)) + 'px';
  tip.style.top = (box.top > bounds.height + 10 ? box.top - bounds.height - 8 : box.bottom + 6) + 'px';
}
const cards = $('#cards');
cards.addEventListener('pointerdown', (e) => {
  const btn = e.target.closest('.card:not(:disabled)');
  if (!btn || !e.isPrimary || e.button !== 0) return;
  clearGesture();
  suppress = null;
  gesture = { btn, id: e.pointerId, x: e.clientX, y: e.clientY, held: false, moved: false };
  gesture.timer = setTimeout(() => {
    if (gesture && !gesture.moved) {
      gesture.held = true;
      preview(btn);
    }
  }, 330);
  btn.setPointerCapture(e.pointerId);
});
cards.addEventListener('pointermove', (e) => {
  if (!gesture || gesture.id !== e.pointerId) return;
  if (Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) > 10) {
    gesture.moved = true;
    clearTimeout(gesture.timer);
    $('#peek').hidden = true;
  }
});
function released(e) {
  if (!gesture || gesture.id !== e.pointerId) return;
  if (gesture.held || gesture.moved || e.type === 'pointercancel') suppress = gesture.btn.dataset.uid;
  clearGesture();
}
cards.addEventListener('pointerup', released);
cards.addEventListener('pointercancel', released);
cards.addEventListener('contextmenu', (e) => e.preventDefault());
cards.addEventListener('click', (e) => {
  const btn = e.target.closest('.card:not(:disabled)');
  if (!btn) return;
  if (suppress === btn.dataset.uid) {
    suppress = null;
    return;
  }
  makeMove(btn.dataset.uid);
});
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  const btn = e.target.closest?.('.card:not(:disabled)');
  if (e.code === 'Space' && btn) {
    e.preventDefault();
    if (!e.repeat) preview(btn);
    return;
  }
  if (!e.repeat && /^[1-4]$/.test(e.key)) {
    e.preventDefault();
    makeMove(slots[Number(e.key) - 1]?.uid);
  }
});
document.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && !$('#peek').hidden) {
    e.preventDefault();
    $('#peek').hidden = true;
  }
});
cards.addEventListener('focusout', () => {
  $('#peek').hidden = true;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearGesture();
});
window.addEventListener('blur', clearGesture);
window.addEventListener('storage', (e) => {
  if (e.key === SAVE || e.key === null) {
    const latest = device.read(SAVE);
    let next;
    if (latest === null) next = newVoyage({ firstVoyage: true });
    else {
      try {
        next = JSON.parse(latest);
      } catch {
        return;
      }
      if (!isValidSave(next)) return;
    }
    clearGesture();
    clearTimeout(resultTimer);
    practice = null;
    state = next;
    slots = dealtCards(state);
    saved = true;
    if (dialog.open) dialog.close();
    draw();
    if (state.status !== 'sailing') showResult();
  }
  if (e.key === SOUND) setSound(e.newValue === 'on');
});
setSound(soundWanted);
draw(null, true);
if (state.status !== 'sailing') showResult();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
