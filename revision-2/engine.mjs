export const CROSSINGS = Object.freeze([
  'The Narrows',
  'Widow’s Sound',
  'The Salt Graves',
  'Bellwater',
  'The Undertow',
  'Last Light'
]);

function card(title, type, description, values) {
  return Object.freeze({ title, type, description, ebb: 0, flood: 0, brace: 0, hull: 0, ...values });
}

export const CATALOG = Object.freeze({
  eel: card('Bell Eel', 'hazard', 'Its silver lure tolls below the waterline.', { ebb: 2, flood: 5 }),
  oar: card('Iron Oar', 'gear', 'Wedge the iron blade against the gunwale.', { brace: 3 }),
  patch: card('Pitch & Tow', 'supply', 'Pack the seam with tarred hemp.', { hull: 3 }),
  diver: card('Wreck Diver', 'hazard', 'At low water its boots can reach the bottom.', { ebb: 4, flood: 2 }),
  anchor: card('Kedge Anchor', 'gear', 'Hook the seabed and hold the skiff steady.', { brace: 4 }),
  tonic: card('Shipwright’s Tonic', 'supply', 'A bottle of black resin for a splitting keel.', { hull: 4 }),
  wraith: card('Salt Wraith', 'hazard', 'The rising water lends the drowned a body.', { ebb: 3, flood: 6 }),
  bell: card('Tide Bell', 'relic', 'One note tightens the stays and closes a seam.', { brace: 2, hull: 1 }),
  leviathan: card('Leviathan', 'hazard', 'The skiff just clears its ridged back at high tide.', {
    ebb: 7,
    flood: 4
  })
});

const MAX_HULL = 12;
const MAX_BRACE = 6;
const LAST_PLAY = CROSSINGS.length * 3;

