(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const table = byId('table');
  const panel = byId('panel');
  const previewBox = byId('preview');
  const suitNames = {heart:'hearts', diamond:'diamonds', club:'clubs', spade:'spades'};
  const faces = {11:'J', 12:'Q', 13:'K', 14:'A', 15:'Joker'};
  const face = card => card.face ?? faces[card.rank] ?? card.rank;
  const originalPortrait = {rattle:'club',warden:'spade',pyre:'joker',pike:'diamond',tonic:'heart'};
  const portrait = card => './assets/cards/' + (originalPortrait[card.variant] || card.variant || card.suit) + '.webp';

  function span(className) {
    const element = document.createElement('span');
    element.className = className;
    return element;
  }

  function buildCard(button) {
    const rank = span('rank');
    const value = span('value');
    const suit = document.createElement('i');
    rank.append(value,suit);
    const art = span('art');
    const image = new Image();
    image.alt = '';
    image.draggable = false;
    art.append(image);
    const copy = span('card-copy');
    const name = span('card-name');
    const effect = span('effect');
    copy.append(name,effect);
    const empty = span('empty-mark');
    const mark = document.createElement('i');
    mark.textContent = '◇';
    empty.append(mark, 'Cleared');
    button.append(rank,art,copy,empty);
    return {button,value,suit,image,name,effect};
  }
  const slots = Array.from(document.querySelectorAll('button[data-slot]'),buildCard);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');

  function dealCard(slot, idx) {
    if (reducedMotion.matches || !slot.button.offsetWidth) return;
    const button=slot.button;
    slot.ghost?.remove();
    const ghost=document.createElement('div');
    ghost.className=button.className+' departing-card';
    ghost.dataset.suit=button.dataset.suit || '';
    ghost.setAttribute('aria-hidden','true');
    ghost.style.left=button.offsetLeft+'px';
    ghost.style.top=button.offsetTop+'px';
    ghost.style.width=button.offsetWidth+'px';
    ghost.style.height=button.offsetHeight+'px';
    for (const child of button.children) ghost.append(child.cloneNode(true));
    button.parentNode.append(ghost);
    slot.ghost=ghost;
    const delay=idx*22;
    const exit=ghost.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-9px) rotate(-2deg)'}],
      {duration:180,delay,easing:'ease-in',fill:'both'});
    exit.onfinish=()=>{
      ghost.remove();
      if (slot.ghost===ghost) slot.ghost=null;
    };
    for (const face of [slot.image,slot.name.parentNode]) {
      face.animate([{opacity:.45,transform:'translateY(6px)'},{opacity:1,transform:'none'}],
        {duration:210,delay,easing:'ease-out',fill:'backwards'});
    }
  }
  function renderCard(slot, current, spent, inPlay, deal, idx) {
    const card = current || spent;
    const button = slot.button;
    if (deal && current && button.dataset.id!==current.id) dealCard(slot,idx);
    button.disabled = !current || !inPlay;
    button.classList.toggle('is-empty', !card);
    button.classList.toggle('is-spent', !!spent && !current);
    if (!card) {
      delete button.dataset.suit;
      delete button.dataset.id;
      button.setAttribute('aria-label','Cleared card slot');
      return;
    }
    if (slot.image.getAttribute('src') !== portrait(card)) slot.image.src = portrait(card);
    button.dataset.suit = card.suit;
    button.dataset.id = card.id;
    slot.value.textContent = face(card);
    slot.suit.textContent = card.symbol;
    slot.name.textContent = card.name;
    slot.effect.textContent = spent && !current ? 'Played' : card.effect;
    const spokenRank = card.suit === 'joker' ? 'Joker' : face(card) + ' of ' + suitNames[card.suit];
    button.setAttribute('aria-label', [spokenRank,card.name,slot.effect.textContent].join('. '));
  }

  function render(model) {
    const {state:s, foe, message} = model;
    const playing = s.status === 'playing';
    table.dataset.stage = model.stageOn ? 'on' : 'off';
    table.dataset.practice = model.practice ? 'on' : 'off';
    byId('room').textContent = 'Room ' + String(s.room).padStart(2,'0');
    byId('vitals').textContent = s.health + ' / 20 HP';
    byId('health-fill').style.width = (s.health * 5) + '%';
    byId('brazier-meter').classList.toggle('ready',s.embers === 2);
    byId('brazier-meter').setAttribute('aria-label','Brazier charge ' + s.embers + ' of 2' + (s.embers === 2 ? ', fire ready' : ''));
    document.querySelectorAll('.pips i').forEach((pip,i) => pip.classList.toggle('lit',i < s.embers));
    byId('embers').textContent = s.embers === 2 ? 'Ready' : s.embers + ' / 2';
    byId('foe-tag').hidden = !foe;
    if (foe) {
      byId('foe').textContent = foe.name;
      byId('threat').textContent = face(foe) + foe.symbol;
    }
    byId('cue-title').textContent = message.title;
    byId('cue-body').textContent = message.body;
    byId('cue-aside').textContent = message.aside || '';
    byId('weapon').textContent = s.power ? (faces[s.power] ?? s.power) + '♦ ' + s.weaponName : 'Unarmed';
    byId('limit').textContent = s.power ? (s.limit ?? 'Any') : '—';
    byId('deck').textContent = s.remaining;
    byId('hand-title').textContent = model.practice ? 'Practice room' : s.chapter.rooms[s.roomStep];
    byId('hand-title').title = s.chapter.name + ' · ' + (s.roomStep + 1) + ' of 4';
    byId('room-rule').hidden = !model.roomRule;
    byId('room-rule').textContent = model.roomRule || '';
    table.querySelector('.hand-foot .hint').hidden=!!model.roomRule;
    table.dataset.chapter = s.chapter.id;
    const available = model.cards.filter(Boolean).length;
    const plays = playing ? Math.min(available,s.remaining ? 3-s.picks : available) : 0;
    byId('plays').textContent = plays + (plays === 1 ? ' play left' : ' plays left');
    table.querySelector('[data-action="skip"]').disabled = !model.canSkip || !playing;
    table.querySelector('[data-action="exit-practice"]').hidden = !model.practice;
    const result = table.querySelector('[data-action="result"]');
    result.hidden = playing;
    result.textContent = model.practice ? 'Practice result' : s.status==='lost' ? 'Defeat report' : 'Dawn report';
    slots.forEach((slot,i) => renderCard(slot,model.cards[i],model.spentCards[i],playing,model.deal,i));
  }

  function preview(card) {
    previewBox.hidden = !card;
    if (!card) return;
    byId('preview-art').src = portrait(card);
    byId('preview-rank').textContent = face(card) + card.symbol;
    byId('preview-name').textContent = card.name;
    const rules=card.description || card.effect;
    byId('preview-rule').textContent = card.trait && !rules.includes(card.trait) ? rules+' '+card.trait : rules;
  }

  function openPanel(title,nodes) {
    preview(null);
    byId('panel-title').textContent = title;
    byId('panel-content').replaceChildren(...(Array.isArray(nodes) ? nodes : [nodes]));
    if (!panel.open) panel.showModal();
    else panel.querySelector('[data-action="close-panel"]').focus({preventScroll:true});
    panel.scrollTop = 0;
  }
  function closePanel() { if (panel.open) panel.close(); }
  panel.addEventListener('click',event => {
    if (event.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closePanel();
  });
  window.BrazierView = {render,preview,portrait,openPanel,closePanel};
})();
