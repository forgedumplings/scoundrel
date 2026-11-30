// The enlarged illustration and the table miniature share a cast and a timeline.
const Encounter = (() => {
  function element(parent, name, content) {
    const el = document.createElement('span');
    el.className = name;
    if (content !== undefined) el.textContent = content;
    parent.append(el);
    return el;
  }

  function play({root,source,card,before,result,status,large,duel,holdFinalPose=false}) {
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
    const strike = 1240;
    const pace = enemy ? 1 : .5;
    const contact = enemy ? Math.round(strike * .62) : 920;
    const duration = lost || won ? 3330 : enemy ? 2820 : 2140;
    const animations = [];
    const timers = [];
    const field = element(stage,'encounter-effects');
    stage.dataset.encounter = card.kind;
    if (board) Guardian.update(host,enemy ? result.next.power : before.power);
    const start = document.timeline.currentTime ?? performance.now();
    if (lost) stage.setAttribute('data-falling','');
    const fight = enemy ? duel(host,source,card,enemy,before,result,strike,start) : null;
    const lead = stage.querySelector('.guardian-lead-leg');
    const rear = stage.querySelector('.guardian-rear-leg');
    const offhand = stage.querySelector('.guardian-offhand');
    const torso = stage.querySelector('.guardian-torso');
    const opponent = stage.querySelector('.guardian-opponent');
    const stopCloth=StagePhysics.followCloak(stage);
    const grip=before.power && (result.breaks || lost) ? StagePhysics.trackGrip(stage) : null;
    let stopFall,equipFrame;

    function motion(node, frames, length, delay = 0, easing = 'ease-in-out') {
      const track = node.animate(frames,{duration:length*pace,delay:delay*pace,easing,fill:'forwards'});
      if (start !== null) track.startTime = start;
      animations.push(track);
      return track;
    }
    function rotate(node, angles, length, delay) {
      const keys=angles.map((angle,i)=>[i/(angles.length-1),angle]);
      return motion(node,StagePhysics.sample(length*pace,t=>({transform:'rotate('+StagePhysics.curve(keys,t)+'deg)'})),length,delay,'linear');
    }
    function cue(time, fn) { timers.push(setTimeout(fn,Math.max(0,start+time*pace-performance.now()))); }
    function arm(poses,length,delay) {
      animations.push(...Guardian.arm(host,poses,length*pace,delay*pace,start));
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
        const direction=(-163+i*24)*Math.PI/180,speed=(kind==='dust' ? 2.2 : 3.9)+(i%3)*.62;
        const flight=390+i*19;
        const path=StagePhysics.sample(flight*pace,t=>{
          const x=Math.cos(direction)*speed*t,y=Math.sin(direction)*speed*t+(kind==='dust' ? 1.1 : 2.8)*t*t;
          return {opacity:Math.min(1,t*12)*(1-t*t),transform:'translate('+x+'em,'+y+'em) rotate('+(-163+i*24+55*t)+'deg)'};
        });
        motion(fleck,path,flight,delay,'linear');
      }
    }
    let reading;
    if (enemy) {
      const drawnBow = enemy.style === 'bow' && enemy.weapon !== 'sling';
      if (card.id==='jk1') {
        for (const phase of BellJester.releases) cue(strike*phase,()=>ScoundrelAudio.draw(card,.20));
      } else cue(strike * (drawnBow ? .496 : .468), () => ScoundrelAudio.draw(card));
      const healthLost = before.health - result.next.health;
      reading = result.breaks ? 'Weapon broken · −' + healthLost + ' HP' :
        healthLost ? '−' + healthLost + ' HP' + (result.blocked ? ' · ' + result.blocked + ' blocked' : '') :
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
          ScoundrelAudio.counter(card,result.next);
          fight.collapse(start+hit,x=>{
            burst(x,92,'dust',performance.now()-start);
            stage.dataset.phase=won ? 'won' : 'fallen';
          });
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
            const drops=StagePhysics.sample(460*pace,t=>({opacity:Math.min(1,t*12,(1-t)*10),
              left:(63-29*t)+'%',top:(38-3*t+17*t*t)+'%',transform:'rotate('+(62-45*t)+'deg)'}));
            motion(drop,drops,460,contact-400+i*58,'linear');
          }
          burst(34,53,'mint',contact);
        }
      } else {
        reading = 'Equipped · Power ' + result.next.power;
        arm([[0,...Guardian.ready],[.3,21,9,-90],[.58,20,4,-113],[.78,15,4,-126],[1,...Guardian.ready]],990,390);
        const socket=stage.querySelector('.guardian-weapon').parentNode;
        function catchWeapon(now) {
          const t=Math.max(0,Math.min(1,((now-start)/pace-220)/(contact-220)));
          const travel=t*t*(3-2*t),hand=socket.getScreenCTM(),size=Guardian.weaponSize(item);
          const goal=new DOMPoint((.5-item.grip[0])*size,(.5-item.grip[1])*size).matrixTransform(hand);
          const box=relic.getBoundingClientRect(),w=print.naturalWidth||1,h=print.naturalHeight||1;
          const original=Math.max(w,h)*Math.min(print.clientWidth/w,print.clientHeight/h);
          const endScale=size*Math.hypot(hand.a,hand.b)/Math.max(1,original);
          const dx=(goal.x-box.left-box.width/2)*travel;
          const dy=(goal.y-box.top-box.height/2)*travel-stage.clientHeight*.065*Math.sin(Math.PI*t);
          const angle=Math.atan2(hand.b,hand.a)*travel-.17*Math.sin(Math.PI*t);
          print.style.transform='translate('+dx+'px,'+dy+'px) rotate('+angle+'rad) scale('+(1+(endScale-1)*travel)+')';
          if(t<1) equipFrame=requestAnimationFrame(catchWeapon);
        }
        equipFrame=requestAnimationFrame(catchWeapon);
        burst(49,51,'brass',contact);
      }
      motion(relic,[{opacity:1},{opacity:0,transform:'translateY(8%)'}],280,1240);
    }

    cue(contact,() => {
      ScoundrelAudio.contact(card,before,result);
      stage.dataset.phase = 'impact';
      if (result.breaks) release(['blade','hilt'],contact);
      if (card.kind==='Weapon') {
        cancelAnimationFrame(equipFrame);
        opponent.querySelector('.encounter-relic').style.visibility='hidden';
      }
      if (board || !enemy) Guardian.update(host,result.next.power);
      if (board) {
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
      FighterRig.chantBeats.forEach((beat,index) => {
        cue(strike+beat,() => ScoundrelAudio.chant(card,index));
      });
      // The open hand reaches to break the fall. Let the elbow yield on
      // contact and settle the forearm beside the chest.
      arm([[0,...Guardian.ready],[.20,14,9,-104],[.46,19,13,-84],[.66,22,13,-71],
        [.77,18,14,-74],[.90,15.5,14,-78],[1,15,14,-78]],1000,strike);
      rotate(torso,[0,-6,3,10,5],900,strike);
      rotate(offhand,[0,-10,-14,6,19],940,strike);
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
      arm([[0,...Guardian.ready],[.32,22,5,-103],[.76,24,-9,-85],[1,24,-8,-84]],650,1840);
      rotate(torso,[0,-2,-4],600,1840);
      burst(36,24,'brass',2190);
    }
    if (won) cue(enemy ? 2230 : 2010,() => {
      stage.dataset.phase = 'won';
      if (caption) caption.textContent = 'Dungeon cleared';
    });
    // The result banner owns its own clock, even when combat motion is off.
    // Keep the cast in its final pose until opening the summary clears it.
    const fade = [{opacity:1},{offset:1-155/duration,opacity:1},{opacity:0}];
    const end = motion(field,holdFinalPose ? [{opacity:1},{opacity:1}] : fade,duration,0,'linear');
    const finished = holdFinalPose ? end.finished.catch(cancel) : end.finished.then(cancel,cancel);
    let stopped = false;
    function cancel() {
      if (stopped) return;
      stopped = true;
      for (const timer of timers) clearTimeout(timer);
      cancelAnimationFrame(equipFrame);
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
      }
      delete stage.dataset.encounter;
      delete stage.dataset.phase;
      delete stage.dataset.released;
      stage.removeAttribute('data-falling');
      Guardian.update(host,result.next.power);
    }
    return {finished,cancel};
  }
  return {play};
})();
