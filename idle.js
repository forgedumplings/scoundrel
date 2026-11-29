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
  let pose = null;
  let hovered = null;
  let timer;

  function stop() {
    clearTimeout(timer);
    const previous = pose;
    pose = null;
    current?.removeAttribute('data-idling');
    current = null;
    previous?.cancel();
  }

  function canAct() {
    return !document.hidden && !table.hasAttribute('data-menu-open') && table.dataset.cardMotion === 'full' &&
      !effects.childElementCount && !pressedPointers.size && !heldKeys.size;
  }

  function schedule(delay = 4300 + Math.random() * 3200) {
    stop();
    if (canAct()) timer = setTimeout(next, delay);
  }

  function next() {
    if (!canAct()) return;
    const cards = [...room.querySelectorAll('.playing-face:enabled')]
      .filter(face => face !== hovered);
    if (!cards.length) return;

    // Give every face a turn before returning to one that has already moved.
    const oldest = Math.min(...cards.map(face => lastTurn.get(face) || 0));
    const waiting = cards.filter(face => (lastTurn.get(face) || 0) === oldest);
    current = waiting[Math.floor(Math.random() * waiting.length)];
    lastTurn.set(current, ++turn);
    current.setAttribute('data-idling', '');

    const face = current;
    const mount = face.querySelector('.enemy-art-window');
    if (mount) {
      pose = FighterRig.animate(mount,face.dataset.card,'idle',1100);
    } else {
      const cue = face.querySelector('.idle-item-cue');
      pose = cue?.getAnimations()[0];
    }
    const rest = (cards.length === 1 ? 11500 : 7600) + Math.random() * 5300;
    function finish() {
      if (current === face) schedule(rest);
    }
    if (pose) pose.finished.then(finish, finish);
    else timer = setTimeout(finish, 1150);
  }

  // Every new action or room interrupts the idle pose before the browser paints.
  const observer = new MutationObserver(() => schedule());
  observer.observe(effects, {childList: true});
  observer.observe(room, {childList: true});
  observer.observe(table, {attributes: true, attributeFilter: ['data-card-motion', 'data-simulating', 'data-menu-open']});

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
