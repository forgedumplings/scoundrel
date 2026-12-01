(() => {
  'use strict';
  const run = window.BrazierRun;
  const view = window.BrazierView;
  const stage = window.BrazierStage.mount(document.querySelector('#stage'));
  const sound = window.BrazierSound;
  const panel = document.querySelector('#panel');
  const titleScreen = document.querySelector('#title-screen');
  const table = document.querySelector('#table');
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
  let spentSlots = restoreSlots(state, stored?.spentSlots);
  let stageRoom = null;
  let titlePlate;
  let feedbackTimer;
  let press = null;
  const holdMilliseconds = 300;
  let spaceSlot = null;
  let entered = !!resumed;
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
    write(saveKey, {version:1, id, guided, state, scores, spentSlots});
  }
  function recordResult() {
    if (practice || !['lost','won'].includes(state.status) || scores.some(score => score.id === id)) return;
    const report=run.summary(state);
    scores = [{id, cards:report.cards, room:state.room, outcome:state.status, guided, date:Date.now(),
      location:report.chapter.rooms[run.roomStep(state)], last:report.last?.name}, ...scores]
      .sort((a, b) => b.cards - a.cards || b.date - a.date).slice(0, 20);
  }
  function cards() { return state.hand.map(card => card ? run.card(state, card) : null); }
  function restoreSlots(snapshot, saved) {
    const recent=new Set(snapshot.spent.slice(snapshot.spent.length-snapshot.picks));
    const slots=snapshot.hand.map((card,slot)=> {
      const used=saved?.[slot];
      return !card && recent.delete(used) ? used : null;
    });
    // Older saves did not record slot assignments. A single missing face is
    // unambiguous; the teaching hand also has a known original arrangement.
    if (guided && snapshot.room===1) {
      const opening=run.teachingHand;
      if (snapshot.hand.every((id,i)=>!id || id===opening[i])) {
        opening.forEach((id,i)=>{if (!slots[i] && !snapshot.hand[i] && recent.delete(id)) slots[i]=id;});
      }
    }
    const empty=slots.flatMap((card,i)=>!card && !snapshot.hand[i] ? [i] : []);
    if (empty.length===1 && recent.size===1) slots[empty[0]]=recent.values().next().value;
    return slots;
  }
  function draw(deal=false) {
    const foe=played?.card.enemy ? played.card : state.status==='lost' ? run.card(state,state.spent.at(-1)) : null;
    view.render({
      state:run.model(state), cards:cards(), message, foe, deal,
      roomRule:run.roomRule(state),
      practice:!!practice, stageOn, soundOn, canSkip:!practice && run.canSkip(state),
      spentCards:spentSlots.map(card=>card ? run.card(state,card) : null)
    });
  }
  function showStage(snapshot) {
    const location=run.chapter(snapshot);
    sound.setChapter(location.index);
    if (!stageOn || !titleScreen.hidden) return;
    stageRoom=id+'/'+snapshot.room;
    const events=run.summary(snapshot).roomEvents;
    const terminal=snapshot.status==='lost' || snapshot.status==='won';
    stage.show({runId:id,roomKey:stageRoom,roomEvents:terminal ? events.slice(0,-1) : events,
      weapon:snapshot.player.power,weaponVariant:run.model(snapshot).weaponVariant,reducedMotion:reducedMotion.matches,
      embers:snapshot.player.embers,room:snapshot.room,chapter:location.index,roomStep:run.roomStep(snapshot)});
  }
  function atRest() {
    showStage(state);
    if (!stageOn || !titleScreen.hidden) return;
    const ending = run.ending(state);
    if (ending) stage.play(ending,true);
  }
  function clearFeedback() {
    clearTimeout(feedbackTimer);
    played = null;
    sound.cancel();
  }
  function playSlot(slot) {
    if (!titleScreen.hidden || panel.open || state.status !== 'playing') return;
    const cardId = state.hand[slot];
    if (!cardId) return;
    const beforeRoom = state.room;
    const previousChapter = run.chapter(state);
    const result = run.play(state, cardId, !!practice);
    if (!result.event) return;
    clearFeedback();
    if (stageRoom!==id+'/'+beforeRoom) showStage(state);
    state = result.state;
    const roomChanged=beforeRoom!==state.room;
    if (roomChanged) spentSlots=Array(4).fill(null);
    else spentSlots[slot]=cardId;
    message = result.message;
    played = {card:result.card};
    if (roomChanged) {
      const next = run.chapter(state);
      const detail = 'Enter '+next.rooms[run.roomStep(state)]+'.';
      message = {...message,body:message.body+' '+detail};
    }
    recordResult();
    persist();
    draw(roomChanged);
    const terminal = ['lost','won'].includes(state.status) ? state.status : null;
    const arrival = run.chapter(state);
    const action = {...result.event, terminal,
      roomAdvance:!practice && roomChanged, chapterAdvance:!practice && previousChapter!==arrival, arrivalChapter:arrival.index};
    if (stageOn) stage.play(action);
    sound.play(action);
    feedbackTimer = setTimeout(() => {
      played = null;
      if (state.status === 'lost' || state.status === 'won') message = readyNote();
      if (state.status === 'room-complete') message = {title:'Practice complete', body:'Return to the room to play your original hand.', aside:''};
      draw();
      if (roomChanged && !terminal) atRest();
    }, Math.ceil(window.BrazierCombat.cues(action).duration*1000)+70);
  }
  function skip() {
    if (practice || !run.canSkip(state)) return;
    clearFeedback();
    state = run.skip(state);
    spentSlots=Array(4).fill(null);
    message = {title:'Passage taken', body:'The room returned to the deck. Play this room before you skip again.', aside:''};
    persist();
    draw(true);
    atRest();
    if (stageOn) stage.play({kind:'skip',weaponVariant:run.model(state).weaponVariant,power:state.player.power, health:state.player.health, embers:state.player.embers, room:state.room});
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
  function paintTitle() {
    const chapter=run.chapter(state);
    const step=run.roomStep(state);
    sound.setChapter(chapter.index);
    if (stageOn) {
      const src='./assets/arena/'+chapter.id+(step ? '-'+step : '')+'.webp';
      if (titlePlate?.getAttribute('src')!==src) {
        titlePlate=new Image();
        titlePlate.src=src;
        titlePlate.decode().catch(()=>{});
      }
    }
    const underway = entered && (state.spent.length>0 || state.room>1);
    const terminal = state.status==='won' || state.status==='lost';
    const classic = state.rulesVersion!==2;
    const place = chapter.rooms[step];
    titleScreen.querySelector('.title-enter strong').textContent = terminal ? 'Read your report' : underway || classic ? 'Continue descent' : 'Enter the crypt';
    titleScreen.querySelector('.title-new').textContent = underway || classic ? 'Start a new descent' : 'Deal a shuffled descent';
    document.querySelector('#title-status').textContent = terminal ? (state.status==='won' ? 'Dawn reached' : 'Flame extinguished')+' · '+place+' · '+run.score(state)+' / 48 cards' :
      underway || classic ? 'Room '+state.room+' · '+place+' · '+state.player.health+' HP' :
      'Carry the last flame through sixteen rooms. Clear all 48 cards to reach dawn.';
    const toggle = titleScreen.querySelector('[data-action="title-sound"]');
    toggle.textContent = soundOn ? 'Sound on' : 'Sound off';
    toggle.setAttribute('aria-pressed',String(soundOn));
  }
  function toTitle() {
    if (practice) leavePractice();
    cancelPress(); clearFeedback(); view.closePanel();
    titleScreen.hidden=false; table.hidden=true;
    message=guided && !state.spent.length && state.room===1 ? openingNote : readyNote();
    paintTitle();
    titleScreen.querySelector('.title-enter').focus({preventScroll:true});
  }
  function enterRun() {
    view.closePanel();
    if (!entered) { entered=true; persist(); }
    titleScreen.hidden=true; table.hidden=false;
    if (soundOn) sound.set(true);
    draw(); atRest();
    if (state.status==='won' || state.status==='lost') resultPanel();
    else table.querySelector('[data-slot]:enabled')?.focus({preventScroll:true});
  }
  function backButton() {
    return titleScreen.hidden ? action('menu','Camp') : action('title','Title screen');
  }
  function route() {
    const stops=el('ol','','route-list');
    const current=run.chapter(state), step=run.roomStep(state);
    for (const chapter of run.chapters) {
      const active=chapter===current;
      const item=el('li','','route-stop'+(active ? ' current' : ''));
      const heading=el('h3',chapter.name);
      heading.append(el('small',active ? 'Room '+(step+1)+' / 4' : chapter.index<current.index ? 'Cleared' : 'Ahead'));
      const places=el('p');
      chapter.rooms.forEach((name,index)=>{
        if (index) places.append(' · ');
        const place=el('span',name);
        if (active && index===step) place.setAttribute('aria-current','step');
        places.append(place);
      });
      item.append(heading,places);
      if (state.rulesVersion===2) chapter.rules?.forEach((rule,index)=>{
        if (rule) item.append(el('p',chapter.rooms[index]+' · '+rule,'route-rule'));
      });
      stops.append(item);
    }
    view.openPanel('The descent',[stops,actions(backButton())]);
  }
  function menu() {
    cancelPress();
    const buttons = [];
    if (practice) buttons.push(action('exit-practice', 'Leave Practice', 'Return to the exact hand you started with.'));
    else if (state.status === 'playing') buttons.push(action('practice', 'Practice this room', 'Rehearse this room and take back every move.'));
    buttons.push(action('guide','How to play'), action('route','Route through the crypt'), action('scores','Local scores'),
      action('toggle-stage','Combat stage',stageOn ? 'On' : 'Off'),
      action('toggle-sound','Music & effects',soundOn ? 'On' : 'Off'),
      action('new','New descent','Start a new 48-card descent at 16 HP.'), action('title','Title screen'));
    const nodes = [actions(...buttons)];
    if (!storageAvailable) nodes.unshift(paragraph('This browser cannot save to device storage. Your current descent lasts until you close the page.'));
    view.openPanel('Camp', nodes);
  }
  function guide() {
    const list = el('dl','','panel-list');
    const currentRules=state.rulesVersion===2;
    for (const [title, detail] of [
      ['The room','Play three of the four cards in any order. The fourth stays when the next room arrives. Once the deck is empty, clear every remaining card.'],
      ['♣  ♠  ★   The dead',currentRules ? 'Clubs fight with bone and rusted tools. Spades wear armour. Jokers strike for 15. Hold any card to see the damage and its particular weakness.' : 'Clubs are Rattle Packs, spades are Ash Wardens, and the two Pyre Skulls strike for 15.'],
      ['Brazier fire','You start with one ember. A surviving fight adds an ember unless you spent your flame. At two, the next fight burns up to 4 strength before your weapon is tested. '+(currentRules ? 'Hook Rakers and Censer Wraiths burn more easily. ' : '')+'A complete burn preserves your block limit.'],
      ['♦   Weapons',currentRules ? 'Equip a diamond to reset your guard. The knife can parry equal strength again. The pike sets its next limit one below the last strike. The maul blocks extra against spades. The glaive keeps a minimum limit of 6. Exceed your limit and the weapon breaks.' : 'Equip a diamond for a fresh Grave Pike. Each block sets its next limit one below the remaining enemy strength. Exceed the limit and your pike breaks.'],
      ['♥   Apothecary',currentRules ? 'Potions recover HP. Drink one between fights or weapons. Ember Cordial can also charge the brazier. Ironroot Draught can restore your guard. Dawn Elixir works even after another potion. Hold to see what your next drink will do.' : 'Recover up to the tonic’s rank in HP. Fight or equip a pike between drinks.'],
      ['Skip and Practice','Skip an untouched room once before playing another. Practice lasts for this room. Leave it to recover the same health, weapon, cards and deck.'],
      ['Controls','Tap or click to play. Hold for a preview and release to dismiss it. Use 1–4 to play a slot, or hold Space on a focused card to preview.'],
      ['The descent','Start at the Ossuary Gate with 16 of 20 health. Every four cleared rooms takes you deeper, through the Drowned Cistern and Cinder Foundry to the Chapel of Embers. Skips keep you in the same area. Clear all 48 cards to reach dawn. Each cleared card is worth one point.']
    ]) list.append(el('dt',title), el('dd',detail));
    const nodes=currentRules ? [list] : [paragraph('This descent uses the original pike and tonic rules. Start a new descent to use all four weapons and potions.'),list];
    view.openPanel('How to play', [...nodes, actions(backButton())]);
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
          ' · ' + (score.location || (score.guided ? 'Ossuary Gate' : 'Shuffled descent'))));
        list.append(item);
      }
      nodes.push(list);
    }
    view.openPanel('Local scores', [...nodes,actions(backButton())]);
  }
  function enterPractice() {
    if (practice || state.status !== 'playing') return;
    clearFeedback();
    practice = {state, message, spentSlots:spentSlots.slice()};
    message = {title:'Practice room', body:'Play this room freely. Leave Practice to take back every move.', aside:''};
    view.closePanel(); draw(); atRest();
  }
  function leavePractice() {
    if (!practice) return;
    clearFeedback();
    ({state,message,spentSlots} = practice);
    practice = null;
    view.closePanel(); draw(); atRest();
  }
  function newRun() {
    clearFeedback();
    practice = null;
    id = newId();
    guided = false;
    state = run.fresh();
    spentSlots=Array(4).fill(null);
    message = readyNote();
    entered=true; persist();
    enterRun();
  }
  function askNew() {
    if ((['lost','won'].includes(state.status) || (!state.spent.length && state.room===1)) && !practice) { newRun(); return; }
    view.openPanel('New descent?', [
      paragraph('Starting again replaces your saved descent with a fresh deck. Your recorded scores stay on this device.'),
      actions(action('close-panel','Keep descent'), action('start-new','Start new descent'))
    ]);
  }
  function resultPanel() {
    if (practice) { leavePractice(); return; }
    const won = state.status === 'won';
    if (!won && state.status!=='lost') return;
    const report=run.summary(state), last=report.last;
    const scene=el('div','','report-scene'), copy=el('div');
    const step=run.roomStep(state);
    scene.style.setProperty('--report-art','url("./assets/arena/'+report.chapter.id+(step ? '-'+step : '')+'.webp")');
    copy.append(el('small','Room '+report.room+' · '+report.chapter.rooms[step]),
      el('h3',won ? 'The fire reaches dawn' : last.name),
      el('p',won ? 'You cleared every card with '+state.player.health+' HP.' : last.rank+last.symbol+' · Final encounter'));
    const image=new Image(); image.alt=''; image.src=view.portrait(last);
    scene.append(copy,image);
    const stats=el('dl','','report-stats');
    for (const [label,value] of [['Cards played',report.cards+' / 48'],['Foes defeated',report.foes],['Burned to ash',report.burned],
      ['Damage blocked',report.blocked],['HP restored',report.healed],['Weapons broken',report.broken]]) {
      const cell=el('div'); cell.append(el('dt',label),el('dd',String(value))); stats.append(cell);
    }
    const details=[scene];
    if (!won) {
      const guard=last.breaks ? 'Your weapon broke against the strike. ' :
        last.blocked ? 'Your guard absorbed '+last.blocked+'. ' : '';
      details.push(paragraph((last.fire ? 'Brazier fire burned '+last.fire+' strength. ' : '')+guard+
        'The remaining hit dealt '+last.damage+' damage. You had '+last.healthBefore+' HP.'));
    }
    details.push(stats,actions(action('start-new','Deal a new descent'),action('scores','Local scores'),action('title','Title screen')));
    view.openPanel(won ? 'Dawn report' : 'Defeat report',details);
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
    menu, guide, route, title:toTitle, 'enter-run':enterRun, scores:showScores, practice:enterPractice, 'exit-practice':leavePractice, skip,
    'title-sound':() => {
      soundOn=!soundOn;
      sound.set(soundOn);
      write(settingsKey,{stageOn,soundOn}); paintTitle();
    },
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
      cancelPress();
      return true;
    }
  });
  function startPress(button, pointerId, x, y, startedAt) {
    cancelPress();
    const slot = Number(button.dataset.slot);
    const card = run.card(state,state.hand[slot]);
    if (!card || button.disabled || panel.open || state.status !== 'playing') return;
    press = {button, pointerId, x, y, startedAt, slot, id:card.id, held:false};
    press.timer = setTimeout(() => {
      if (!press || state.hand[slot] !== card.id) return;
      press.held = true;
      view.preview(card);
    }, holdMilliseconds);
  }
  function finishPress(releasedAt) {
    const active = press;
    cancelPress();
    if (active && !active.held && releasedAt-active.startedAt<holdMilliseconds && state.hand[active.slot] === active.id) playSlot(active.slot);
  }
  document.addEventListener('pointerdown', event => {
    const button = event.target.closest?.('[data-slot]');
    if (!button || !event.isPrimary || event.button !== 0) return;
    startPress(button,event.pointerId,event.clientX,event.clientY,event.timeStamp);
    if (press) button.setPointerCapture?.(event.pointerId);
  });
  document.addEventListener('pointermove', event => {
    if (!press || press.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX-press.x,event.clientY-press.y) > 18) {
      cancelPress();
    }
  });
  document.addEventListener('pointerup', event => {
    if (press?.pointerId === event.pointerId) finishPress(event.timeStamp);
  });
  function cancelPointer(event) {
    if (press?.pointerId === event.pointerId) cancelPress();
  }
  document.addEventListener('pointercancel', cancelPointer);
  document.addEventListener('lostpointercapture', cancelPointer);
  document.addEventListener('contextmenu', event => {
    if (event.target.closest?.('[data-slot]')) event.preventDefault();
  });
  document.addEventListener('click', event => {
    const button = event.target.closest?.('button');
    if (!button) return;
    if (button.hasAttribute('data-slot')) {
      // Physical gestures finish on pointerup. A compatibility click may arrive
      // much later on a busy WebView, including after a preview was cancelled.
      // Keyboard Enter and click-only assistive activation carry detail zero.
      if (event.detail === 0) playSlot(Number(button.dataset.slot));
    } else commands[button.dataset.action]?.();
  });
  document.addEventListener('keydown', event => {
    if (!titleScreen.hidden || panel.open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^[1-4]$/.test(event.key)) {
      event.preventDefault();
      if (!event.repeat) { cancelPress(); playSlot(Number(event.key)-1); }
    } else if (event.code === 'Space' && event.target.matches?.('[data-slot]')) {
      event.preventDefault();
      if (!event.repeat) {
        startPress(event.target,null,0,0,event.timeStamp);
        if (press) spaceSlot = press.slot;
      }
    } else if (event.key === 'Escape' && press) cancelPress();
    else if ((event.key === '?' || event.key === 'Escape') && !event.repeat) menu();
  });
  document.addEventListener('keyup', event => {
    if (event.code !== 'Space' || spaceSlot === null) return;
    event.preventDefault();
    finishPress(event.timeStamp);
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
    spentSlots=restoreSlots(state,latest.spentSlots);
    entered = true;
    message = readyNote();
    if (titleScreen.hidden) { draw(); atRest(); }
    else { view.closePanel(); paintTitle(); }
  });

  stage.setMotion(stageOn && !reducedMotion.matches);
  sound.set(soundOn, false);
  paintTitle();
  if (!window.Capacitor?.isNativePlatform?.() && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(() => {});
  }
})();
