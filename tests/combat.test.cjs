const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8');
const rules = vm.runInNewContext(source + '\nDeckGame');

// Use real deals so preview, play, the next room and saved-game validation all
// see the same sequence. In the four-move cases the fourth card carries over.
const cases = [
  { name:'unarmed hit equals health', hand:['as','6s','2h','2d'], moves:2, hp:0, blocked:0, lost:true },
  { name:'damage after a partial block equals health', hand:['as','2d','8s','2h'], moves:3, hp:0, blocked:2, lost:true },
  { name:'one health survives a partial block', hand:['as','2d','7s','2h'], moves:3, hp:1, blocked:2 },
  { name:'weapon power matches the enemy', hand:['as','6d','6s','2h'], moves:3, hp:6, blocked:6 },
  { name:'enemy at the displayed limit can be blocked', hand:['as','6d','7s','6s'], moves:4, hp:5, blocked:6 },
  { name:'repeated strength breaks the weapon and deals lethal damage', hand:['9s','3d','7s','7c'], moves:4, hp:0, blocked:0, broken:true, lost:true }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    let game = rules.start();
    game.hand = scenario.hand.slice();
    game.deck = Object.keys(rules.cards).filter(id => !game.hand.includes(id));
    for (const id of scenario.hand.slice(0,scenario.moves - 1)) game = rules.play(game,id);

    const last = scenario.hand[scenario.moves - 1];
    const hit = rules.project(game.player,rules.cards[last]);
    assert.equal(hit.blocked,scenario.blocked);
    assert.equal(hit.breaks,Boolean(scenario.broken));
    assert.equal(hit.next.health,scenario.hp);

    const played = rules.play(game,last);
    assert.equal(played.player.health,scenario.hp);
    assert.equal(played.status,scenario.lost ? 'lost' : 'playing');
    assert.deepEqual(rules.restore(played).player,hit.next);
  });
}
