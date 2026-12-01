window.BrazierRun = (() => {
  'use strict';
  const variants = Object.freeze({
    rattle: {name:'Rattle Pack', enemy:'rattle', trait:''},
    hook: {name:'Hook Raker', enemy:'rattle', trait:'Its oilskins catch up to 6 fire.'},
    reaper: {name:'Charnel Reaper', enemy:'rattle', trait:'A full parry after a flame sweep raises the resulting block limit by 2.'},
    guard: {name:'Sluice Guard', enemy:'warden', trait:'Its blunt strike leaves your block limit at its remaining strength.'},
    warden: {name:'Ash Warden', enemy:'warden', trait:''},
    bell: {name:'Bell Knight', enemy:'warden', trait:'Its slow hammer swing gives an intact guard 2 extra block.'},
    pyre: {name:'Pyre Skull', enemy:'pyre', trait:''},
    censer: {name:'Censer Wraith', enemy:'pyre', trait:'Its incense feeds the brazier for up to 7 fire.'},
    knife: {name:'Crypt Knife', trait:'A parry lets you face the same strength again.'},
    pike: {name:'Grave Pike', trait:'Each block sets the next limit one below the enemy’s remaining strength.'},
    maul: {name:'Furnace Maul', trait:'Blocks 2 extra strength against spades.'},
    glaive: {name:'Dawn Glaive', trait:'After a block its limit stays at 6 or higher.'},
    tonic: {name:'Cinder Tonic', trait:''},
    cordial: {name:'Ember Cordial', trait:'Also adds one ember, even at full health.'},
    ironroot: {name:'Ironroot Draught', trait:'Also renews the guard of your equipped weapon.'},
    elixir: {name:'Dawn Elixir', trait:'Can be taken immediately after another potion.'}
  });
  const original = {heart:'tonic',diamond:'pike',club:'rattle',spade:'warden',joker:'pyre'};
  function variantFor(base, modern) {
    if (!modern) return original[base.suit];
    const rank = base.rank;
    switch (base.suit) {
      case 'club': return rank<=4 ? 'rattle' : rank<=9 ? 'hook' : 'reaper';
      case 'spade': return rank<=5 ? 'guard' : rank<=9 ? 'warden' : 'bell';
      case 'joker': return base.id==='jk2' ? 'censer' : 'pyre';
      case 'diamond': return rank<=4 ? 'knife' : rank<=7 ? 'pike' : rank<=10 ? 'maul' : 'glaive';
      case 'heart': return rank<=4 ? 'tonic' : rank<=7 ? 'cordial' : rank<=10 ? 'ironroot' : 'elixir';
    }
  }
  function weaponFor(power,modern) {
    return power ? variantFor({suit:'diamond',rank:power},modern) : null;
  }
  const chapters = Object.freeze([
    {id:'ossuary', name:'Ossuary Gate',rooms:['Ossuary Gate','Candle Niches','Bone Scriptorium','Ferryman’s Arch'],
      rules:['','A usable potion heals up to 2 extra HP.','','']},
    {id:'cistern', name:'Drowned Cistern',rooms:['Drowned Cistern','Sluice Wheel','Sunken Archive','Overflow Weir'],
      rules:['','An intact weapon blocks 1 extra damage.','','']},
    {id:'foundry', name:'Cinder Foundry',rooms:['Cinder Foundry','Chainworks','Crucible Hall','Quench Vault'],
      rules:['','','A charged brazier burns 1 extra strength.','']},
    {id:'chapel', name:'Chapel of Embers',rooms:['Chapel of Embers','Choir Stalls','Reliquary','Dawn Stair'],
      rules:['','','','You can drink potions on consecutive plays.']}
  ].map((item,index)=>Object.freeze({...item,rooms:Object.freeze(item.rooms),rules:Object.freeze(item.rules),index})));
  function chapter(state) {
    // Skipped rooms change the room counter; only cleared rooms earn depth.
    return chapters[Math.min(3,Math.floor((state.spent.length-state.picks)/12))];
  }
  function roomStep(state) {
    const cleared=Math.floor((state.spent.length-state.picks)/3);
    return Math.min(15,cleared)%4;
  }
  function roomRule(state) {
    return state.rulesVersion===2 ? chapter(state).rules[roomStep(state)] : '';
  }
  function startingPlayer() {
    return {health:16, power:0, limit:null, potion:true, embers:1};
  }
  function fresh() {
    return {...DeckGame.start(), player:startingPlayer(), rulesVersion:2};
  }
  const teachingHand=Object.freeze(['4h','6d','3c','8s']);
  function opening() {
    const state = fresh();
    const hand = teachingHand.slice();
    return {...state, hand, deck:[...state.hand,...state.deck].filter(id => !hand.includes(id))};
  }

  function resolve(player, base, modern, priorPlays) {
    const variant = variantFor(base,modern);
    // The spent position is sufficient to recover the battlefield for every
    // historical play, including runs which skipped rooms between deals.
    const floor = modern ? Math.min(15,Math.floor(priorPlays/3)) : -1;
    const enemy = base.kind === 'Enemy';
    const fireCap = variant==='hook' ? 6 : variant==='censer' ? 7 : 4;
    const fire = enemy && player.embers===2 ? Math.min(base.rank,fireCap+Number(floor===10)) : 0;
    const strength = base.rank-fire;
    const potionUsed = base.kind==='Potion' && (player.potion || variant==='elixir' || floor===15);
    const acting = potionUsed && !player.potion ? {...player,potion:true} : player;
    const rank=potionUsed && floor===1 ? base.rank+2 : strength;
    const result = DeckGame.project(acting, rank===base.rank ? base : {...base,rank});
    const next = result.next;
    let traitEffect = '';
    let roomEffect = '';
    if (fire>fireCap) roomEffect='The crucible adds one fire.';
    if (potionUsed && result.healed>base.rank) roomEffect='The candles restore '+(result.healed-base.rank)+' extra HP.';
    if (potionUsed && !player.potion && variant!=='elixir') roomEffect='Dawn lets you drink again.';
    let reforged = false;
    if (enemy) {
      if (!strength) {
        // An ashed enemy never reaches the weapon, even when its guard is spent.
        next.limit=player.limit;
      } else if (result.blocked) {
        const weapon = weaponFor(player.power,modern);
        const bonus = (weapon==='maul' && base.suit==='spade' ? 2 : 0) + (variant==='bell' ? 2 : 0);
        if (bonus) {
          const extra = Math.min(result.damage,bonus);
          result.blocked += extra;
          result.damage -= extra;
          next.health=Math.max(0,player.health-result.damage);
          if (extra) traitEffect=variant==='bell' ? 'You brace against the hammer for '+extra+' extra block.' : 'The maul catches '+extra+' extra strength.';
        }
        if (floor===5 && result.damage>0) {
          result.blocked++;
          result.damage--;
          next.health=Math.max(0,player.health-result.damage);
          roomEffect='The sluice adds one block.';
        }
        if (weapon==='knife' || variant==='guard') next.limit=strength;
        if (weapon==='glaive') next.limit=Math.max(6,next.limit);
      }
      if (fire) {
        next.embers=0;
        if (variant==='reaper' && result.blocked && !result.damage) {
          next.limit+=2;
          traitEffect='The heated sickle leaves two extra guard.';
        }

      } else if (next.health>0) next.embers=Math.min(2,player.embers+1);
    }
    if (potionUsed && variant==='cordial' && player.embers<2) {
      next.embers=player.embers+1;
      traitEffect='The cordial adds one ember.';
    }
    if (potionUsed && variant==='ironroot' && player.power && player.limit!==null) {
      next.limit=null;
      reforged=true;
      traitEffect='Your weapon can face any rank again.';
    }
    return {...result,fire,strength,traitEffect,roomEffect,reforged,potionUsed};
  }
  const rulesFor = state => (player,base) => resolve(player,base,state.rulesVersion===2,state.spent.length);
  function description(player, base, result, variant) {
    const {name,trait}=variants[variant];
    if (base.kind==='Weapon') return 'Equip '+name+' at power '+base.rank+'. The first block can face any rank. '+trait;
    if (base.kind==='Potion') {
      if (!result.potionUsed) return 'Already drank a potion. This drink has no effect.';
      const heal='Recover '+result.healed+' HP, bringing you to '+result.next.health+'/20.';
      return heal+(result.traitEffect ? ' '+result.traitEffect : variant==='elixir' ? ' '+trait : '');
    }
    const fire=result.fire ? 'Flame burns '+result.fire+'. ' : '';
    if (!result.strength) return fire+'The enemy turns to ash. Your weapon keeps its limit.';
    if (result.breaks) return fire+'Strength '+result.strength+' exceeds your limit of '+player.limit+'. Your weapon breaks. Take '+result.damage+' damage.';
    if (!player.power) return fire+'Unarmed, you take '+result.damage+' damage.';
    return fire+'Block '+result.blocked+', take '+result.damage+' damage. Next block limit '+result.next.limit+'.'+
      (result.traitEffect ? ' '+result.traitEffect : '');
  }
  function cardFrom(player,base,result,variant) {
    const {name,trait,enemy}=variants[variant];
    const kind=enemy ? 'enemy' : base.kind==='Weapon' ? 'equip' : 'heal';
    const effect=kind==='equip' ? 'Equip '+base.rank : kind==='heal' ? 'Heal '+result.healed : 'Fight '+base.rank;
    return {id:base.id,name,variant,trait,kind,enemy:enemy || null,rank:base.rank,face:base.face,suit:base.suit,symbol:base.symbol,
      effect,description:description(player,base,result,variant)+(result.roomEffect ? ' '+result.roomEffect : '')};
  }
  function card(state,id) {
    const base=DeckGame.cards[id];
    if (!base) return null;
    return cardFrom(state.player,base,rulesFor(state)(state.player,base),variantFor(base,state.rulesVersion===2));
  }
  function model(state) {
    const {health,power,limit,embers}=state.player;
    const weaponVariant=weaponFor(power,state.rulesVersion===2);
    return {room:state.room,picks:state.picks,remaining:state.deck.length,hand:state.hand.slice(),status:state.status,
      health,power,limit,embers,chapter:chapter(state),roomStep:roomStep(state),weaponVariant,weaponName:weaponVariant ? variants[weaponVariant].name : 'Unarmed'};
  }
  function outcome(before,played,result,previousWeaponVariant) {
    const {next,fire,damage,blocked,breaks,healed}=result;
    const aside=before.health===next.health ? next.health+' HP' : before.health+' → '+next.health+' HP';
    if (played.kind==='equip') return {title:played.variant==='pike' ? 'Pike raised' : played.name+' raised',
      body:played.description,aside:'Limit · any'};
    if (played.kind==='heal') return {title:result.traitEffect || healed ? played.name+' taken' : played.name+' spent',body:played.description,aside};
    if (fire && !result.strength) return {title:'Burned to ash',body:'The brazier consumes the '+played.name+' for '+fire+'. Your block limit holds.'+(result.roomEffect ? ' '+result.roomEffect : ''),aside};
    const weapon=previousWeaponVariant ? variants[previousWeaponVariant].name : '';
    if (breaks) return {title:previousWeaponVariant==='pike' ? 'Pike shattered' : weapon+' shattered',body:played.description,aside};
    const body=(fire ? 'Flame burns '+fire+'. ' : '')+(blocked ? weapon+' blocks '+blocked+'. ' : '')+
      (damage ? 'You take '+damage+' damage.' : 'You hold your ground.')+
      (result.traitEffect ? ' '+result.traitEffect : '')+
      (result.roomEffect ? ' '+result.roomEffect : '')+
      (!fire && next.embers===2 && next.health>0 ? ' The brazier is ready.' : '');
    return {title:fire ? 'Flame sweep' : blocked && !damage ? 'Line held' : 'Bones clash',body,aside};
  }
  function eventFor(played,before,result,room,modern) {
    return {kind:played.kind,id:played.id,name:played.name,rank:played.rank,symbol:played.symbol,healthBefore:before.health,healthAfter:result.next.health,variant:played.variant,enemy:played.enemy,enemyVariant:played.enemy ? played.variant : null,
      potionVariant:played.kind==='heal' ? played.variant : null,previousWeaponVariant:weaponFor(before.power,modern),
      weaponVariant:weaponFor(result.next.power,modern),strength:result.strength,damage:result.damage,healed:result.healed,
      blocked:result.blocked,fire:result.fire,previousPower:before.power,power:result.next.power,potionUsed:result.potionUsed,
      health:result.next.health,breaks:result.breaks,embers:result.next.embers,emberGain:Math.max(0,result.next.embers-before.embers),
      reforged:result.reforged,traitEffect:result.traitEffect,roomEffect:result.roomEffect,room};
  }
  function play(state,id,practice=false) {
    const resolveTurn=rulesFor(state);
    const next=DeckGame.play(state,id,{dealNextRoom:!practice,resolve:resolveTurn});
    if (next===state) return {state,card:null,event:null,message:null};
    const modern=state.rulesVersion===2, base=DeckGame.cards[id], before=state.player;
    const result=resolveTurn(before,base);
    const played=cardFrom(before,base,result,variantFor(base,modern));
    const event=eventFor(played,before,result,next.room,modern);
    return {state:next,card:played,event,message:outcome(before,played,result,event.previousWeaponVariant)};
  }
  function summary(state) {
    const modern=state.rulesVersion===2;
    const totals={cards:state.spent.length,room:state.room,chapter:chapter(state),foes:0,blocked:0,healed:0,burned:0,
      damage:0,broken:0,weaponName:model(state).weaponName,last:null,roomEvents:[]};
    let player=startingPlayer();
    for (const [priorPlays,id] of state.spent.entries()) {
      const base=DeckGame.cards[id];
      const result=resolve(player,base,modern,priorPlays);
      const played=cardFrom(player,base,result,variantFor(base,modern));
      const event=eventFor(played,player,result,state.room,modern);
      if (priorPlays>=state.spent.length-state.picks) totals.roomEvents.push(event);
      totals.foes+=Number(played.kind==='enemy' && event.health>0);
      totals.blocked+=event.blocked;
      totals.healed+=event.healed;
      totals.burned+=Number(event.fire>0 && !event.strength);
      totals.damage+=Math.max(0,player.health-event.health);
      totals.broken+=Number(event.breaks);
      totals.last=event;
      player=result.next;
    }
    return totals;
  }
  function ending(state) {
    if (state.status!=='won' && state.status!=='lost') return null;
    return {...summary(state).last,terminal:state.status};
  }
  function restore(saved) {
    if (!saved || (saved.rulesVersion!==undefined && saved.rulesVersion!==2)) return null;
    let priorPlays=0;
    const validated=DeckGame.restore(saved,{startingPlayer,resolve:(player,base)=>resolve(player,base,saved.rulesVersion===2,priorPlays++)});
    if (validated && saved.rulesVersion===2) validated.rulesVersion=2;
    return validated;
  }
  return Object.freeze({opening,teachingHand,fresh,card,model,play,ending,summary,restore,chapters,chapter,roomStep,roomRule,skip:DeckGame.skip,
    canSkip:state=>!DeckGame.skipReason(state),score:state=>state.spent.length});
})();
