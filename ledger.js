const RunLedger = (() => {
  const scoresKey = 'scoundrel-web.score.v1.';
  const clocksKey = 'scoundrel-web.clock.v1.';
  const recentKey = 'scoundrel-web.last-run.v1';
  const sessionScores = new Map();
  let sessionRecent;
  const pauses = new Set();
  const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
  let storage;
  let canSave = false;
  let run = null;
  let startedAt = null;
  let heartbeat;
  let pageActive = true;
  let focused = document.hasFocus();

  try { storage = window.localStorage; canSave = Boolean(storage); } catch { /* An embedded game can use session memory. */ }

  function read(key) {
    try { return JSON.parse(storage?.getItem(key) ?? 'null'); } catch { return null; }
  }

  function write(key, value) {
    if (!storage) return false;
    try { storage.setItem(key, JSON.stringify(value)); canSave = true; return true; }
    catch { canSave = false; return false; }
  }

  function validId(id) {
    return typeof id === 'string' && /^[a-z0-9-]{8,64}$/i.test(id);
  }

  function isScore(row) {
    return row && validId(row.id) && typeof row.partialTime === 'boolean' && (row.result === 'won' || row.result === 'lost') &&
      Number.isFinite(row.finishedAt) && Number.isFinite(new Date(row.finishedAt).getTime()) &&
      [row.elapsedMs, row.cardsLeft, row.health, row.attack].every(n => Number.isSafeInteger(n) && n >= 0) &&
      row.cardsLeft <= 48 && row.health <= 20 && row.attack <= 14;
  }

  function recent() {
    const saved = read(recentKey);
    if (!saved || !validId(saved.id) || !['quit','won','lost'].includes(saved.result) ||
      !Number.isFinite(new Date(saved.finishedAt).getTime()) || !Array.isArray(saved.spent) ||
      !saved.spent.every(id => Object.hasOwn(DeckGame.cards,id))) return sessionRecent;
    return sessionRecent && sessionRecent.finishedAt > saved.finishedAt ? sessionRecent : saved;
  }

  function writeClock() {
    write(clocksKey + run.id, { elapsedMs: Math.round(run.elapsedMs), partialTime: run.partialTime, skips: run.skips });
  }

  function clock() {
    const saved = read(clocksKey + run.id);
    return saved && Number.isSafeInteger(saved.elapsedMs) && saved.elapsedMs >= 0 ? saved : null;
  }

  function checkpoint() {
    if (!run || run.finished || startedAt === null) return;
    const now = performance.now();
    const elapsedMs = run.elapsedMs + Math.max(0, now - startedAt);
    // Two open copies of a run can report the same visible minutes.
    run.elapsedMs = Math.max(elapsedMs, clock()?.elapsedMs || 0);
    startedAt = now;
    writeClock();
  }

  function stopClock() {
    checkpoint();
    clearInterval(heartbeat);
    startedAt = null;
  }

  function syncClock() {
    const active = run && !run.finished && !document.hidden && pageActive && focused && !pauses.size;
    if (!active) { stopClock(); return; }
    if (startedAt !== null) return;
    run.elapsedMs = Math.max(run.elapsedMs, clock()?.elapsedMs || 0);
    startedAt = performance.now();
    // Normal tab changes flush immediately. Bound lost time if the browser is killed.
    heartbeat = setInterval(checkpoint, 10000);
  }

  function pause(reason, on) {
    if (on) pauses.add(reason);
    else pauses.delete(reason);
    syncClock();
  }

  function start(game, savedId, recovered = false) {
    stopClock();
    const resume = validId(savedId);
    const id = resume ? savedId : (globalThis.crypto?.randomUUID?.() ||
      Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
    run = { id, elapsedMs: 0, partialTime: false, finished: false, skips: [] };
    pauses.delete('simulation');
    if (resume && (isScore(sessionScores.get(id) || read(scoresKey + id)) || recent()?.id === id)) {
      run.finished = true;
      return;
    }
    const previous = resume ? clock() : null;
    run.elapsedMs = previous?.elapsedMs || 0;
    if (Array.isArray(previous?.skips)) run.skips = previous.skips;
    run.partialTime = previous ? Boolean(previous.partialTime) :
      recovered && (game.spent.length > 0 || game.room > 1);

    if (game.status !== 'playing') {
      // A clock is evidence that we tracked this run when it was still live.
      // A legacy end screen cannot supply a credible finish date or duration.
      if (previous) update(game);
      else {
        run.finished = true;
        if (!recent() && ['won','lost','quit'].includes(game.status)) {
          sessionRecent = recap({id, result:game.status, finishedAt:null, elapsedMs:null,
            cardsLeft:game.deck.length + game.hand.filter(Boolean).length,
            health:game.player.health, attack:game.player.power},game);
          write(recentKey,sessionRecent);
        }
      }
      return;
    }
    writeClock();
    syncClock();
  }

  function skipped(game) {
    if (!run || run.finished || pauses.has('simulation') || !game.skippedLast) return;
    if (run.skips.at(-1)?.room !== game.room - 1) run.skips.push({ after: game.spent.length, room: game.room - 1 });
    writeClock();
  }

  function recap(result,game) {
    const totalSkips = game.room - 1 - Math.floor((game.spent.length - game.picks) / 3);
    return { ...result, spent: game.spent.slice(), skips: run.skips.slice(),
      earlierSkips: Math.max(0, totalSkips - run.skips.length) };
  }

  function update(game) {
    if (!run || run.finished || pauses.has('simulation')) return;
    if (game.status === 'playing') { checkpoint(); return; }
    if (!['won','lost','quit'].includes(game.status)) return;
    stopClock();
    run.finished = true;
    const result = {
      id: run.id, result: game.status, finishedAt: Date.now(),
      elapsedMs: Math.round(run.elapsedMs), partialTime: run.partialTime,
      cardsLeft: game.deck.length + game.hand.filter(Boolean).length,
      health: game.player.health, attack: game.player.power
    };
    const earlier = recent();
    if (earlier?.id !== run.id) {
      // The saved game already contains the complete ordered play history.
      // Only skips need additional capture because they don't consume a card.
      sessionRecent = recap(result,game);
      write(recentKey, sessionRecent);
    }
    const key = scoresKey + run.id;
    const existing = sessionScores.get(run.id) || read(key);
    if (game.status !== 'quit' && !isScore(existing)) {
      // Each run owns a separate entry, including when two tabs finish different runs.
      sessionScores.set(run.id, result);
      if (!write(key, result)) return;
    }
    try { storage?.removeItem(clocksKey + run.id); } catch { /* The result is already recorded. */ }
  }

  function scores() {
    const rows = new Map(sessionScores);
    try {
      for (let i = 0; i < (storage?.length || 0); i++) {
        const key = storage.key(i);
        if (!key?.startsWith(scoresKey)) continue;
        const row = read(key);
        if (isScore(row) && key === scoresKey + row.id) rows.set(row.id, row);
      }
    } catch { storage = null; }
    return [...rows.values()].sort((a, b) =>
      Number(b.result === 'won') - Number(a.result === 'won') ||
      a.cardsLeft - b.cardsLeft || b.health - a.health || b.attack - a.attack ||
      Number(a.partialTime) - Number(b.partialTime) || a.elapsedMs - b.elapsedMs ||
      a.finishedAt - b.finishedAt || a.id.localeCompare(b.id));
  }

  function duration(ms) {
    const seconds = Math.floor(ms / 1000);
    const twoDigits = n => String(n).padStart(2, '0');
    if (seconds >= 3600) return Math.floor(seconds / 3600) + ':' +
      twoDigits(Math.floor(seconds / 60) % 60) + ':' + twoDigits(seconds % 60);
    return Math.floor(seconds / 60) + ':' + twoDigits(seconds % 60);
  }

  function element(tag, content, cls) {
    const node = document.createElement(tag);
    if (content !== undefined) node.textContent = content;
    if (cls) node.className = cls;
    return node;
  }

  function render(container, options = {}) {
    const limit = typeof options === 'number' ? options : options.limit;
    const rows = Number.isInteger(limit) && limit > 0 ? scores().slice(0,limit) : scores();
    container.classList.add('run-ledger');
    container.replaceChildren();
    if (!storage || !canSave) container.append(element('p', 'Device storage is unavailable. New scores last for this session.', 'ledger-note'));
    const table = element('table');
    table.setAttribute('aria-label', 'Local high scores');
    const headings = table.createTHead().insertRow();
    for (const name of ['Run & date', 'Time', 'Cards left', 'Health', 'Attack']) {
      const cell = element('th', name);
      cell.scope = 'col';
      headings.append(cell);
    }
    const body = table.createTBody();
    container.append(table);
    if (!rows.length) {
      const empty = body.insertRow().insertCell();
      empty.colSpan = headings.cells.length;
      empty.className = 'ledger-empty';
      empty.textContent = 'Finish a run to record your first score.';
      return;
    }
    for (const [index, entry] of rows.entries()) {
      const row = body.insertRow();
      const label = element('th');
      label.scope = 'row';
      label.append(element('span', '#' + (index + 1), 'ledger-rank'),
        element('span', entry.result === 'won' ? 'Cleared' : 'Fell', 'ledger-result'));
      const date = new Date(entry.finishedAt);
      const stamp = element('time', dateFormat.format(date));
      stamp.dateTime = date.toISOString();
      stamp.title = dateFormat.format(date) + ', ' + timeFormat.format(date);
      label.append(stamp);
      row.append(label);
      row.insertCell().textContent = duration(entry.elapsedMs) + (entry.partialTime ? '+' : '');
      for (const stat of [entry.cardsLeft, entry.health, entry.attack]) row.insertCell().textContent = stat;
    }
    if (limit) return;
    container.append(element('p',
      'Clears rank first, then fewer cards left, higher health, higher attack and shorter play time. Cards left includes the table.', 'ledger-note'));
    if (rows.some(row => row.partialTime)) container.append(element('p',
      'A + marks a run already in progress when timing began. When other stats match, fully timed runs rank first.', 'ledger-note'));
  }

  function renderRecent(container, {history = false} = {}) {
    container.classList.add('run-recap');
    container.replaceChildren();
    const entry = recent();
    if (!entry) return false;
    const title = { won: 'Dungeon cleared', lost: 'Out of health', quit: 'Quit' }[entry.result];
    const head = element('div', undefined, 'recap-head');
    head.append(element('strong', title));
    if (entry.finishedAt !== null) {
      const finished = new Date(entry.finishedAt);
      const stamp = element('time', dateFormat.format(finished) + ' · ' + timeFormat.format(finished));
      stamp.dateTime = finished.toISOString();
      head.append(stamp);
    } else head.append(element('span','Date unavailable','recap-date-unknown'));
    const stats = element('dl', undefined, 'recap-stats');
    const elapsed = Number.isFinite(entry.elapsedMs) ? duration(entry.elapsedMs) + (entry.partialTime ? '+' : '') : '—';
    for (const [name, val] of [['Time',elapsed],['Cards left',entry.cardsLeft],['Health',entry.health],['Attack',entry.attack]]) {
      const pair = element('div');
      pair.append(element('dt',name),element('dd',val));
      stats.append(pair);
    }
    container.append(head,stats);
    if (!history) return true;
    const list = element('ol', undefined, 'recap-plays');
    list.setAttribute('aria-label','Plays in chronological order');
    const skips = Array.isArray(entry.skips) ? entry.skips : [];
    let player = {health:20,power:0,limit:null,potion:true};
    function line(label, detail) {
      const item = element('li');
      item.append(element('strong',label),element('span',detail));
      list.append(item);
    }
    for (let n = 0; n <= entry.spent.length; n++) {
      for (const skip of skips) if (skip?.after === n) line('Room ' + skip.room + ' skipped','Four new cards dealt.');
      const card = DeckGame.cards[entry.spent[n]];
      if (!card) continue;
      const {next,blocked,healed,breaks} = DeckGame.project(player,card);
      const lostHealth = player.health - next.health;
      let detail;
      if (card.kind === 'Weapon') detail = 'Equipped ' + card.rank + ' attack';
      else if (card.kind === 'Potion') detail = healed ? 'Healed ' + healed :
        player.potion ? 'Health already full' : 'Healing blocked';
      else if (breaks) detail = 'Weapon broke · Lost ' + lostHealth + ' health';
      else if (blocked) detail = 'Blocked ' + blocked + (lostHealth ? ' · Lost ' + lostHealth + ' health' : '');
      else detail = 'Lost ' + lostHealth + ' health';
      const label = card.suit === 'joker' ? card.name : card.face + card.symbol;
      line(label,detail + ' · ' + next.health + ' HP left');
      player = next;
    }
    if (list.childElementCount) container.append(list);
    else container.append(element('p','No cards played.','ledger-note'));
    if (entry.earlierSkips) container.append(element('p',entry.earlierSkips === 1 ?
      'One additional room was skipped before move tracking began.' :
      entry.earlierSkips + ' additional rooms were skipped before move tracking began.','ledger-note'));
    return true;
  }

  document.addEventListener('visibilitychange', syncClock);
  window.addEventListener('focus', () => { focused = true; syncClock(); });
  window.addEventListener('blur', () => { focused = false; syncClock(); });
  window.addEventListener('pagehide', () => { pageActive = false; syncClock(); });
  window.addEventListener('pageshow', () => { pageActive = true; focused = document.hasFocus(); syncClock(); });
  window.addEventListener('storage', event => {
    if (run && ((event.key === scoresKey + run.id && isScore(read(event.key))) ||
      (event.key === recentKey && recent()?.id === run.id))) {
      run.finished = true;
      stopClock();
    }
  });
  return { start, update, skipped, pause, id: () => run?.id, render, renderRecent };
})();
