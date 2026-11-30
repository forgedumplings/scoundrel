const GameMenu = (() => {
  const table = document.getElementById('scoundrel-card-table');
  const trigger = table.querySelector('[data-open-menu]');
  const dialog = document.createElement('dialog');
  dialog.id = 'scoundrel-menu';
  dialog.className = 'game-menu-dialog';
  dialog.setAttribute('aria-labelledby','scoundrel-menu-heading');
  dialog.innerHTML = `
    <header class="menu-page-head">
      <button type="button" class="menu-back" data-menu-back aria-label="Back to menu" hidden><span aria-hidden="true">‹</span> Menu</button>
      <div class="menu-home-seal" aria-hidden="true"><span>♠</span></div>
      <h2 id="scoundrel-menu-heading" tabindex="-1">Scoundrel</h2>
    </header>
    <div class="menu-body">
      <section class="menu-page menu-home" data-menu-page="home">
        <div class="menu-starts">
          <button type="button" class="menu-action" data-menu-new>New Game</button>
          <button type="button" class="menu-action" data-menu-resume hidden>Resume</button>
        </div>
        <nav class="menu-links" aria-label="Game menu">
          <button type="button" data-menu-next="scores">Scores</button>
          <button type="button" data-menu-next="guide">How to play</button>
          <button type="button" data-menu-next="settings">Settings</button>
          <button type="button" data-menu-next="history" hidden>Last game</button>
        </nav>
        <button type="button" class="menu-end-link" data-menu-next="quit" hidden>Quit run</button>
      </section>
      <section class="menu-page menu-settings" data-menu-page="settings" hidden>
        <button type="button" class="menu-setting" data-sim-feature aria-pressed="true" aria-labelledby="menu-sim-name" aria-describedby="menu-sim-detail">
          <span><strong id="menu-sim-name">Practice rooms</strong><small id="menu-sim-detail">Show the Practice button on the table.</small></span><i class="menu-switch" aria-hidden="true"></i>
        </button>
        <button type="button" class="menu-setting" data-hold-tips aria-pressed="true" aria-labelledby="menu-tips-name" aria-describedby="menu-tips-detail">
          <span><strong id="menu-tips-name">Hold tips</strong><small id="menu-tips-detail">Hold a card for its outcome or a stat for its rule.</small></span><i class="menu-switch" aria-hidden="true"></i>
        </button>
        <button type="button" class="menu-setting" data-motion-toggle aria-pressed="true" aria-labelledby="menu-motion-name" aria-describedby="menu-motion-detail">
          <span><strong id="menu-motion-name">Motion</strong><small id="menu-motion-detail">Animate duels, potions and card deals.</small></span><i class="menu-switch" aria-hidden="true"></i>
        </button>
        <button type="button" class="menu-setting" data-focus-toggle aria-pressed="true" aria-labelledby="menu-focus-name" aria-describedby="menu-focus-detail">
          <span><strong id="menu-focus-name">Combat stage</strong><small id="menu-focus-detail">Keep the duelist on stage above your cards.</small></span><i class="menu-switch" aria-hidden="true"></i>
        </button>
      </section>
      <section class="menu-page menu-guide" data-menu-page="guide" hidden>
        <article><h3>Play a room</h3><p>Survive all 48 cards. You start unarmed with 20 health. Play three of the four cards in any order. The fourth stays when three new cards are dealt.</p><p>Once the deck runs out, clear the table to win.</p></article>
        <article><h3>♠ ♣ &nbsp;Enemies</h3><p>Black cards and Jokers attack. You lose health equal to their strength after your weapon’s block.</p><p>Jacks are 11, queens 12, kings 13, aces 14 and Jokers 15. At zero health, your run ends.</p></article>
        <article><h3>♦ &nbsp;Weapons</h3><p>A diamond equips a weapon. Its power is the damage it can block. A fresh weapon can block any enemy.</p><p>After each block, your weapon can only block a weaker enemy. The weapon limit shows the strongest one you can face next.</p></article>
        <article><h3>A block in action</h3><p>A 6♦ against an 8 blocks six damage. You lose two health, and your weapon limit becomes seven.</p><p>Face another 8 and the weapon breaks. You take all eight damage. Equip a new diamond to reset the limit.</p></article>
        <article><h3>♥ &nbsp;Healing</h3><p>A heart restores its value in health, up to 20. After playing one, fight an enemy or equip a weapon before another heart can heal.</p></article>
        <article><h3>Skip or practise</h3><p>Skip an untouched room to shuffle it back into the deck. You can skip once between played rooms, while cards remain to draw.</p><p>Use Practice on the table to try this room. Switch it off to return to your real hand.</p></article>
        <article><h3>Card controls</h3><p>Tap to play. With hold tips enabled, hold a card to preview the changes or a stat to read its rule. Release to dismiss.</p><p>On a keyboard, Tab between cards, Enter to play, or hold Space to preview.</p></article>
        <article><h3>Scoring a run</h3><p>Each card you play counts toward a score of 48. Clears rank first, followed by cards played, health, weapon power and active play time.</p><p>A plus beside a time means timing began mid-run. Quitting saves a recap. Only real wins and defeats enter the local leaderboard.</p></article>
      </section>
      <section class="menu-page" data-menu-page="scores" hidden><div data-local-scores></div></section>
      <section class="menu-page menu-result" data-menu-page="history" hidden>
        <div class="run-recap" data-last-history></div>
        <div class="menu-links recap-actions">
          <button type="button" data-menu-next="plays">View plays</button>
          <button type="button" data-result-new>New game</button>
        </div>
      </section>
      <section class="menu-page" data-menu-page="plays" hidden><div data-room-history></div></section>
      <section class="menu-page menu-question" data-menu-page="quit" hidden>
        <p data-quit-detail></p>
        <div><button type="button" data-menu-keep>Keep playing</button><button type="button" data-menu-quit>Quit run</button></div>
      </section>
      <section class="menu-page menu-question" data-menu-page="replace" hidden>
        <p>Your current run will be saved as Quit. Start a new deal?</p>
        <div><button type="button" data-menu-next="home">Back</button><button type="button" data-menu-replace>New Game</button></div>
      </section>
    </div>
    <nav class="menu-pager" data-menu-pager aria-label="Pages" hidden>
      <button type="button" data-page-prev aria-label="Previous page">‹</button>
      <span data-page-count aria-live="polite"></span>
      <button type="button" data-page-next aria-label="Next page">›</button>
    </nav>`;
  table.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const pages = [...dialog.querySelectorAll('[data-menu-page]')];
  const home = find('[data-menu-page="home"]');
  const pager = find('[data-menu-pager]');
  const heading = find('h2');
  const titles = {home:'Scoundrel',settings:'Settings',guide:'How to play',scores:'Scores',history:'Last game',plays:'Plays',quit:'Quit this run?',replace:'Start a new game?'};
  const guidePages = [...find('.menu-guide').children];
  let currentPage = 'home';
  let resumable = false;
  let simulation = false;
  let page = 0;
  let slices = [];
  let entries = [];
  let deferredSize = 0;
  let returnFocus = trigger;
  let lastEntry, history;

  function preference(storageKey,control,eventName) {
    let enabled = true;
    function set(on) {
      enabled = on;
      control.setAttribute('aria-pressed',String(on));
      if (eventName === 'tips') table.dataset.holdTips = on ? 'on' : 'off';
      table.dispatchEvent(new CustomEvent('scoundrel:' + eventName,{detail:on,bubbles:true}));
    }
    try { enabled = localStorage.getItem(storageKey) !== 'off'; } catch { /* Use the default for this visit. */ }
    set(enabled);
    control.addEventListener('click',() => {
      set(!enabled);
      try { localStorage.setItem(storageKey,enabled ? 'on' : 'off'); } catch { /* Retain this visit's choice. */ }
    });
    window.addEventListener('storage',event => {
      if (event.key === null || event.key === storageKey) set(event.newValue !== 'off');
    });
    return () => enabled;
  }
  const tipsEnabled = preference('scoundrel-web.hold-tips.v1',find('[data-hold-tips]'),'tips');
  const focusEnabled = preference('scoundrel-web.combat-focus.v1',find('[data-focus-toggle]'),'combat-focus');
  const simulationEnabled = preference('scoundrel-web.simulation-feature.v1',find('[data-sim-feature]'),'simulation-feature');

  function refresh(game,simulating,hasRun=Boolean(game)) {
    simulation = Boolean(simulating);
    resumable = Boolean(hasRun && game && (game.status === 'playing' || simulation));
    find('[data-menu-resume]').hidden = !resumable;
    home.querySelector('[data-menu-next="quit"]').hidden = !resumable;
  }
  function setSlice(index) {
    page = Math.max(0,Math.min(index,slices.length-1));
    const visible = new Set(slices[page]);
    for (const entry of entries) entry.hidden = !visible.has(entry);
    pager.hidden = slices.length < 2;
    if (slices.length < 2) return;
    find('[data-page-prev]').disabled = page === 0;
    find('[data-page-next]').disabled = page === slices.length - 1;
    find('[data-page-count]').textContent = (page + 1) + ' / ' + slices.length;
  }
  // Split the leaderboard at the live font and table width.
  function paginate() {
    if (!dialog.open || currentPage !== 'scores') return;
    const panel = find('[data-menu-page="' + currentPage + '"]');
    const content = panel.firstElementChild;
    entries = [...content.querySelectorAll('tbody tr')];
    for (const entry of entries) entry.hidden = false;
    pager.hidden = false;
    const rowHeight = entries.map(node => node.getBoundingClientRect().height);
    const fixedHeight = content.getBoundingClientRect().height - rowHeight.reduce((a,b) => a+b,0);
    const available = Math.max(1,panel.clientHeight - fixedHeight - 2);
    slices = [];
    let used = 0;
    for (let i=0;i<entries.length;i++) {
      if (!i || used + rowHeight[i] > available) { slices.push([]); used = 0; }
      slices[slices.length-1].push(entries[i]);
      used += rowHeight[i];
    }
    setSlice(page);
  }
  function select(key,entry) {
    const previous = currentPage;
    currentPage = key;
    page = 0;
    heading.textContent = titles[key];
    dialog.dataset.page = key;
    const back = find('[data-menu-back]');
    back.hidden = key === 'home';
    back.lastChild.textContent = key === 'plays' ? ' Result' : ' Menu';
    back.setAttribute('aria-label',key === 'plays' ? 'Back to result' : 'Back to menu');
    find('[data-page-prev]').setAttribute('aria-label',key === 'plays' ? 'Previous room' : 'Previous page');
    find('[data-page-next]').setAttribute('aria-label',key === 'plays' ? 'Next room' : 'Next page');
    pager.hidden = true;
    for (const panel of pages) panel.hidden = key !== panel.dataset.menuPage;
    if (key === 'home') {
      home.querySelector('[data-menu-next="history"]').hidden = !RunLedger.recent();
    } else if (key === 'scores') {
      RunLedger.render(find('[data-local-scores]'));
      // The guide's scoring chapter carries the permanent ranking rules.
      find('[data-local-scores]').querySelectorAll('table ~ .ledger-note').forEach(note => note.remove());
      paginate();
    } else if (key === 'history') {
      lastEntry = entry || (previous === 'plays' ? lastEntry : RunLedger.recent());
      history = RunLedger.review(lastEntry);
      RunLedger.renderResult(find('[data-last-history]'),lastEntry,history);
      find('[data-menu-next="plays"]').hidden = !lastEntry.spent.length && !lastEntry.skips?.length;
      find('[data-result-new]').hidden = resumable;
    } else if (key === 'plays') {
      entries = RunLedger.renderPlays(find('[data-room-history]'),history);
      slices = entries.map(room => [room]);
      setSlice(slices.length-1);
    } else if (key === 'guide') {
      entries = guidePages;
      slices = entries.map(article => [article]);
      setSlice(0);
    } else if (key === 'quit') {
      find('[data-quit-detail]').textContent = simulation ? 'Quit the real run behind this simulation and save its plays?' :
        'End this run and save your result and plays?';
    }
    const backTarget = key === 'home' && home.querySelector('[data-menu-next="' + previous + '"]');
    const target = backTarget && !backTarget.hidden ? backTarget : key === 'home' ?
      find(resumable ? '[data-menu-resume]' : '[data-menu-new]') : heading;
    target.focus({preventScroll:true});
  }
  function open(key='home',entry) {
    if (!dialog.open) {
      table.setAttribute('data-menu-open','');
      RunLedger.pause('menu',true);
      table.dispatchEvent(new CustomEvent('scoundrel:menu',{detail:true}));
      dialog.showModal();
    }
    select(key,entry);
  }
  function returnToTable() {
    if (!resumable) return;
    returnFocus = table.querySelector('.playing-face:enabled') || trigger;
    dialog.close();
  }
  function newGame() {
    table.dispatchEvent(new CustomEvent('scoundrel:new-run'));
    returnToTable();
  }
  trigger.addEventListener('click',() => open());
  find('[data-menu-new]').addEventListener('click',() => resumable ? select('replace') : newGame());
  find('[data-result-new]').addEventListener('click',newGame);
  find('[data-menu-replace]').addEventListener('click',newGame);
  find('[data-menu-resume]').addEventListener('click',returnToTable);
  find('[data-menu-keep]').addEventListener('click',returnToTable);
  find('[data-menu-quit]').addEventListener('click',() => {
    if (resumable) table.dispatchEvent(new CustomEvent('scoundrel:quit'));
  });
  for (const link of dialog.querySelectorAll('[data-menu-next]')) {
    link.addEventListener('click',() => select(link.dataset.menuNext));
  }
  const back = () => select(currentPage === 'plays' ? 'history' : 'home');
  find('[data-menu-back]').addEventListener('click',back);
  find('[data-page-prev]').addEventListener('click',() => setSlice(page-1));
  find('[data-page-next]').addEventListener('click',() => setSlice(page+1));
  dialog.addEventListener('cancel',event => {
    event.preventDefault();
    if (currentPage !== 'home') back();
    else returnToTable();
  });
  dialog.addEventListener('close',() => {
    if (dialog.open) return;
    table.removeAttribute('data-menu-open');
    RunLedger.pause('menu',false);
    table.dispatchEvent(new CustomEvent('scoundrel:menu',{detail:false}));
    (returnFocus?.isConnected ? returnFocus : trigger).focus({preventScroll:true});
  });
  window.addEventListener('resize',() => {
    cancelAnimationFrame(deferredSize);
    deferredSize = requestAnimationFrame(paginate);
  });
  return {tipsEnabled,simulationEnabled,focusEnabled,refresh,home:() => open(),result:entry => open('history',entry),
    confirmQuit:() => { if (resumable) open('quit'); }};
})();
