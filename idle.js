(() => {
  const table = document.getElementById('scoundrel-card-table');
  const room = table?.querySelector('.room-cards');
  const effects = table?.querySelector('.fx-layer');
  if (!room || !effects) return;

  const lastTurn = new WeakMap();
  const pressedPointers = new Set();
  const heldKeys = new Set();
  let turn = 0;
  let current = null;
  let hovered = null;
  let timer;

  function stop() {
    clearTimeout(timer);
    current?.removeAttribute('data-idling');
    current = null;
  }

  function canAct() {
    return !document.hidden && table.dataset.cardMotion === 'full' &&
      !effects.childElementCount && !pressedPointers.size && !heldKeys.size;
  }

  function schedule(delay = 720) {
    stop();
    if (canAct()) timer = setTimeout(next, delay);
  }

  function next() {
    if (!canAct()) return;
    const enemies = [...room.querySelectorAll('.playing-face[data-threat]:enabled')]
      .filter(face => face !== hovered);
    if (!enemies.length) return;

    // Give every face a turn before returning to one that has already moved.
    const oldest = Math.min(...enemies.map(face => lastTurn.get(face) || 0));
    const waiting = enemies.filter(face => (lastTurn.get(face) || 0) === oldest);
    current = waiting[Math.floor(Math.random() * waiting.length)];
    lastTurn.set(current, ++turn);
    current.setAttribute('data-idling', '');

    // Use the actual CSS animation's lifetime, including user style overrides.
    const motion = current.querySelector('.intent-pip')?.getAnimations?.()
      ?.find(animation => animation.animationName === 'scoundrel-enemy-readies');
    const face = current;
    const rest = (enemies.length === 1 ? 3100 : 1000) + Math.random() * 1150;
    function finish() {
      if (current === face) schedule(rest);
    }
    if (motion) motion.finished.then(finish, finish);
    else timer = setTimeout(finish, 1250);
  }

  // Every new action or room interrupts the idle pose before the browser paints.
  const observer = new MutationObserver(() => schedule());
  observer.observe(effects, {childList: true});
  observer.observe(room, {childList: true});
  observer.observe(table, {attributes: true, attributeFilter: ['data-card-motion', 'data-simulating']});

  function hoveredCard(target) {
    return target instanceof Element ? target.closest('.playing-face') : null;
  }
  function updateHover(face) {
    if (face === hovered) return;
    hovered = face;
    if (!current || current === hovered) schedule();
  }
  room.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    updateHover(hoveredCard(event.target));
  });
  room.addEventListener('pointerout', event => {
    if (event.pointerType === 'touch') return;
    updateHover(hoveredCard(event.relatedTarget));
  });
  table.addEventListener('pointerdown', event => {
    pressedPointers.add(event.pointerId);
    stop();
  }, true);
  function releasePointer(event) {
    if (pressedPointers.delete(event.pointerId)) schedule();
  }
  window.addEventListener('pointerup', releasePointer, true);
  window.addEventListener('pointercancel', releasePointer, true);
  table.addEventListener('keydown', event => {
    if (event.key === ' ' || event.key === 'Enter') {
      heldKeys.add(event.key);
      stop();
    }
  }, true);
  window.addEventListener('keyup', event => {
    if (heldKeys.delete(event.key)) schedule();
  }, true);
  function resetInput() {
    pressedPointers.clear();
    heldKeys.clear();
    hovered = null;
    schedule();
  }
  window.addEventListener('blur', resetInput);
  document.addEventListener('visibilitychange', resetInput);
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', () => schedule());
  schedule();
})();
