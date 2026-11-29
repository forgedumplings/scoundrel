const GameMenu = (() => {
  const table = document.getElementById('scoundrel-card-table');
  const trigger = table.querySelector('[data-open-menu]');
  const tipsKey = 'scoundrel-web.hold-tips.v1';
  let tips = true;
  try { tips = localStorage.getItem(tipsKey) !== 'off'; } catch { /* Use the default for this visit. */ }

  const dialog = document.createElement('dialog');
  dialog.id = 'scoundrel-menu';
  dialog.className = 'game-menu-dialog';
  dialog.setAttribute('aria-labelledby','scoundrel-menu-heading');
  dialog.innerHTML = `
    <div class="menu-page-head">
      <button type="button" class="menu-back" data-menu-back aria-label="Back to menu" hidden><span aria-hidden="true">‹</span> Back</button>
      <h2 id="scoundrel-menu-heading" tabindex="-1">Menu</h2>
      <button type="button" class="menu-close" aria-label="Close menu" data-menu-close><span aria-hidden="true">×</span></button>
    </div>
    <div class="menu-page" data-menu-page="home">
      <button type="button" class="menu-primary" data-menu-play>Play</button>
      <section class="menu-home-section" aria-labelledby="menu-best-heading">
        <h3 id="menu-best-heading">Leaderboard</h3>
        <div data-best-scores></div>
      </section>
      <section class="menu-home-section" data-last-section aria-labelledby="menu-last-heading" hidden>
        <h3 id="menu-last-heading">Last game</h3>
        <div data-last-score></div>
        <button type="button" class="menu-history-link" data-menu-next="history">View plays <span aria-hidden="true">›</span></button>
      </section>
      <nav class="menu-links" aria-label="Game information">
        <button type="button" class="menu-link" data-menu-next="guide">How to play <span aria-hidden="true">›</span></button>
        <button type="button" class="menu-link" data-menu-next="scores">All scores <span aria-hidden="true">›</span></button>
      </nav>
      <h3 class="menu-section-heading">Settings</h3>
      <div class="menu-options">
        <button type="button" class="menu-setting" data-simulate aria-pressed="false" aria-labelledby="menu-sim-name" aria-describedby="menu-sim-detail">
          <span class="menu-setting-copy"><strong id="menu-sim-name">Simulate room</strong><small id="menu-sim-detail">Try this hand. Switch off to restore your real room.</small></span>
          <span class="menu-switch" aria-hidden="true"></span>
        </button>
        <button type="button" class="menu-setting" data-hold-tips aria-pressed="true" aria-labelledby="menu-tips-name" aria-describedby="menu-tips-detail">
          <span class="menu-setting-copy"><strong id="menu-tips-name">Hold tips</strong><small id="menu-tips-detail">Hold a card for its outcome or a stat for its rule.</small></span>
          <span class="menu-switch" aria-hidden="true"></span>
        </button>
        <button type="button" class="menu-setting" data-motion-toggle aria-pressed="true" aria-labelledby="menu-motion-name" aria-describedby="menu-motion-detail">
          <span class="menu-setting-copy"><strong id="menu-motion-name">Motion</strong><small id="menu-motion-detail">Animate attacks, potions and card deals.</small></span>
          <span class="menu-switch" aria-hidden="true"></span>
        </button>
      </div>
    </div>
    <div class="menu-page menu-guide" data-menu-page="guide" hidden>
      <p class="guide-intro">Survive all 48 cards. You start unarmed with 20 health.</p>
      <h3>Play a room</h3>
      <p>Tap three of the four cards in any order. The fourth stays as three new cards are dealt. When the deck runs out, clear every card on the table to win.</p>
      <dl class="guide-suits">
        <div><dt><span aria-hidden="true">♠ ♣</span> Enemies</dt><dd>Lose health equal to the enemy’s strength minus what your weapon blocks. Jacks are 11, queens 12, kings 13, aces 14 and Jokers 15. At zero health your run ends.</dd></div>
        <div><dt><span class="red-suit" aria-hidden="true">♦</span> Weapons</dt><dd>A diamond replaces your weapon. Its number is its power, the damage it can block in a fight. A fresh weapon can face any enemy.</dd></div>
        <div><dt><span class="red-suit" aria-hidden="true">♥</span> Healing</dt><dd>A heart restores its value in health, up to 20. After a heart, fight an enemy or equip a weapon before another heart can heal.</dd></div>
      </dl>
      <h3>Understand the weapon limit</h3>
      <p>After a block, only weaker enemies can be blocked next. A 6♦ against an 8 blocks six damage. You lose two health and the weapon limit becomes seven. Facing another 8 breaks it, and you take all eight damage.</p>
      <h3>Skip or practice</h3>
      <p>Skip an untouched room to shuffle it back into the deck. You can skip once between played rooms, while cards remain to draw. Use <b>Simulate room</b> in the menu to try this hand. Switch it off to return to the point where you started.</p>
      <h3>Controls</h3>
      <p>A quick tap or click plays a card. With hold tips on, press and hold to see the changes. Release to dismiss. On a keyboard, Tab between cards, Enter to play, or hold Space to preview.</p>
      <p>To finish early, choose <b>Quit run</b>. The menu keeps the result and your plays on this device. Practice plays in a simulated room stay out of the record.</p>
    </div>
    <div class="menu-page" data-menu-page="scores" hidden>
      <div data-local-scores></div>
    </div>
    <div class="menu-page" data-menu-page="history" hidden>
      <div data-last-history></div>
    </div>
    <div class="menu-page menu-quit" data-menu-page="quit" hidden>
      <p>End this run and save its result and plays on this device?</p>
      <div class="menu-quit-actions">
        <button type="button" class="menu-primary" data-menu-keep>Keep playing</button>
        <button type="button" class="menu-end-run" data-menu-quit>Quit run</button>
      </div>
    </div>`;
  table.append(dialog);
  const heading = dialog.querySelector('h2');
  const back = dialog.querySelector('[data-menu-back]');
  const tipsControl = dialog.querySelector('[data-hold-tips]');
  const pages = dialog.querySelectorAll('[data-menu-page]');
  const titles = {home:'Menu',guide:'How to play',scores:'Local high scores',history:'Last game',quit:'Quit this run?'};
  let currentPage = 'home';
  let playing = true;
  let returnFocus = trigger;
  function initialFocus(key) {
    if (key === 'home') return dialog.querySelector('[data-menu-play]');
    if (key === 'quit') return dialog.querySelector('[data-menu-keep]');
    return heading;
  }

  function refresh(game,simulating) {
    playing = simulating || game.status === 'playing';
    const label = !playing ? 'New run' : simulating ? 'Return to simulation' :
      game.spent.length || game.room > 1 ? 'Resume' : 'Play';
    dialog.querySelector('[data-menu-play]').textContent = label;
  }

  function selectPage(key) {
    if (key === 'scores') RunLedger.render(dialog.querySelector('[data-local-scores]'));
    if (key === 'home') {
      RunLedger.render(dialog.querySelector('[data-best-scores]'),{limit:3});
      const found = RunLedger.renderRecent(dialog.querySelector('[data-last-score]'),{history:false});
      dialog.querySelector('[data-last-section]').hidden = !found;
    }
    if (key === 'history') RunLedger.renderRecent(dialog.querySelector('[data-last-history]'),{history:true});
    const previous = currentPage;
    currentPage = key;
    dialog.dataset.page = key;
    heading.textContent = titles[key];
    back.hidden = key === 'home';
    for (const page of pages) {
      page.hidden = page.dataset.menuPage !== key;
      if (!page.hidden) page.scrollTop = 0;
    }
    const returning = key === 'home' && previous !== 'home';
    const focus = returning && dialog.querySelector(`[data-menu-next="${previous}"]`);
    if (dialog.open) (focus || initialFocus(key)).focus({preventScroll:!focus});
  }
  function open(key='home',origin=trigger) {
    selectPage(key);
    if (dialog.open) return;
    returnFocus = origin || trigger;
    table.setAttribute('data-menu-open','');
    RunLedger.pause('menu',true);
    table.dispatchEvent(new CustomEvent('scoundrel:menu',{detail:true}));
    dialog.showModal();
    dialog.querySelector(`[data-menu-page="${key}"]`).scrollTop = 0;
    initialFocus(key).focus({preventScroll:true});
  }
  function close() {
    if (dialog.open) dialog.close();
  }
  trigger.addEventListener('click',() => open());
  dialog.addEventListener('close',() => {
    if (dialog.open) return;
    table.removeAttribute('data-menu-open');
    RunLedger.pause('menu',false);
    table.dispatchEvent(new CustomEvent('scoundrel:menu',{detail:false}));
    (returnFocus?.isConnected && !returnFocus.disabled && !returnFocus.hidden ? returnFocus : trigger).focus({preventScroll:true});
  });
  dialog.querySelector('[data-menu-close]').addEventListener('click',close);
  dialog.querySelector('[data-menu-play]').addEventListener('click',() => {
    if (!playing) table.dispatchEvent(new CustomEvent('scoundrel:new-run'));
    returnFocus = table.querySelector('.playing-face:enabled') || trigger;
    close();
  });
  dialog.querySelector('[data-menu-keep]').addEventListener('click',close);
  dialog.querySelector('[data-menu-quit]').addEventListener('click',() => {
    if (currentPage === 'quit' && playing) table.dispatchEvent(new CustomEvent('scoundrel:quit'));
  });
  for (const link of dialog.querySelectorAll('[data-menu-next]')) {
    link.addEventListener('click',() => selectPage(link.dataset.menuNext));
  }
  back.addEventListener('click',() => selectPage('home'));
  function onBackdrop(event) {
    const bounds = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom);
  }
  let pressedBackdrop = false;
  dialog.addEventListener('pointerdown',event => { pressedBackdrop = onBackdrop(event); });
  dialog.addEventListener('click',event => {
    if (pressedBackdrop && onBackdrop(event)) close();
    pressedBackdrop = false;
  });
  function applyTips(value) {
    tips = value;
    tipsControl.setAttribute('aria-pressed',String(tips));
    table.dataset.holdTips = tips ? 'on' : 'off';
    table.dispatchEvent(new CustomEvent('scoundrel:tips',{detail:tips,bubbles:true}));
  }
  tipsControl.addEventListener('click',() => {
    applyTips(!tips);
    try { localStorage.setItem(tipsKey,tips ? 'on' : 'off'); } catch { /* Retain this visit's choice. */ }
  });
  window.addEventListener('storage',event => {
    if (event.key === null || event.key === tipsKey) applyTips(event.newValue !== 'off');
  });
  applyTips(tips);
  return {tipsEnabled:() => tips, refresh, home:() => open(),
    confirmQuit:() => { if (playing) open('quit',table.querySelector('[data-quit]')); }};
})();
