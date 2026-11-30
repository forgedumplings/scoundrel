(() => {
  const table = document.getElementById('scoundrel-card-table');
  if (!table) return;

  const rules = {
    health: 'Unblocked damage costs you health. At 0 you lose. Hearts can heal you up to 20.',
    power: 'You’re unarmed. Equip a diamond to block up to its value in damage each fight.',
    limit: 'Equip a diamond to start with a limit of Any. After a block, the next enemy must be weaker.',
    potion: 'A heart restores its value in health, up to 20.',
    room: 'Choose three cards in any order. The fourth stays for the next room. In the last room, play every card.',
    deck: 'Cards left to draw. When the deck is empty, clear the table to win.'
  };
  const labels = { health: 'Health', power: 'Weapon power', limit: 'Weapon limit', potion: 'Healing', room: 'Room', deck: 'Cards in deck' };
  const targets = new Map();
  let press = null;

  // Keep each explanation in the accessible description even when its visual copy is closed.
  for (const [key, rule] of Object.entries(rules)) {
    const selector = key === 'room' ? '[data-room]' : key === 'deck' ? '.deck-read' : `[data-stat="${key}"]`;
    const target = table.querySelector(selector);
    if (!target) continue;
    const tip = document.createElement('div');
    tip.className = 'stat-help-tip';
    tip.hidden = true;
    tip.setAttribute('role', 'tooltip');
    const title = document.createElement('strong');
    title.textContent = labels[key];
    const detail = document.createElement('span');
    detail.id = `scoundrel-rule-${key}`;
    detail.textContent = rule;
    tip.append(title, detail);
    table.append(tip);

    targets.set(target, {key, tip, detail});
  }

  function currentRule(target, key) {
    const value = target.querySelector('.stat-value')?.textContent;
    if (key === 'limit' && value === 'Any') {
      return 'Any enemy can be your first fight with this weapon. Block a 7, for example, and your next limit is 6.';
    }
    if (key === 'limit' && Number(value) > 0) {
      return `Your weapon can block enemies worth ${value} or less. A stronger enemy breaks it and deals full damage. Equip a diamond to reset the limit.`;
    }
    if (key === 'power' && Number(value) > 0) {
      return `Your weapon blocks up to ${value} damage per fight within its limit. You lose health for the rest.`;
    }
    if (key === 'potion' && value === 'Blocked') {
      const full = target.querySelector('.stat-note')?.textContent === 'Health is full';
      return full
        ? 'You already have 20 health. A heart played now is used up and restores 0.'
        : 'Your last card was a heart. Fight an enemy or equip a diamond before playing another heart to heal.';
    }
    return rules[key];
  }

  function refreshDetails() {
    for (const [target, {key, detail}] of targets) {
      const rule = currentRule(target, key);
      if (detail.textContent !== rule) detail.textContent = rule;
    }
  }
  refreshDetails();
  const stats = table.querySelector('.stat-rail');
  if (stats) new MutationObserver(refreshDetails).observe(stats, {subtree: true, childList: true});

  function show() {
    const {target} = press;
    const {tip} = targets.get(target);
    tip.hidden = false;
    target.classList.add('showing-stat-help');
    const anchor = target.getBoundingClientRect();
    const bounds = table.getBoundingClientRect();
    const width = tip.offsetWidth;
    const height = tip.offsetHeight;
    const left = anchor.left - bounds.left + (anchor.width - width) / 2;
    const ceiling = Math.max(0, -bounds.top) + 7;
    const floor = Math.min(bounds.height, window.innerHeight - bounds.top) - 7;
    const above = anchor.top - bounds.top - height - 8;
    const below = anchor.bottom - bounds.top + 8;
    tip.style.left = `${Math.max(7, Math.min(left, bounds.width - width - 7))}px`;
    tip.style.top = `${Math.max(ceiling, Math.min(above >= ceiling ? above : below, floor - height))}px`;
  }

  function dismiss() {
    if (!press) return;
    const {target, timer} = press;
    press = null;
    clearTimeout(timer);
    target.classList.remove('showing-stat-help');
    targets.get(target).tip.hidden = true;
  }

  function start(target, input) {
    if (table.dataset.holdTips === 'off' || table.hasAttribute('data-menu-open')) return;
    dismiss();
    press = {target, ...input, timer: setTimeout(show, 400)};
  }

  function applyTips() {
    dismiss();
    const enabled = table.dataset.holdTips !== 'off';
    for (const [target, {key, detail}] of targets) {
      if (enabled) {
        target.dataset.helpKey = key;
        target.tabIndex = 0;
        target.setAttribute('role', 'button');
        target.setAttribute('aria-describedby', detail.id);
      } else {
        target.removeAttribute('data-help-key');
        target.removeAttribute('tabindex');
        target.removeAttribute('role');
        target.removeAttribute('aria-describedby');
      }
    }
  }
  applyTips();
  table.addEventListener('scoundrel:tips',applyTips);
  table.addEventListener('scoundrel:menu',dismiss);

  table.addEventListener('pointerdown', event => {
    const target = event.target.closest('[data-help-key]');
    if (targets.has(target) && event.isPrimary && event.button === 0) {
      start(target, {pointerId: event.pointerId, x: event.clientX, y: event.clientY});
    }
  });
  document.addEventListener('pointerdown', dismiss, true);
  document.addEventListener('pointermove', event => {
    if (press?.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) dismiss();
  });
  for (const type of ['pointerup', 'pointercancel']) {
    document.addEventListener(type, event => { if (press?.pointerId === event.pointerId) dismiss(); });
  }
  table.addEventListener('contextmenu', event => {
    if (event.target.closest('[data-help-key]')) event.preventDefault();
  });
  table.addEventListener('keydown', event => {
    if (!event.target.hasAttribute('data-help-key') || ![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) start(event.target, {key: event.key});
  });
  document.addEventListener('keyup', event => {
    if (press?.key === event.key) { event.preventDefault(); dismiss(); }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') dismiss(); });
  table.addEventListener('focusout', event => { if (press?.target === event.target) dismiss(); });
  window.addEventListener('blur', dismiss);
  window.addEventListener('resize', dismiss);
  window.addEventListener('scroll', dismiss, {capture: true, passive: true});
  document.addEventListener('visibilitychange', () => { if (document.hidden) dismiss(); });
})();
