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
    if (card.kind === 'Weapon') weapons.set(card.rank, item);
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
    mount.append(portrait);
    paper.append(mount);
  }

  return { get, weapon, paint };
})();
