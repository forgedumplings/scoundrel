// The enlarged illustration and the table miniature share a cast and a timeline.
const Encounter = (() => {
  function element(parent, name, content) {
    const el = document.createElement('span');
    el.className = name;
    if (content !== undefined) el.textContent = content;
    parent.append(el);
    return el;
  }

  function play({root,source,card,before,result,status,large,duel,read}) {
    const enemy = EnemyArt.get(card);
    const item = ItemArt.get(card);
    const lost = status === 'lost', won = status === 'won';
    const board = large ? root.querySelector('.encounter-board') : null;
    const host = board?.querySelector('.encounter-cast') || root.querySelector('.stat[data-stat="power"]');
    const caption = board?.querySelector('.encounter-caption');
    if (board) {
      const name = (enemy || item).name;
      board.querySelector('.encounter-name').textContent = card.face + ' ' + card.symbol + '   ' + name;
      board.dataset.playing = card.suit;
    }
    const stage = host.querySelector('.guardian-stage');
    const surface = root.querySelector(lost || won ? '.table-content' : '.room-cards');
    const lock = large || lost || won;
    if (lock) {
      surface.inert = true;
      RunLedger.pause('encounter',true);
    }
    const strike = 1240;
    const contact = enemy ? Math.round(strike * .62) : 920;
    const duration = lost || won ? 3330 : enemy ? 2820 : 2140;
    const animations = [];
    const timers = [];
    const field = element(stage,'encounter-effects');
    stage.dataset.encounter = card.kind;
    if (board) read(before);
    if (board) Guardian.update(host,enemy ? result.next.power : before.power);
    const fight = enemy ? duel(host,source,card,enemy,before,result,strike) : null;
    const lead = stage.querySelector('.guardian-lead-leg');
    const rear = stage.querySelector('.guardian-rear-leg');
    const offhand = stage.querySelector('.guardian-offhand');
    const torso = stage.querySelector('.guardian-torso');
    const opponent = stage.querySelector('.guardian-opponent');
    const start = document.timeline.currentTime;
    const stopCloth=StagePhysics.followCloak(stage);
    const grip=before.power && (result.breaks || lost) ? StagePhysics.trackGrip(stage) : null;
    let stopFall;

    function motion(node, frames, length, delay = 0, easing = 'ease-in-out') {
      const track = node.animate(frames,{duration:length,delay,easing,fill:'forwards'});
      if (start !== null) track.startTime = start;
      animations.push(track);
      return track;
    }
    function rotate(node, angles, length, delay) {
      return motion(node,angles.map(angle => ({transform:'rotate(' + angle + 'deg)'})),length,delay);
    }
    function cue(time, fn) { timers.push(setTimeout(fn,time)); }
    function arm(poses,length,delay) {
      animations.push(...Guardian.arm(host,poses,length,delay,start));
    }
    function release(parts,time) {
      const steel=ItemArt.weapon(before.power);
      if (!steel) return;
      grip.stop();
      for (const part of parts) StagePhysics.looseWeapon(stage,field,steel,part,duration-time,animations,grip.speed);
      stage.dataset.released='';
    }
    // Draw the ink and dust in stage-relative units so miniature and focus match.
    function burst(x,y,kind,delay) {
      const cloud = element(field,'encounter-burst ' + kind);
      cloud.style.left = x + '%';
      cloud.style.top = y + '%';
      for (let i=0;i<7;i++) {
        const fleck = element(cloud,'encounter-fleck');
        const direction = -154 + i*27;
        const distance = 2.5 + (i%3)*1.25;
        const from = 'rotate(' + direction + 'deg) translateX(.2em)';
        const to = 'rotate(' + direction + 'deg) translateX(' + distance + 'em)';
        motion(fleck,[{opacity:0,transform:from},{offset:.16,opacity:1},
          {opacity:0,transform:to}],390+i*19,delay,'ease-out');
      }
    }
    let reading;
    if (enemy) {
      reading = result.breaks ? 'Weapon broken · −' + result.damage + ' HP' :
        result.damage ? '−' + result.damage + ' HP' + (result.blocked ? ' · ' + result.blocked + ' blocked' : '') :
        result.blocked + ' blocked';
      burst(49,47,result.damage ? 'ember' : 'brass',contact);
      if (!lost) {
        // After the first exchange the defender steps in and finishes the duel.
        const steel=ItemArt.weapon(result.next.power);
        const weight=steel ? (steel.scale-.46)/.54 : 0;
        const swing=steel ? 540+225*weight : 594;
        const hit=strike+Math.round(swing*.56);
        const ready=Guardian.ready;
        arm(steel ? [[0,...ready],[.25,15-3*weight,4-2*weight,-120-22*weight],[.42,15-2*weight,1-3*weight,-126-25*weight],
          [.56,25-2*weight,1-3*weight,-96-11*weight],[.69,26,2+2*weight,-88+14*weight],[.83,22+weight,7+4*weight,-89+21*weight],[1,...ready]] :
          [[0,...ready],[.22,10,9,-106],[.38,10,8,-107],[.54,26,3,-86],
          [.64,26.5,3,-80],[.78,17,6,-98],[1,...ready]],swing,strike);
        motion(torso,[{transform:'none'},{offset:.32,transform:'translate(-1px,1px) rotate('+(-4-5*weight)+'deg)'},
          {offset:.63,transform:'translate(2px,1px) rotate('+(6+7*weight)+'deg)'},{transform:'none'}],swing,strike);
        motion(lead,[{transform:'none'},{offset:.32,transform:'scaleY(.97)'},
          {offset:.62,transform:'translateX(3px) rotate(-3deg)'},{transform:'none'}],680,strike);
        motion(rear,[{transform:'none'},{offset:.54,transform:'skewX(-5deg) scaleY(.97)'},{transform:'none'}],600,strike);
        rotate(offhand,[0,-9,-7,6,2,0],swing,strike);
        const cut = element(field,'encounter-cut');
        motion(cut,[{opacity:0,transform:'rotate(-56deg) scale(.55)'},
          {offset:.35,opacity:.95},{opacity:0,transform:'rotate(28deg) scale(1.15)'}],260,hit-82);
        burst(66,47,'brass',hit);
        cue(hit,()=>{
          const profile=FighterRig.landingProfile(opponent.querySelector('img'),card.id);
          const roll=StagePhysics.topple(stage,opponent,profile);
          opponent.style.transformOrigin='50% '+roll.originY+'%';
          motion(opponent,roll.frames,roll.duration,hit,'linear');
          burst(roll.impact.x*stage.clientHeight/stage.clientWidth,92,'dust',hit+roll.impact.time);
          cue(roll.impact.time,()=>{stage.dataset.phase=won ? 'won' : 'fallen';});
        });
      }
    } else {
      const relic = element(opponent,'encounter-relic');
      const print = document.createElement('img');
      print.src = item.image;
      print.alt = '';
      relic.style.setProperty('--relic-size',(.48 + item.scale*.43) * 100 + '%');
      relic.append(print);
      motion(relic,[{opacity:0,transform:'translateY(12%) scale(.84)'},{offset:.35,opacity:1},
        {opacity:1,transform:'none'}],380);
      if (card.kind === 'Potion') {
        reading = result.healed ? '+' + result.healed + ' HP' : before.health === 20 ? 'Health full' : 'Healing blocked';
        motion(print,[{transform:'none'},{offset:.55,transform:'rotate(-63deg)'},{transform:'rotate(-49deg)'}],750,230);
        if (result.healed) {
          rotate(offhand,[0,-5,-17,-12,0],800,560);
          arm([[0,...Guardian.ready],[.28,18,15,-79],[.56,13,10,-100],[.8,14,8,-104],[1,...Guardian.ready]],1150,440);
          motion(torso,[{transform:'none'},{offset:.38,transform:'translateY(1px) rotate(3deg)'},
            {offset:.69,transform:'translateY(-.6px) rotate(-4deg)'},{transform:'none'}],1050,490);
          for (let i=0;i<5;i++) {
            const drop = element(field,'encounter-drop');
            motion(drop,[{opacity:0,left:'63%',top:'38%'},{offset:.2,opacity:1},
              {offset:.6,left:'50%',top:'32%'},{opacity:0,left:'34%',top:'51%'}],460,contact-400+i*58);
          }
          burst(34,53,'mint',contact);
        }
      } else {
        reading = item.name + ' equipped';
        arm([[0,...Guardian.ready],[.3,21,9,-90],[.58,20,4,-113],[.78,15,4,-126],[1,...Guardian.ready]],990,390);
        motion(print,[{transform:'none'},{offset:.56,transform:'rotate(-18deg) scale(1.05)'},
          {transform:'rotate(8deg) scale(.66)',opacity:0}],600,360);
        burst(49,51,'brass',contact);
      }
      motion(relic,[{opacity:1},{opacity:0,transform:'translateY(8%)'}],280,1240);
    }

    cue(contact,() => {
      stage.dataset.phase = 'impact';
      if (result.breaks) release(['blade','hilt'],contact);
      if (board || !enemy) Guardian.update(host,result.next.power);
      if (board) {
        read(result.next);
        for (const key of ['health','power','limit']) {
          if (result.next[key]===before[key]) continue;
          const el=root.querySelector('[data-stat="'+key+'"] .stat-value');
          const gain=key==='limit' ? result.next.power && result.next.limit===null : result.next[key]>before[key];
          motion(el,[{color:gain ? '#b5f0b6' : '#ffab9c'},{offset:.7,color:gain ? '#b5f0b6' : '#ffab9c'},
            {color:getComputedStyle(el).color}],620,contact);
        }
      }
      if (caption) caption.textContent = reading;
    });
    if (lost) {
      stage.setAttribute('data-falling','');
      arm([[0,...Guardian.ready],[.24,11,8,-112],[.57,18,15,-72],[.75,22,10,-68],[.88,16,7,-87],[1,13,2,-99]],1000,strike);
      rotate(torso,[0,-6,3,10,5],900,strike);
      rotate(offhand,[0,-12,-16,8,39],940,strike);
      rotate(lead,[0,-16,-21,-9,5],850,strike);
      rotate(stage.querySelector('.guardian-lead-shin'),[0,17,48,37,22],900,strike);
      rotate(rear,[0,-4,-24,-57,-55],940,strike);
      rotate(stage.querySelector('.guardian-rear-shin'),[0,8,23,35,16,8],980,strike);
      const shadow=stage.querySelector('.guardian-shadow');
      motion(shadow,[{transform:'none',opacity:.22},{offset:.5,transform:'translateX(1px) scaleX(1.03)',opacity:.23},
        {transform:'translateX(8px) scaleX(1.45)',opacity:.33}],820,strike);
      if (before.power && !result.breaks) cue(strike+196,()=>release(['whole'],strike+196));
      cue(strike,()=>{
        stopFall=StagePhysics.fallingPlayer(stage,start+strike,x=>{
          burst(x,92,'dust',performance.now()-start);
          stage.dataset.phase='lost';
          if (caption) caption.textContent='Defeated';
        });
      });
    } else if (won) {
      arm([[0,...Guardian.ready],[.32,18,4,-108],[.76,18,-7,-114],[1,18,-5,-106]],650,1840);
      rotate(torso,[0,-2,-4],600,1840);
      burst(36,24,'brass',2190);
    }
    if (won) cue(enemy ? 2230 : 2010,() => {
      stage.dataset.phase = 'won';
      if (caption) caption.textContent = 'Dungeon cleared';
    });
    const end = motion(field,[{opacity:1},{offset:1-155/duration,opacity:1},{opacity:0}],duration,0,'linear');
    const finished = end.finished.then(cancel,cancel);
    let stopped = false;
    function cancel() {
      if (stopped) return;
      stopped = true;
      for (const timer of timers) clearTimeout(timer);
      stopFall?.();
      stopCloth();
      grip?.stop();
      fight?.cancel();
      for (const animation of animations) animation.cancel();
      opponent.querySelector('.encounter-relic')?.remove();
      field.remove();
      if (board) {
        delete board.dataset.playing;
        board.querySelector('.encounter-name').textContent = '';
        caption.textContent = '';
        read(result.next);
      }
      delete stage.dataset.encounter;
      delete stage.dataset.phase;
      delete stage.dataset.released;
      opponent.style.removeProperty('transform-origin');
      stage.removeAttribute('data-falling');
      if (lock) {
        surface.inert = false;
        RunLedger.pause('encounter',false);
      }
    }
    return {finished,cancel};
  }
  return {play};
})();
