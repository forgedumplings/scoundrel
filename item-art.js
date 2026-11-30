// Both series have ten illustrations. Count their places in the series so
// the ace's jump from 10 to 14 still fits the same window as a heart jack.
const ItemArt = (() => {
  const names = {
    diamond: ['Needle', 'Bodkin', 'Dirk', 'Dagger', 'Short sword', 'Rapier',
      'Sabre', 'Arming sword', 'Longsword', 'Greatsword'],
    heart: ['Dewdrop', 'Ampoule', 'Tonic vial', 'Herb cordial', 'Rose flask',
      'Healing draught', 'Ruby phial', 'Apothecary flask', 'Grand elixir', 'Heart of Life']
  };
  const items = new Map();
  const weapons = new Map();
  // Centre each bubble in the painted liquid, relative to the scaled item square.
  const liquid = [[50,66],[49,85],[49,73],[40,80],[60,80],[43,84],[51,74],[52,79],[63,68],[50,68]];
  const grips = [[.261,.715],[.27,.68],[.22,.76],[.24,.73],[.19,.79],
    [.16,.82],[.17,.81],[.21,.76],[.18,.78],[.22,.76]];
  for (const card of Object.values(DeckGame.cards)) {
    const series = names[card.suit];
    if (!series) continue;
    const step = Math.min(card.rank - 2, series.length - 1);
    const item = {
      name: series[step],
      image: './assets/items/' + card.id + '.webp',
      scale: (46 + 6 * step) / 100
    };
    items.set(card.id, item);
    if (card.kind === 'Weapon') {
      item.grip = grips[step];
      weapons.set(card.rank, item);
    }
  }

  function get(card) {
    return items.get(card.id);
  }
  function weapon(power) {
    return weapons.get(power);
  }

  function paint(face, paper, card, item) {
    face.dataset.itemKind = card.suit;
    face.style.setProperty('--item-scale', item.scale);
    const mount = document.createElement('span');
    mount.className = 'item-art-window';
    const portrait = document.createElement('img');
    portrait.className = 'item-portrait';
    portrait.src = item.image;
    portrait.alt = '';
    portrait.draggable = false;
    const cue = document.createElement('span');
    cue.className = 'idle-item-cue';
    const field = document.createElement('span');
    field.className = 'idle-item-field';
    if (card.suit === 'diamond') {
      cue.style.setProperty('--item-silhouette', 'url("' + item.image + '")');
    } else {
      const [x,y] = liquid[card.rank - 2];
      field.style.setProperty('--bubble-x', x + '%');
      field.style.setProperty('--bubble-y', y + '%');
      field.style.setProperty('--bubble-rise', card.rank === 3 ? '6%' : '9%');
    }
    field.append(cue);
    mount.append(portrait,field);
    paper.append(mount);
  }

  return { get, weapon, paint };
})();