function voyageSeed(seed) {
  if (seed === undefined) return Math.floor(Math.random() * 0x100000000);
  if (Number.isFinite(seed)) return seed >>> 0;
  // Text seeds make named voyages repeatable as well.
  let n = 2166136261;
  for (const c of String(seed)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}

function buildDeck(seed, firstVoyage) {
  let randomState = seed;
  function random() {
    let x = (randomState = (randomState + 0x6d2b79f5) >>> 0);
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 0x100000000;
  }
  function shuffled(cards) {
    const result = cards.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  const hazards = shuffled(['eel', 'eel', 'eel', 'diver', 'diver', 'diver', 'wraith', 'wraith', 'wraith']);
  const support = shuffled(['oar', 'oar', 'anchor', 'anchor', 'patch', 'patch', 'tonic', 'bell']);
  const take = (pool, predicate) => pool.splice(pool.findIndex(predicate), 1)[0];
  let dealt;
  if (firstVoyage) {
    dealt = ['eel', 'oar', 'patch', 'diver'];
    for (const art of dealt) take(CATALOG[art].type === 'hazard' ? hazards : support, (id) => id === art);
  } else {
    const a = hazards.pop();
    dealt = shuffled([
      a,
      take(hazards, (id) => id !== a),
      take(support, (id) => CATALOG[id].type === 'gear'),
      take(support, (id) => CATALOG[id].type === 'supply')
    ]);
  }
  // Every refill brings both a threat and a resource. One of the middle
  // crossings is a quieter stretch. The two great backs crest late.
  const quietCrossing = 1 + Math.floor(random() * 3);
  for (let crossing = 1; crossing < CROSSINGS.length; crossing++) {
    const threatCount = crossing === quietCrossing ? 1 : 2;
    const next = [];
    if (crossing >= 4) next.push('leviathan');
    while (next.length < threatCount) next.push(hazards.pop());
    while (next.length < 3) next.push(support.pop());
    dealt.push(...shuffled(next));
  }
  return dealt.map((art, i) => ({ uid: seed.toString(36) + '-' + i.toString(36), art }));
}

export function newVoyage({ seed, firstVoyage = false } = {}) {
  seed = voyageSeed(seed);
  firstVoyage = Boolean(firstVoyage);
  const deck = buildDeck(seed, firstVoyage);
  return {
    version: 2,
    seed,
    firstVoyage,
    status: 'sailing',
    crossing: 0,
    played: 0,
    tide: 'ebb',
    hull: MAX_HULL,
    brace: 0,
    hand: deck.slice(0, 4),
    deck: deck.slice(4),
    log: []
  };
}

export function inspectCard(state, uid) {
  if (state.status !== 'sailing') return null;
  const instance = state.hand.find((c) => c.uid === uid);
  if (!instance) return null;
  const { art } = instance;
  const design = CATALOG[art];
  const threat = design.type === 'hazard' ? design[state.tide] : 0;
  const blocked = Math.min(state.brace, threat);
  const hullAfter = Math.max(0, Math.min(MAX_HULL, state.hull + design.hull - (threat - blocked)));
  const braceAfter = Math.min(MAX_BRACE, state.brace + design.brace - blocked);
  const hullDelta = hullAfter - state.hull,
    braceDelta = braceAfter - state.brace;
  let summary;
  if (design.type === 'hazard') {
    const lost = threat - blocked;
    summary = lost
      ? (blocked ? 'Block ' + blocked + ' · ' : '') + 'Lose ' + -hullDelta + ' hull'
      : 'Block all ' + threat;
    if (!hullAfter) summary += ' · Skiff sinks';
  } else {
    const gains = [];
    if (hullDelta) gains.push('+' + hullDelta + ' hull');
    if (braceDelta) gains.push('+' + braceDelta + ' brace');
    summary =
      gains.join(' · ') ||
      (design.type === 'gear'
        ? 'Brace full'
        : design.type === 'supply'
          ? 'Hull full'
          : 'Hull and brace full');
  }
  return {
    uid,
    art,
    title: design.title,
    type: design.type,
    tide: state.tide,
    threat,
    blocked,
    hullDelta,
    braceDelta,
    hullAfter,
    braceAfter,
    nextTide: state.tide === 'ebb' ? 'flood' : 'ebb',
    summary
  };
}

export function playCard(state, uid) {
  const action = inspectCard(state, uid);
  if (!action) return { state, event: null };
  const played = state.played + 1;
  const status = action.hullAfter === 0 ? 'lost' : played === LAST_PLAY ? 'won' : 'sailing';
  const advanced = played % 3 === 0 && status === 'sailing';
  const remaining = state.hand.filter((c) => c.uid !== uid);
  const hand = advanced ? remaining.concat(state.deck.slice(0, 3)) : remaining;
  let message = action.title + ' · ' + action.summary;
  if (advanced) message += ' · Entering ' + CROSSINGS[state.crossing + 1];
  if (status === 'won') message += ' · Last Light reached';
  const event = { ...action, crossing: state.crossing, played, advanced, status, message };
  return {
    state: {
      ...state,
      played,
      status,
      crossing: state.crossing + Number(advanced),
      tide: action.nextTide,
      hull: action.hullAfter,
      brace: action.braceAfter,
      hand,
      deck: advanced ? state.deck.slice(3) : state.deck,
      log: [...state.log, event]
    },
    event
  };
}

// The seed and at most 18 choices reproduce every card, stat and log line.
// Replay also rejects an impossible hand or a tampered past event in a save.
export function isValidSave(value) {
  if (
    !value ||
    value.version !== 2 ||
    !Number.isInteger(value.seed) ||
    value.seed < 0 ||
    value.seed > 0xffffffff ||
    typeof value.firstVoyage !== 'boolean' ||
    !Array.isArray(value.log) ||
    value.log.length > LAST_PLAY ||
    value.log.length !== value.played ||
    !Array.isArray(value.hand) ||
    !Array.isArray(value.deck)
  )
    return false;
  let expected = newVoyage(value);
  for (const entry of value.log) {
    if (!entry || typeof entry.uid !== 'string') return false;
    const { state, event } = playCard(expected, entry.uid);
    if (!event || Object.keys(event).some((key) => entry[key] !== event[key])) return false;
    expected = state;
  }
  for (const key of ['status', 'played', 'crossing', 'tide', 'hull', 'brace']) {
    if (value[key] !== expected[key]) return false;
  }
  function cardsMatch(cards, originals) {
    return (
      cards.length === originals.length &&
      originals.every((c, i) => cards[i]?.uid === c.uid && cards[i]?.art === c.art)
    );
  }
  return cardsMatch(value.hand, expected.hand) && cardsMatch(value.deck, expected.deck);
}
