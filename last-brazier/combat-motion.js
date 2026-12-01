/* All distances are in actor space. The renderer scales this plane as a unit. */
window.BrazierCombat = (() => {
  'use strict';
  const heroHome = {x:-54, y:0};
  const foeScale = 1.06;
  const kinds = {rattle:1, warden:2, pyre:3};
  const burnTime = .36;
  function ease(t, from, to) {
    const q = Math.max(0, Math.min(1, (t-from)/(to-from)));
    return q*q*(3-2*q);
  }
  function pulse(t, start, peak, end) {
    return ease(t,start,peak) * (1-ease(t,peak,end));
  }
  function mix(a,b,q) {
    return {x:a.x+(b.x-a.x)*q, y:a.y+(b.y-a.y)*q};
  }
  function world(root, p, direction, scale) {
    return {x:root.x+direction*p.x*scale, y:root.y+p.y*scale};
  }
  function rootForTip(target, tip, direction, scale) {
    return {x:target.x-direction*tip.x*scale, y:target.y-tip.y*scale};
  }
  const planted = {near:{x:0,y:0},far:{x:0,y:0}};
  function travel(from,to,q,facing,size) {
    const root=mix(from,to,q);
    if (q<=0 || q>=1) return {root,feet:planted};
    // Fencing footwork: on approach the leading foot moves first; on recovery
    // the trailing foot moves first. The supporting boot stays on its tile
    // as the pelvis passes over it.
    const dx=(to.x-from.x)*facing/size, dy=(to.y-from.y)/size;
    const distance=Math.hypot(dx,dy);
    const steps=Math.max(1,Math.ceil(distance/28));
    const phase=(q*steps)%1;
    const foot=first=>{
      const swing=Math.max(0,Math.min(1,phase*2-(first ? 0 : 1)));
      const shifted=(ease(swing,0,1)-phase)/steps;
      const lift=Math.min(3.2,distance/steps*.18)*Math.sin(Math.PI*swing)**2;
      return {x:dx*shifted,y:dy*shifted-lift};
    };
    return {root,feet:{near:foot(dx>=0),far:foot(dx<0)}};
  }
  function cues(event) {
    const enemy = event?.kind === 'enemy';
    const ash = enemy && event.fire > 0 && event.strength === 0;
    const hit = enemy && !ash ? (event.fire ? .74 : .46) : null;
    const counter = hit !== null && event.health > 0 ? hit+.39 : null;
    return {burn:enemy && event.fire ? burnTime : null, ash, hit, counter,
      duration:enemy ? Math.max(2.2,(counter ?? hit ?? burnTime)+1.80) : event?.terminal ? 1.80 : 1.45};
  }

  function create(scene, event = null, phase = 0) {
    const rig = window.BrazierRig;
    const times = cues(event);
    const kind = event?.kind;
    const col = kinds[scene.enemy];
    const foeHome = {x:col===1 ? 30 : col===3 ? 45 : 54,y:-9};
    const fireReach = Math.hypot(foeHome.x-heroHome.x,(foeHome.y-heroHome.y)/.31);
    const fatal = kind === 'enemy' && event.health === 0;
    const won = event?.terminal === 'won' || kind === 'win';
    const lead = times.hit === null ? 0 : times.hit-.46;
    // Terminal poses must reproduce when a saved ending opens on another frame.
    const origin = fatal || won || kind === 'lose' ? 2 : phase;
    const power = event?.power ?? scene.weapon;
    const enemyVariant=event?.enemyVariant || scene.enemyVariant;
    const weaponVariant=event?.weaponVariant || scene.weaponVariant;
    const heavy=enemyVariant==='bell' || enemyVariant==='reaper';
    const quick=enemyVariant==='hook' || enemyVariant==='guard';
    function bodies(t,heroFeet,foeFeet) {
      const u = t-lead;
      const melee = times.hit !== null;
      const thrust = melee ? pulse(u,heavy?.22:quick?.12:.14,.46,heavy?.72:quick?.57:.65) : 0;
      const guard = melee ? pulse(u,.16,.46,.60) : 0;
      const recoil = melee ? pulse(u,.46,.52,.70) : 0;
      const reply = times.counter === null ? 0 : pulse(u,weaponVariant==='maul'?.66:.58,.85,weaponVariant==='knife'?1.0:1.11);
      const warm = times.burn === null ? 0 : pulse(t,burnTime,burnTime+.07,burnTime+.20);
      const broken = event?.breaks && t>times.hit;
      const hero = rig.pose(0,origin+t,{
        power:kind === 'enemy' && t<=times.hit ? event.previousPower : power,
        weaponVariant:kind==='enemy' && t<=times.hit ? event.previousWeaponVariant || scene.weaponVariant : weaponVariant,
        brokenVariant:event?.previousWeaponVariant, potionVariant:event?.potionVariant,
        guard:guard*(event?.blocked || event?.breaks ? 1 : .25),
        strike:reply, wind:times.counter !== null ? pulse(u,.50,.59,.80)*.65 : 0,
        hurt:recoil*(event?.damage ? 1 : .22), broken,
        step:reply-.70*pulse(u,.90,1.10,1.42),
        footOffsets:heroFeet,
        drink:kind === 'heal' ? pulse(t,.05,.53,1.10) : 0,
        equip:kind === 'equip' ? pulse(t,.02,.45,.98) : 0,
        salute:won ? ease(t,1.05,1.60) : 0,
        walk:.16
      });
      const foe = !col ? null : rig.pose(col,origin+t+.9,{
        power:5, enemyVariant, wind:melee ? pulse(u,.02,heavy?.25:.17,.41) : 0, strike:thrust,
        openGuard:times.counter===null?0:pulse(u,.46,.79,1.08),
        hurt:warm*.4, guard:0, step:thrust-.55*pulse(u,.50,.60,.76),
        footOffsets:foeFeet,
        salute:fatal ? ease(u,.92,1.50) : 0, walk:.18
      });
      return {hero,foe};
    }
    let incoming = null, outgoing = null, fracture = null;
    let foeArrival = foeHome, foeAtCounter = foeHome, heroArrival = heroHome;
    if (col && times.hit !== null) {
      const hit = bodies(times.hit);
      const defender = rig.landmarks(hit.hero);
      incoming = world(heroHome, event.blocked || event.breaks ? defender.guard : defender.target, 1,1);
      if (event.breaks) {
        const held=hit.hero.gear.near;
        const grip=world(heroHome,held.point,1,1);
        const cs=Math.cos(held.angle),sn=Math.sin(held.angle);
        fracture={start:{x:grip.x+7*cs,y:grip.y+7*sn},
          tip:{x:grip.x+held.extent.right*cs,y:grip.y+held.extent.right*sn},gear:rig.fragment(held,true)};
      }
      foeArrival = rootForTip(incoming,rig.landmarks(hit.foe).hit,-1,foeScale);
      // The attacker finishes its step and gives back a little ground on recovery.
      foeAtCounter = mix(foeHome,foeArrival,.90);
      if (times.counter !== null) {
        const reply = bodies(times.counter);
        outgoing = world(foeAtCounter,rig.landmarks(reply.foe).target,-1,foeScale);
        heroArrival = rootForTip(outgoing,rig.landmarks(reply.hero).hit,1,1);
      }
    }
    let heroDrop, foeDrop;
    const heroDown = fatal ? times.hit : kind === 'lose' ? 0 : null;
    const foeDown = times.ash ? burnTime : times.counter;
    function sample(elapsed) {
      const finished = elapsed===Infinity || ((fatal || won || kind==='lose') && elapsed>=times.duration);
      const t = Math.max(0,finished ? times.duration : elapsed);
      const u = t-lead;
      let hero = heroHome, foe = foeHome;
      let heroFeet, foeFeet;
      if (times.hit !== null) {
        let stride=travel(foeHome,foeArrival,ease(u,.13,.46),-1,foeScale);
        if (u>.49) stride=travel(foeArrival,foeAtCounter,ease(u,.49,.67),-1,foeScale);
        if (fatal && u>.71) stride=travel(foeAtCounter,foeHome,ease(u,.71,1.30),-1,foeScale);
        foe=stride.root; foeFeet=stride.feet; heroFeet=planted;
        if (times.counter !== null) {
          const advance=u<=.96 ? travel(heroHome,heroArrival,ease(u,.55,.85),1,1) :
            travel(heroArrival,heroHome,ease(u,.96,1.42),1,1);
          hero=advance.root; heroFeet=advance.feet;
        }
      }
      const b=bodies(t,heroFeet,foeFeet);
      if (heroDown !== null && t>=heroDown) {
        // A fatal break leaves a short haft in the hand at the instant the
        // intact pike took the blow. The separate spearhead keeps its momentum.
        const releaseTime=event.breaks ? heroDown+.00001 : heroDown;
        heroDrop ??= window.BrazierFalls.create(0,bodies(releaseTime,planted,planted).hero,{kind:'impact'});
        b.hero = heroDrop.sample(t-heroDown);
      }
      if (foeDown !== null && col && t>=foeDown) {
        const feetAtImpact=times.ash ? undefined : planted;
        foeDrop ??= window.BrazierFalls.create(col,bodies(foeDown,feetAtImpact,feetAtImpact).foe,{kind:times.ash?'ash':'impact'});
        b.foe = foeDrop.sample(t-foeDown);
        foe = times.ash ? foeHome : foeAtCounter;
      }
      return {hero:{root:hero,pose:b.hero}, foe:b.foe ? {root:foe,pose:b.foe} : null,
        heroDown,foeDown, times, incoming, outgoing, fracture, fireReach, elapsed:t};
    }
    return {sample,times};
  }
  return Object.freeze({create,cues,ease,pulse,foeScale});
})();
