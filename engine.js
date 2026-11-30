const DeckGame = (() => {
  const cards = Object.create(null);
  const suits = [
    ['c', 'club', '♣', 'Enemy', 'Masked enemy'],
    ['s', 'spade', '♠', 'Enemy', 'Armoured foe'],
    ['d', 'diamond', '♦', 'Weapon', 'Sword'],
    ['h', 'heart', '♥', 'Potion', 'Healing vial']
  ];
  const faces = { 10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const codes = { 10: 't', 11: 'j', 12: 'q', 13: 'k', 14: 'a' };

  for (const [letter, suit, symbol, kind, name] of suits) {
    for (let rank = 2; rank <= 14; rank++) {
      if (suit === 'heart' && rank > 11) continue;
      if (suit === 'diamond' && rank > 10 && rank < 14) continue;
      const id = (codes[rank] || String(rank)) + letter;
      cards[id] = Object.freeze({ id, rank, face: faces[rank] || String(rank), symbol, suit, kind, name });
    }
  }
  for (const [id, name] of [['jk1', 'First joker'], ['jk2', 'Second joker']]) {
    cards[id] = Object.freeze({ id, rank: 15, face: 'Joker', symbol: '★', suit: 'joker', kind: 'Enemy', name });
  }
  Object.freeze(cards);

  const allIds = Object.keys(cards);
  const initialPlayer = () => ({ health: 20, power: 0, limit: null, potion: true });

  function shuffled(ids) {
    const result = ids.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function start() {
    const shuffledDeck = shuffled(allIds);
    return {
      hand: shuffledDeck.slice(0, 4),
      deck: shuffledDeck.slice(4),
      spent: [],
      player: initialPlayer(),
      room: 1,
      picks: 0,
      skippedLast: false,
      status: 'playing'
    };
  }

  function project(player, card) {
    const next = { ...player };
    let damage = 0;
    let blocked = 0;
    let healed = 0;
    let breaks = false;

    if (card.kind === 'Enemy') {
      breaks = player.power > 0 && player.limit !== null && card.rank > player.limit;
      if (breaks) {
        next.power = 0;
        next.limit = null;
      } else if (player.power > 0) {
        blocked = Math.min(card.rank, player.power);
        next.limit = card.rank - 1;
      }
      damage = card.rank - blocked;
      next.health = Math.max(0, player.health - damage);
      next.potion = true;
    } else if (card.kind === 'Weapon') {
      next.power = card.rank;
      next.limit = null;
      next.potion = true;
    } else if (card.kind === 'Potion') {
      healed = player.potion ? Math.min(card.rank, 20 - player.health) : 0;
      next.health += healed;
      next.potion = false;
    }
    return { next, damage, blocked, healed, breaks };
  }

  function play(state, id, { dealNextRoom = true } = {}) {
    if (state.status !== 'playing' || !cards[id]) return state;
    const slot = state.hand.indexOf(id);
    if (slot === -1) return state;
    const hand = state.hand.slice();
    hand[slot] = null;
    const player = project(state.player, cards[id]).next;
    const next = { ...state, hand, player, spent: [...state.spent, id], picks: state.picks + 1 };
    if (player.health === 0) {
      next.status = 'lost';
    } else if (next.spent.length === allIds.length) {
      next.status = 'won';
    } else if (next.picks === 3 && next.deck.length > 0) {
      if (!dealNextRoom) {
        next.status = 'room-complete';
        return next;
      }
      const deck = next.deck.slice();
      next.hand = hand.map(card => card ?? deck.shift() ?? null);
      next.deck = deck;
      next.picks = 0;
      next.room++;
      next.skippedLast = false;
    }
    return next;
  }

  function skipReason(state) {
    if (state.status !== 'playing') return 'The run has ended.';
    if (state.picks > 0) return 'A card has already been played in this room.';
    if (state.skippedLast) return 'The previous room was skipped.';
    if (state.deck.length === 0) return 'This is the final room.';
    return '';
  }

  function skip(state) {
    if (skipReason(state)) return state;
    const pool = shuffled([...state.deck, ...state.hand.filter(Boolean)]);
    return { ...state, hand: pool.slice(0, 4), deck: pool.slice(4), room: state.room + 1, skippedLast: true };
  }

  function quit(state) {
    return state.status === 'playing' ? { ...state, status: 'quit' } : state;
  }

  function hasProgress(state) {
    return state.spent.length > 0 || state.room > 1;
  }

  function restore(saved) {
    if (!saved || !Array.isArray(saved.hand) || saved.hand.length !== 4) return null;
    if (!Array.isArray(saved.deck) || !Array.isArray(saved.spent) || !saved.player) return null;
    if (!Number.isSafeInteger(saved.room) || saved.room <= 0) return null;
    if (!Number.isInteger(saved.picks) || saved.picks < 0 || saved.picks > 3) return null;
    if (typeof saved.skippedLast !== 'boolean' || !['playing', 'won', 'lost', 'quit'].includes(saved.status)) return null;

    const visible = saved.hand.filter(id => id !== null);
    const ids = [...visible, ...saved.deck, ...saved.spent];
    if (ids.length !== allIds.length || new Set(ids).size !== ids.length) return null;
    if (!ids.every(id => typeof id === 'string' && Object.hasOwn(cards, id))) return null;
    const completedRooms = (saved.spent.length - saved.picks) / 3;
    if (!Number.isInteger(completedRooms) || completedRooms < 0) return null;
    const expectedDeckSize = Math.max(0, allIds.length - 4 - 3 * completedRooms);
    if (saved.deck.length !== expectedDeckSize) return null;
    const skips = saved.room - 1 - completedRooms;
    if (skips < Number(saved.skippedLast) || skips > completedRooms + Number(saved.skippedLast)) return null;
    if (saved.skippedLast && saved.deck.length === 0) return null;
    if (['playing','quit'].includes(saved.status) && (visible.length === 0 || saved.picks === 3)) return null;

    let player = initialPlayer();
    for (const id of saved.spent) {
      if (player.health <= 0) return null;
      player = project(player, cards[id]).next;
    }
    if (!Object.keys(player).every(key => player[key] === saved.player[key])) return null;
    const status = player.health === 0 ? 'lost' : saved.spent.length === allIds.length ? 'won' :
      saved.status === 'quit' ? 'quit' : 'playing';
    if (status !== saved.status) return null;
    return {
      hand: saved.hand.slice(), deck: saved.deck.slice(), spent: saved.spent.slice(),
      player, room: saved.room, picks: saved.picks, skippedLast: saved.skippedLast, status
    };
  }

  return { cards, start, play, skip, quit, skipReason, project, restore, hasProgress };
})();
