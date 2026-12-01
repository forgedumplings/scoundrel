window.BrazierRun = (() => {
  'use strict';
  const roles = {
    heart: {name:'Cinder Tonic', kind:'heal'},
    diamond: {name:'Grave Pike', kind:'equip'},
    club: {name:'Rattle Pack', kind:'enemy', enemy:'rattle'},
    spade: {name:'Ash Warden', kind:'enemy', enemy:'warden'},
    joker: {name:'Pyre Skull', kind:'enemy', enemy:'pyre'}
  };
  const chapters = Object.freeze([
    {id:'ossuary', name:'Ossuary Gate'},
    {id:'cistern', name:'Drowned Cistern'},
    {id:'foundry', name:'Cinder Foundry'},
    {id:'chapel', name:'Chapel of Embers'}
  ].map((item,index)=>Object.freeze({...item,index})));
  function chapter(state) {
    // Four cleared rooms earn a new location. Skips add to the displayed
    // room number but preserve depth, including when replaying an old save.
    return chapters[Math.min(3,Math.floor((state.spent.length-state.picks)/12))];
  }
  function startingPlayer() {
    return {health:16, power:0, limit:null, potion:true, embers:1};
  }
  function fresh() {
    return {...DeckGame.start(), player:startingPlayer()};
  }
  function opening() {
    const state = fresh();
    const hand = ['4h','6d','3c','8s'];
    return {...state, hand, deck:[...state.hand,...state.deck].filter(id => !hand.includes(id))};
  }
  function resolve(player, base) {
    const enemy = base.kind === 'Enemy';
    const fire = enemy && player.embers === 2 ? Math.min(base.rank,4) : 0;
    const strength = base.rank-fire;
    if (enemy && strength === 0) {
      return {next:{...player, embers:0, potion:true}, fire, strength, blocked:0, damage:0, healed:0, breaks:false};
    }
    const result = DeckGame.project(player, fire ? {...base, rank:strength} : base);
    if (enemy && fire) result.next.embers = 0;
    else if (enemy && result.next.health > 0) result.next.embers = Math.min(2, player.embers+1);
    return {...result, fire, strength};
  }
  function description(player, base, result) {
    if (base.kind === 'Weapon') return 'Equip a power ' + base.rank + ' pike. Its first block can face any rank.';
    if (base.kind === 'Potion') {
      if (!player.potion) return 'A second tonic in a row heals 0. Fight or equip a pike between tonics.';
      return 'Recover ' + result.healed + ' HP, bringing you to ' + result.next.health + '/20.';
    }
    const fire = result.fire ? 'Flame burns ' + result.fire + '. ' : '';
    if (!result.strength) return fire + 'The enemy turns to ash. Your pike keeps its limit.';
    if (result.breaks) return fire + 'Strength ' + result.strength + ' exceeds your block limit of ' + player.limit + '. Your pike breaks. Take ' + result.damage + ' damage.';
    if (!player.power) return fire + 'Unarmed, you take ' + result.damage + ' damage.';
    return fire + 'Block ' + result.blocked + ', take ' + result.damage + ' damage. Next block limit ' + result.next.limit + '.';
  }
  function card(state,id) {
    const base = DeckGame.cards[id];
    if (!base) return null;
    const role = roles[base.suit];
    const result = resolve(state.player,base);
    const effect = role.kind === 'equip' ? 'Equip ' + base.rank :
      role.kind === 'heal' ? 'Heal ' + result.healed : 'Fight ' + base.rank;
    return {...role,id,rank:base.rank,face:base.face,suit:base.suit,symbol:base.symbol,effect,
      description:description(state.player,base,result)};
  }
  function model(state) {
    const {health,power,limit,embers} = state.player;
    return {room:state.room,picks:state.picks,remaining:state.deck.length,hand:state.hand.slice(),status:state.status,
      health,power,limit,embers,chapter:chapter(state),weaponName:power ? 'Grave Pike' : 'Unarmed'};
  }
  function outcome(before,played,result) {
    const {next,fire,damage,blocked,breaks,healed} = result;
    const aside = before.health === next.health ? next.health + ' HP' : before.health + ' → ' + next.health + ' HP';
    if (played.kind === 'equip') return {title:'Pike raised', body:'Power ' + next.power + '. The first block can face any rank.',aside:'Limit · any'};
    if (played.kind === 'heal') return {title:healed ? 'Tonic taken' : 'Tonic spent', body:played.description, aside};
    if (fire && !result.strength) return {title:'Burned to ash',body:'The brazier consumes the ' + played.name + ' for ' + fire + '. Your block limit holds.',aside};
    const report = 'Flame burns ' + fire + '. ';
    if (breaks) return {title:'Pike shattered', body:(fire ? report : '') + 'Strength ' + result.strength + ' exceeds limit ' + before.limit + '. You take ' + damage + '.',aside};
    const body = (fire ? report : '') + (blocked ? 'Pike blocks ' + blocked + '. ' : '') +
      (damage ? 'You take ' + damage + ' damage.' : 'You hold your ground.') +
      (!fire && next.embers === 2 && next.health > 0 ? ' The brazier is ready.' : '');
    return {title:fire ? 'Flame sweep' : blocked && !damage ? 'Line held' : 'Bones clash', body, aside};
  }
  function eventFor(played,before,result,room) {
    return {kind:played.kind,enemy:played.enemy || null,strength:result.strength,damage:result.damage,healed:result.healed,
      blocked:result.blocked,fire:result.fire,previousPower:before.power,power:result.next.power,
      health:result.next.health,breaks:result.breaks,embers:result.next.embers,room};
  }
  function play(state,id,practice=false) {
    const next = DeckGame.play(state,id,{dealNextRoom:!practice,resolve});
    if (next === state) return {state,card:null,event:null,message:null};
    const played = card(state,id);
    const result = resolve(state.player,DeckGame.cards[id]);
    return {state:next,card:played,message:outcome(state.player,played,result),event:eventFor(played,state.player,result,next.room)};
  }
  function ending(state) {
    if (state.status !== 'won' && state.status !== 'lost') return null;
    // The spent pile already preserves every combat outcome. Reconstruct the
    // final blow from it so existing local saves reproduce the same ending.
    let player = startingPlayer();
    for (const id of state.spent.slice(0,-1)) player = resolve(player,DeckGame.cards[id]).next;
    const last = DeckGame.cards[state.spent.at(-1)];
    return {...eventFor(roles[last.suit],player,resolve(player,last),state.room),terminal:state.status};
  }
  return Object.freeze({opening,fresh,card,model,play,ending,chapters,chapter,skip:DeckGame.skip,canSkip:state=>!DeckGame.skipReason(state),
    score:state=>state.spent.length,restore:saved=>DeckGame.restore(saved,{startingPlayer,resolve})});
})();
