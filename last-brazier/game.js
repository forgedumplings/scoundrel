(() => {
  'use strict';
  const run = window.BrazierRun;
  const view = window.BrazierView;
  const stage = window.BrazierStage.mount(document.querySelector('#stage'));
  const sound = window.BrazierSound;
  const panel = document.querySelector('#panel');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const saveKey = 'scoundrel.last-brazier.v1';
  const settingsKey = saveKey + '.settings';
  let storageAvailable = true;

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { storageAvailable = false; }
  }
  function newId() {
    return globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  }
  function restore(record) {
    if (record?.version !== 1 || typeof record.id !== 'string') return null;
    return run.restore(record.state);
  }
  function savedScores(record) {
    if (!Array.isArray(record?.scores)) return [];
    return record.scores.filter(score => score && typeof score.id === 'string' &&
      Number.isInteger(score.cards) && Number.isInteger(score.room) &&
      ['lost','won'].includes(score.outcome)).slice(0, 20);
  }
  const stored = read(saveKey);
  const resumed = restore(stored);
  let state = resumed || run.opening();
  let id = resumed ? stored.id : newId();
  let guided = resumed ? stored.guided === true : true;
  let scores = savedScores(stored);
  const settings = read(settingsKey);
  let stageOn = settings?.stageOn !== false;
  let soundOn = settings?.soundOn === true;
  let practice = null;
  let played = null;
  let feedbackTimer;
  let press = null;
  let suppressClick = null;
  let spaceSlot = null;
  const openingNote = {
    title: 'One ember lit', aside: '',
    body: 'One ember is lit. Defeat a skeleton to charge the brazier. It will burn the next foe for up to 4.'
  };
  function readyNote() {
    if (state.status === 'lost') return {title:'The flame goes out', body:'The crypt takes the Lamplighter.', aside:run.score(state) + ' / 48'};
    if (state.status === 'won') return {title:'Dawn breaks', body:'The last skeleton falls. The Lamplighter carries the fire back to the surface.', aside:'48 / 48'};
    return {title:'Choose your card', body:'Tap to play. Hold a card to see what it will do.', aside:''};
  }
  let message = resumed ? readyNote() : openingNote;

  function persist() {
    if (practice) return;
    write(saveKey, {version:1, id, guided, state, scores});
  }
  function recordResult() {
    if (practice || !['lost','won'].includes(state.status) || scores.some(score => score.id === id)) return;
    scores = [{id, cards:run.score(state), room:state.room, outcome:state.status, guided, date:Date.now()}, ...scores]
      .sort((a, b) => b.cards - a.cards || b.date - a.date).slice(0, 20);
  }
  function cards() { return state.hand.map(card => card ? run.card(state, card) : null); }
  function opponent() {
    if (played?.card.enemy) return played.card;
    if (state.status==='lost') return run.card(state,state.spent.at(-1));
    const available = cards();
    return available.find(card => card?.enemy === 'warden') || available.find(card => card?.enemy) || null;
  }
  function draw() {
    view.render({
      state:run.model(state), cards:cards(), message, foe:opponent(),
      practice:!!practice, stageOn, soundOn, canSkip:!practice && run.canSkip(state),
      playedSlot:played?.slot ?? null, playedCard:played?.card || null
    });
  }
  function showStage(power = state.player.power, location = run.chapter(state)) {
    sound.setChapter(location.index);
    if (!stageOn) return;
    stage.show({enemy:opponent()?.enemy || null, weapon:power, reducedMotion:reducedMotion.matches,
      embers:state.player.embers, room:state.room, chapter:location.index});
  }
  function atRest() {
    showStage();
    if (!stageOn) return;
    const ending = run.ending(state);
    if (ending) stage.play(ending,true);
  }
  function clearFeedback() {
    clearTimeout(feedbackTimer);
    played = null;
    stage.cancel();
    sound.cancel();
  }
  function playSlot(slot) {
    if (panel.open || state.status !== 'playing') return;
    const cardId = state.hand[slot];
    if (!cardId) return;
    const beforeRoom = state.room;
    const previousChapter = run.chapter(state);
    const result = run.play(state, cardId, !!practice);
    if (!result.event) return;
    clearFeedback();
    state = result.state;
    message = result.message;
    played = {card:result.card, slot:beforeRoom === state.room ? slot : null};
    if (beforeRoom !== state.room) {
      const next = run.chapter(state);
      const detail = next===previousChapter ? 'Room ' + state.room + ' is dealt.' : 'Enter the '+next.name+'.';
      message = {...message,body:message.body+' '+detail};
    }
    recordResult();
    persist();
    draw();
    showStage(result.event.previousPower,previousChapter);
    const terminal = ['lost','won'].includes(state.status) ? state.status : null;
    const action = {...result.event, enemy:opponent()?.enemy || null, terminal};
    if (stageOn) stage.play(action);
    sound.play(action);
    feedbackTimer = setTimeout(() => {
      played = null;
      if (state.status === 'lost' || state.status === 'won') message = readyNote();
      if (state.status === 'room-complete') message = {title:'Practice complete', body:'Return to the room to play your original hand.', aside:''};
      draw();
      if (!terminal) atRest();
    }, Math.ceil(window.BrazierCombat.cues(action).duration*1000)+70);
  }
  function skip() {
    if (practice || !run.canSkip(state)) return;
    clearFeedback();
    state = run.skip(state);
    message = {title:'Passage taken', body:'The room returned to the deck. Play this room before you skip again.', aside:''};
    persist();
    draw();
    atRest();
    if (stageOn) stage.play({kind:'skip', enemy:opponent()?.enemy || null, power:state.player.power, health:state.player.health, embers:state.player.embers, room:state.room});
    sound.play({kind:'skip'});
  }

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  const paragraph = text => el('p', text, 'panel-copy');
  function action(key, title, detail) {
    const button = el('button', '', 'panel-row');
    button.type = 'button';
    button.dataset.action = key;
    button.append(el('strong', title));
    if (detail) button.append(el('span', detail));
    return button;
  }
  function actions(...buttons) {
    const group = el('div', '', 'panel-actions');
    group.append(...buttons);
    return group;
  }
  function menu() {
    cancelPress();
    const buttons = [];
    if (practice) buttons.push(action('exit-practice', 'Leave Practice', 'Return to the exact hand you started with.'));
    else if (state.status === 'playing') buttons.push(action('practice', 'Practice this room', 'Rehearse this room and take back every move.'));
    buttons.push(action('guide','How to play'), action('scores','Local scores'),
      action('toggle-stage','Combat stage',stageOn ? 'On' : 'Off'),
      action('toggle-sound','Music & effects',soundOn ? 'On' : 'Off'),
      action('new','New descent','Start a new 48-card descent at 16 HP.'));
    const nodes = [actions(...buttons)];
    if (!storageAvailable) nodes.unshift(paragraph('This browser cannot save to device storage. Your current descent lasts until you close the page.'));
    view.openPanel('Camp', nodes);
  }
  function guide() {
    const list = el('dl','','panel-list');
    for (const [title, detail] of [
      ['The room','Play three of the four cards in any order. The fourth stays when the next room arrives. Once the deck is empty, clear every remaining card.'],
      ['♣  ♠  ★   The dead','Clubs are Rattle Packs, spades are Ash Wardens, and the two Pyre Skulls strike for 15. Face cards strike for 11, 12 or 13. An ace strikes for 14.'],
      ['Brazier fire','You carry one ember into the crypt. An enemy fight adds one ember. At two, the next fight spends both and burns up to 4 strength before your weapon is tested. An enemy burned entirely to ash leaves your weapon limit intact.'],
      ['♦   Grave Pike','A fresh pike can face any rank. It blocks up to its power in damage. Its next block limit is one below the enemy’s strength after any fire. Exceed the limit and the pike breaks. You take the remaining hit.'],
      ['♥   Cinder Tonic','Recover the card’s value, up to 20 HP. A second tonic in a row heals zero. Fight or draw a weapon between tonics.'],
      ['Skip and Practice','Skip an untouched room once before playing another. Practice lasts for this room. Leave it to recover the same health, weapon, cards and deck.'],
      ['Controls','Tap or click to play. Hold for a preview and release to dismiss it. Use 1–4 to play a slot, or hold Space on a focused card to preview.'],
      ['The descent','Start at the Ossuary Gate with 16 of 20 health. Every four cleared rooms takes you deeper, through the Drowned Cistern and Cinder Foundry to the Chapel of Embers. Skips keep you in the same area. Clear all 48 cards to reach dawn. Each cleared card is worth one point.']
    ]) list.append(el('dt',title), el('dd',detail));
    view.openPanel('How to play', [list, actions(action('menu','Camp'))]);
  }
  function showScores() {
    const nodes = [];
    if (!scores.length) nodes.push(paragraph('Finish a descent to record its score on this device.'));
    else {
      const list = el('ol','','score-list');
      for (const score of scores) {
        const item = el('li');
        item.append(el('strong',score.cards + ' / 48'), el('span',
          (score.outcome === 'won' ? 'Dawn breaks' : 'Room ' + score.room) +
          ' · ' + (score.guided ? 'Ossuary gate' : 'Shuffled descent')));
        list.append(item);
      }
      nodes.push(list);
    }
    view.openPanel('Local scores', [...nodes,actions(action('menu','Camp'))]);
  }
  function enterPractice() {
    if (practice || state.status !== 'playing') return;
    clearFeedback();
    practice = {state, message};
    message = {title:'Practice room', body:'Play this room freely. Leave Practice to take back every move.', aside:''};
    view.closePanel(); draw(); atRest();
  }
  function leavePractice() {
    if (!practice) return;
    clearFeedback();
    ({state,message} = practice);
    practice = null;
    view.closePanel(); draw(); atRest();
  }
  function newRun() {
    clearFeedback();
    practice = null;
    id = newId();
    guided = false;
    state = run.fresh();
    message = readyNote();
    persist();
    view.closePanel(); draw(); atRest();
  }
  function askNew() {
    if (['lost','won'].includes(state.status) && !practice) { newRun(); return; }
    view.openPanel('New descent?', [
      paragraph('Starting again replaces your saved descent with a fresh deck. Your recorded scores stay on this device.'),
      actions(action('close-panel','Keep playing'), action('start-new','Start new descent'))
    ]);
  }
  function resultPanel() {
    if (practice) { leavePractice(); return; }
    const won = state.status === 'won';
    view.openPanel(won ? 'Dawn breaks' : 'The flame goes out', [
      paragraph('The Lamplighter cleared ' + run.score(state) + ' of 48 cards and reached room ' + state.room + '.'),
      actions(action('start-new','New descent'), action('scores','Local scores'))
    ]);
  }
  function preference(key) {
    if (key === 'toggle-stage') {
      clearFeedback();
      stageOn = !stageOn;
      stage.setMotion(stageOn && !reducedMotion.matches);
      draw(); atRest();
    } else {
      soundOn = !soundOn;
      sound.set(soundOn);
    }
    write(settingsKey,{stageOn,soundOn});
    menu();
    panel.querySelector('[data-action="' + key + '"]')?.focus();
  }
  const commands = {
    menu, guide, scores:showScores, practice:enterPractice, 'exit-practice':leavePractice, skip,
    'toggle-stage':() => preference('toggle-stage'), 'toggle-sound':() => preference('toggle-sound'),
    new:askNew, 'start-new':newRun, result:resultPanel, 'close-panel':() => view.closePanel()
  };
  function cancelPress() {
    if (press) clearTimeout(press.timer);
    press = null;
    spaceSlot = null;
    view.preview(null);
  }
  // Android asks the table first so Back closes the current overlay.
  window.BrazierNavigation = Object.freeze({
    back() {
      if (panel.open) {
        view.closePanel();
        return true;
      }
      if (!press) return false;
      suppressClick = {button:press.button, time:performance.now()};
      cancelPress();
      return true;
    }
  });
  function startPress(button, pointerId, x, y) {
    cancelPress();
    const slot = Number(button.dataset.slot);
    const card = run.card(state,state.hand[slot]);
    if (!card || button.disabled || panel.open || state.status !== 'playing') return;
    press = {button, pointerId, x, y, slot, id:card.id, held:false};
    press.timer = setTimeout(() => {
      if (!press || state.hand[slot] !== card.id) return;
      press.held = true;
      view.preview(card);
    }, 300);
  }
  function finishPress() {
    const active = press;
    cancelPress();
    if (active && !active.held && state.hand[active.slot] === active.id) playSlot(active.slot);
  }
  document.addEventListener('pointerdown', event => {
    const button = event.target.closest?.('[data-slot]');
    if (!button || !event.isPrimary || event.button !== 0) return;
    suppressClick = null;
    startPress(button,event.pointerId,event.clientX,event.clientY);
    if (press) button.setPointerCapture?.(event.pointerId);
  });
  document.addEventListener('pointermove', event => {
    if (!press || press.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX-press.x,event.clientY-press.y) > 18) {
      suppressClick = {button:press.button, time:performance.now()};
      cancelPress();
    }
  });
  document.addEventListener('pointerup', event => {
    if (!press || press.pointerId !== event.pointerId) {
      if (suppressClick?.button.contains(event.target)) suppressClick.time = performance.now();
      return;
    }
    suppressClick = {button:press.button, time:performance.now()};
    finishPress();
  });
  document.addEventListener('pointercancel', cancelPress);
  document.addEventListener('contextmenu', event => {
    if (event.target.closest?.('[data-slot]')) event.preventDefault();
  });
  document.addEventListener('click', event => {
    const button = event.target.closest?.('button');
    if (!button) return;
    if (button.hasAttribute('data-slot')) {
      if (suppressClick?.button === button && performance.now() - suppressClick.time < 800) {
        suppressClick = null;
        return;
      }
      playSlot(Number(button.dataset.slot));
    } else commands[button.dataset.action]?.();
  });
  document.addEventListener('keydown', event => {
    if (panel.open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^[1-4]$/.test(event.key)) {
      event.preventDefault();
      if (!event.repeat) { cancelPress(); playSlot(Number(event.key)-1); }
    } else if (event.code === 'Space' && event.target.matches?.('[data-slot]')) {
      event.preventDefault();
      if (!event.repeat) {
        startPress(event.target,null,0,0);
        if (press) spaceSlot = press.slot;
      }
    } else if (event.key === 'Escape' && press) cancelPress();
    else if ((event.key === '?' || event.key === 'Escape') && !event.repeat) menu();
  });
  document.addEventListener('keyup', event => {
    if (event.code !== 'Space' || spaceSlot === null) return;
    event.preventDefault();
    finishPress();
  });
  window.addEventListener('blur',cancelPress);
  document.addEventListener('focusout', event => {
    if (spaceSlot !== null && event.target === press?.button) cancelPress();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelPress(); });
  reducedMotion.addEventListener('change', () => {
    clearFeedback(); stage.setMotion(stageOn && !reducedMotion.matches); draw(); atRest();
  });
  window.addEventListener('storage', event => {
    if (event.key !== saveKey || !event.newValue) return;
    const latest = read(saveKey);
    const valid = restore(latest);
    if (!valid) return;
    cancelPress(); clearFeedback();
    practice = null;
    id = latest.id;
    guided = latest.guided === true;
    scores = savedScores(latest);
    state = valid;
    message = readyNote();
    draw(); atRest();
  });

  stage.setMotion(stageOn && !reducedMotion.matches);
  sound.set(soundOn, false);
  if (!resumed) persist();
  draw(); atRest();
  if (!window.Capacitor?.isNativePlatform?.() && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
