// The card ID selects both the printed fighter and its choreography.
const EnemyArt = (() => {
  const fighters = {
    '2c': ['Thorn Sneak', 'curved dagger', 'dagger'],
    '3c': ['Moss Slinger', 'sling', 'bow'],
    '4c': ['Briar Scout', 'shortbow', 'bow'],
    '5c': ['Hedge Reaver', 'hand axe', 'axe'],
    '6c': ['Reed Warden', 'forked spear', 'polearm'],
    '7c': ['Copper Fox', 'paired daggers', 'dagger'],
    '8c': ['Oakbreaker', 'knotted maul', 'impact'],
    '9c': ['Ash Ranger', 'longbow', 'bow'],
    tc: ['Boar Guard', 'boar spear', 'polearm'],
    jc: ['Jack of Thorns', 'hooked sabre', 'blade'],
    qc: ['Briar Queen', 'thorn staff', 'magic'],
    kc: ['Antler King', 'great axe', 'axe'],
    ac: ['Wild Hunt', 'leaf-bladed glaive', 'polearm'],
    '2s': ['Gutter Blade', 'stiletto', 'dagger'],
    '3s': ['Gate Watch', 'short sword', 'blade'],
    '4s': ['Tower Lookout', 'crossbow', 'bow'],
    '5s': ['Iron Bailiff', 'flanged mace', 'impact'],
    '6s': ['Pike Guard', 'pike', 'polearm'],
    '7s': ['Night Duelist', 'rapier', 'blade'],
    '8s': ['Chain Keeper', 'flail', 'impact'],
    '9s': ['Black Archer', 'recurved bow', 'bow'],
    ts: ['Helm Splitter', 'poleaxe', 'axe'],
    js: ['Jack of Blades', 'twin swords', 'blade'],
    qs: ['Raven Queen', 'raven sceptre', 'magic'],
    ks: ['Iron King', 'greatsword', 'blade'],
    as: ['Black Marshal', 'war hammer', 'impact'],
    jk1: ['Bell Jester', 'throwing knives', 'dagger'],
    jk2: ['Mirror Jester', 'crescent wand', 'magic']
  };
  const roster = new Map();
  for (const [id, [name, weapon, style]] of Object.entries(fighters)) {
    const revision = id === 'qc' || id === 'qs' ? '?v=2' : '';
    roster.set(id, { name, weapon, style, image: './assets/enemies/' + id + '.webp' + revision });
  }

  function get(card) {
    return roster.get(card.id);
  }

  function paint(face, paper, fighter) {
    face.dataset.attackStyle = fighter.style;
    face.dataset.weapon = fighter.weapon;

    const mount = document.createElement('span');
    mount.className = 'enemy-art-window';
    const portrait = document.createElement('img');
    portrait.className = 'enemy-portrait intent-pip';
    portrait.src = fighter.image;
    portrait.alt = '';
    portrait.draggable = false;
    mount.append(portrait);
    paper.append(mount);
  }

  return { get, paint };
})();
