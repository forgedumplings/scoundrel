const TableMotion = (() => {
  const active = new WeakMap();
  const deals = new WeakMap();
  const symbols = {club:'♣',spade:'♠',diamond:'♦',heart:'♥',joker:'★'};
  const itemPace = .675;
  const motionKey = 'scoundrel-web.full-motion.v1';
  let motionPreference = null;
  try { motionPreference = localStorage.getItem(motionKey); } catch { /* Use the default for this visit. */ }
  const compactMotion = () => motionPreference === 'off';
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const at = (p,dx=0,dy=0) => ({x:p.x+dx,y:p.y+dy});
  const between = (a,b,t) => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  function create(cls,parent,content) {
    const node = document.createElement('span');
    node.className = cls;
    if (content !== undefined) node.textContent = content;
    parent.append(node);
    return node;
  }
  function print(parent,suit,mark) {
    const ink = create('fx-print',parent,suit === 'joker' ? mark || symbols.joker : '');
    ink.dataset.suit = suit;
  }
  function printItem(parent,item) {
    parent.style.setProperty('--fx-item-scale',item.scale);
    const image=document.createElement('img');
    image.className='fx-item-print';
    image.alt='';
    image.src=item.image;
    parent.append(image);
  }
  function pose(offset,point,angle=0,scale=1,opacity=1) {
    return {offset,opacity,transform:`translate(${point.x}px,${point.y}px) translate(-50%,-50%) rotate(${angle}deg) scale(${scale})`};
  }
  function waypoint(offset,point,angle=0,scale=1,opacity=1) {
    return [offset,point.x,point.y,angle,scale,opacity];
  }
  function move(node,keys,duration,delay=0) {
    const length=duration*itemPace;
    const frames=StagePhysics.sample(length,t=>{
      const v=col=>StagePhysics.curve(keys,t,col);
      return pose(t,{x:v(1),y:v(2)},v(3),v(4),v(5));
    });
    return node.animate(frames,{duration:length,delay:delay*itemPace,easing:'linear',fill:'both'});
  }
  function duel(root,source,card,enemy,before,result,duration,start) {
    const opponent=Guardian.opponent(root);
    const stage=opponent?.closest('.guardian-stage');
    if (!stage) return {cancel(){}};
    stage.dataset.dueling=card.id;
    const mount=create('duel-enemy',opponent);
    const sourceImage=source?.querySelector('.enemy-portrait');
    // The old card was replaced by render(). Reuse its decoded print to start
    // the encounter in the very first frame, even on a slower connection.
    const print=sourceImage && !sourceImage.isConnected ? sourceImage : new Image();
    print.className='enemy-portrait duel-print';
    if (!print.src) print.src=enemy.image;
    print.alt='';
    mount.append(print);
    const field=create('duel-field',stage);
    field.setAttribute('aria-hidden','true');
    const fighter=FighterRig.animate(mount,card.id,'strike',duration,result.next.health ? 'fallen' : 'victory',start);
    const guardian=Guardian.defend(root,before.power,result,duration);
    const animations=[];
    const mark=enemy.weapon.toLowerCase();
    const cancelVolley=card.id==='jk1' ? BellJester.volley(field,mount,print,duration,start,result.blocked || result.breaks) : null;
    const ranged=enemy.style==='bow' || enemy.style==='magic';
    if (ranged) {
      let type='arrow';
      if (mark==='sling') type='stone';
      else if (mark==='crossbow') type='bolt';
      else if (enemy.style==='magic') type='spell';
      const arrow=create('duel-missile duel-'+type,field);
      const rect=stage.getBoundingClientRect(), box=mount.getBoundingClientRect();
      const fit=print.naturalWidth ? Math.min(box.width/print.naturalWidth,box.height/print.naturalHeight) : 1;
      const w=(print.naturalWidth || box.width)*fit;
      const h=(print.naturalHeight || box.height)*fit;
      // A projectile is positioned by its center. Match it to the shaft
      // still lying between the bow and the archer's drawing hand.
      const points={'4c':[.33,.34],'9c':[.33,.33],'9s':[.33,.28],'4s':[.28,.20],
        '3c':[.91,.08],qc:[.17,.15],qs:[.12,.18],jk2:[.14,.20]};
      const [x,y]=points[card.id];
      const start={x:box.left-rect.left+(box.width-w)/2+x*w,y:box.bottom-rect.top-h+y*h};
      const block={x:rect.width*(result.blocked || result.breaks ? .425 : .33),y:rect.height*.49};
      const release=type==='arrow' || type==='bolt' ? .496 : .468;
      const travel=duration*(.624-release),arc=rect.height*(type==='stone' ? .075 : .019);
      const dx=block.x-start.x,dy=block.y-start.y;
      const path=StagePhysics.sample(travel,t=>{
        const p=between(start,block,t);p.y-=4*arc*t*(1-t);
        const angle=Math.atan2(dy-4*arc*(1-2*t),dx)*180/Math.PI;
        return pose(t,p,angle,.85+.15*Math.sin(t*Math.PI),Math.min(1,t*16,(1-t)*25));
      });
      animations.push(arrow.animate(path,{duration:travel,delay:duration*release,fill:'both',easing:'linear'}));
    }
    // Keep the two fighters and missile on the same clock on a cold draw,
    // when separating the original engraving may take a rendering frame.
    const startTime=start ?? performance.now();
    for (const animation of [...animations,...stage.querySelector('.guardian-player').getAnimations({subtree:true})]) animation.startTime=startTime;
    let stopped=false;
    function cancel() {
      if (stopped) return;
      stopped=true;
      cancelVolley?.();
      fighter.cancel();
      guardian?.cancel();
      for (const animation of animations) animation.cancel();
      mount.remove();
      field.remove();
      delete stage.dataset.dueling;
    }
    return {cancel,collapse:(start,impact)=>fighter.collapse(start,impact)};
  }
  function cardCopy(source) {
    const copy = source.cloneNode(true);
    copy.removeAttribute('data-card');
    copy.removeAttribute('data-ambient-enter');
    copy.removeAttribute('data-idling');
    copy.querySelectorAll('.rig-surface').forEach(node=>node.remove());
    copy.querySelector('.rig-underprint')?.classList.remove('rig-underprint');
    copy.removeAttribute('aria-describedby');
    copy.removeAttribute('data-slot');
    copy.disabled = true;
    copy.tabIndex = -1;
    copy.classList.remove('is-inspected');
    return copy;
  }
  function clearDeals(root) {
    const pending = deals.get(root);
    if (!pending) return;
    for (const cancel of pending) cancel();
    deals.delete(root);
  }
  function finishPlay(root) {
    ScoundrelAudio.stopAction();
    const current = active.get(root);
    if (current) {
      clearTimeout(current.timer);
      current.gesture?.cancel();
      for (const motion of current.scene.getAnimations?.({subtree:true}) || []) motion.cancel();
      current.scene.remove();
      active.delete(root);
    }
  }
  function clear(root) {
    finishPlay(root);
    clearDeals(root);
  }
  function prepare(root) {
    root.addEventListener('scoundrel:menu',event => {
      if (event.detail) clear(root);
    });
    const control = root.querySelector('[data-motion-toggle]');
    const setPreference = () => {
      const on = !compactMotion();
      root.dataset.cardMotion = on ? 'full' : 'reduced';
      control?.setAttribute('aria-pressed',String(on));
      root.toggleAttribute('data-stage-layout',GameMenu.focusEnabled());
    };
    root.addEventListener('scoundrel:combat-focus',() => { clear(root); setPreference(); });
    control?.addEventListener('click',() => {
      motionPreference = compactMotion() ? 'on' : 'off';
      try { localStorage.setItem(motionKey,motionPreference); } catch { /* Still works for this visit. */ }
      clear(root);
      setPreference();
    });
    window.addEventListener('storage',event => {
      if (event.key !== null && event.key !== motionKey) return;
      motionPreference = event.newValue;
      clear(root);
      setPreference();
    });
    setPreference();
  }
  function play({root,source,sourceRect,card,before,result,status,holdFinalPose=false}) {
    const layer = root && root.querySelector('.fx-layer');
    if (!card || !result) return;
    const bounds = layer?.getBoundingClientRect();
    if (!sourceRect || !bounds?.width || !bounds.height) {
      ScoundrelAudio.quickPlay(card,before,result);
      return;
    }
    const scene = create('table-fx',layer);
    scene.setAttribute('aria-hidden','true');
    const hold = {scene,timer:null};
    active.set(root,hold);
    const full = !compactMotion() && Boolean(scene.animate);
    const large = full && GameMenu.focusEnabled();
    const terminal = status === 'won' || status === 'lost';
    if (full && (large || card.kind === 'Enemy' || terminal)) {
      hold.gesture = Encounter.play({root,source,card,before,result,status,large,duel,holdFinalPose});
      if (holdFinalPose) return hold.gesture.finished;
      return hold.gesture.finished.then(() => {
        if (active.get(root) === hold) {
          scene.remove();
          active.delete(root);
        }
      });
    }
    if (!full) ScoundrelAudio.quickPlay(card,before,result);
    if (card.kind === 'Enemy' || (terminal && !full)) {
      scene.remove();
      active.delete(root);
      return;
    }
    hold.timer = setTimeout(()=>{scene.remove();if(active.get(root)===hold) active.delete(root);},1150);
    const inside = (p,padX=27,padY=27) => ({x:clamp(p.x,padX,bounds.width-padX),y:clamp(p.y,padY,bounds.height-padY)});
    const anchor = (name,fallback) => {
      const node = root.querySelector(`[data-stat="${name}"] .stat-value`);
      if (!node) return fallback;
      const box = node.getBoundingClientRect();
      return inside({x:box.left-bounds.left+box.width/2,y:box.top-bounds.top+box.height/2});
    };
    const origin = inside({x:sourceRect.left-bounds.left+sourceRect.width/2,y:sourceRect.top-bounds.top+sourceRect.height*.47});
    const hp = anchor('health',inside(at(origin,-52,-70)));
    const gear = anchor('power',inside(at(origin,50,-70)));
    const raised = inside(at(origin,0,-32));
    const label = card.suit==='joker' ? (card.face && card.face!=='JOKER' ? card.face : 'Jkr') : String(card.face ?? card.rank);
    const mark = card.symbol || symbols[card.suit] || '★';
    const stamp = label + mark;
    const strengthStamp = label === String(card.rank) ? stamp : `${stamp} · ${card.rank}`;
    function note(text,p,delay,kind='') {
      const node=create('fx-note '+kind,scene,text);
      const xpad=Math.min(node.offsetWidth/2+3,bounds.width/2);
      const target=inside(at(p,0,27),xpad,16);
      if (compactMotion() || !node.animate) {
        node.style.opacity = '1';
        node.style.transform = pose(0,target).transform;
        return;
      }
      move(node,[waypoint(0,at(target,0,6),0,.95,0),waypoint(.12,target),waypoint(.86,target),waypoint(1,at(target,0,-6),0,.98,0)],775,delay);
    }
    const power = result.next?.power ?? card.rank;
    if (compactMotion() || !scene.animate) {
      if (card.kind==='Potion') note(result.healed ? `+${result.healed} HP` : 'No healing',hp,0,'fx-gain');
      else note(`Power ${power}`,gear,0);
      return;
    }
    const red = card.suit==='heart'||card.suit==='diamond';
    const paper = create(source ? 'fx-card-shell' : 'fx-paper'+(red?' is-red':''),scene);
    if (source) {
      // The rules can now remove/refill the slot. The selected card keeps its
      // original artwork and dimensions for the entire lift-off animation.
      paper.style.width = sourceRect.width+'px';
      paper.style.height = sourceRect.height+'px';
      paper.append(cardCopy(source));
    } else {
      create('fx-corner',paper,stamp);print(paper,card.suit,mark);create('fx-corner flip',paper,stamp);
    }
    const center = {x:sourceRect.left-bounds.left+sourceRect.width/2,y:sourceRect.top-bounds.top+sourceRect.height/2};
    const item = typeof ItemArt!=='undefined' ? ItemArt.get(card) : null;
    move(paper,[waypoint(0,center),waypoint(.22,at(center,-2,-11),-4,1.045),waypoint(.53,at(center,-4,-15),-7,.93,.9),waypoint(1,at(center,0,-21),-11,.68,0)],520);
    const actor=create('fx-actor',scene);
    if (item) {
      actor.classList.add('fx-item');
      printItem(actor,item);
    } else print(actor,card.suit,mark);
    create('fx-seal',actor,strengthStamp);
    const effect = (cls) => create(cls,scene);
    function impact(place,kind,delay,size=1) {
      const ring = effect('fx-impact '+kind);
      move(ring,[waypoint(0,place,0,.34*size,0),waypoint(.17,place,0,.68*size,.98),waypoint(.48,place,0,1.05*size,.92),waypoint(1,place,0,1.48*size,0)],335,delay);
    }
    if (card.kind==='Potion') {
      if (!result.healed) {
        actor.classList.add('fx-dry');
        const stop=inside(at(between(raised,hp,.70),0,-8));
        move(actor,[waypoint(0,origin,0,.58,0),waypoint(.22,raised,3,.98),waypoint(.54,stop,-12),
          waypoint(.74,stop,-6,.93,.66),waypoint(1,at(stop,0,6),0,.80,0)],620,25);
        note('No healing',hp,360);
        ScoundrelAudio.contact(card,before,result,360*itemPace/1000);
        return;
      }
      const life=result.healed/11;
      let healingBeat;
      if (card.rank===2) {
        const crest=inside(at(between(raised,hp,.61),0,-35));
        move(actor,[waypoint(0,origin,0,.6,0),waypoint(.2,raised,0,1),waypoint(.54,crest,4,.94),
          waypoint(.77,hp,0,.82),waypoint(.84,hp,0,1.08,.76),waypoint(1,hp,0,.35,0)],575,28);
        healingBeat=465;
      } else {
        const duration=720+(card.rank-3)*23;
        const size=actor.offsetHeight;
        const pour=inside(at(hp,size*.43+8,-30));
        const crest=inside(at(between(raised,pour,.56),0,-22));
        move(actor,[waypoint(0,origin,0,.55,0),waypoint(.16,raised,8,.99),waypoint(.40,crest,-6,1.01),
          waypoint(.53,pour,-16),waypoint(.64,pour,-74,1.02),waypoint(.84,pour,-72,1.02),waypoint(1,at(pour,3,-4),-17,.8,0)],duration,28);
        const spout=inside(at(pour,-size*.38,-size*.11),6,6);
        const drops=Math.ceil(result.healed/2);
        for (let i=0;i<drops;i++) {
          const drop=effect('fx-drop');
          const curve=between(spout,hp,.47);
          const dropSize=.66+life*.48;
          move(drop,[waypoint(0,spout,-26,.3,0),waypoint(.22,between(spout,curve,.6),-18,.8*dropSize),
            waypoint(.64,curve,-8,dropSize),waypoint(1,hp,0,.5,0)],155,28+duration*.61+i*31);
        }
        healingBeat=28+duration*.61+145;
      }
      impact(hp,'fx-mend',healingBeat,.52+life*.83);
      ScoundrelAudio.contact(card,before,result,healingBeat*itemPace/1000);
      note(`+${result.healed} HP`,hp,healingBeat+16,'fx-gain');
    } else {
      const weight=(card.rank-2)/12;
      const duration=550+weight*375;
      const lift=inside(at(raised,0,-weight*20));
      const arc=inside(at(between(lift,gear,.58),12+weight*25,-14-weight*23));
      const socket=inside(at(gear,0,4+weight*6));
      move(actor,[waypoint(0,origin,-18-42*weight,.6,0),waypoint(.19,lift,-12-27*weight,.97),
        waypoint(.34,lift,-6-35*weight,1.04),waypoint(.57,arc,13+weight*22,1.08),
        waypoint(.74,socket,2+weight*7,1.03),waypoint(.84,gear,-4*weight,1),waypoint(.90,gear,0,.98),
        waypoint(1,gear,0,.85,0)],duration,25);
      const equipBeat=25+duration*.74;
      ScoundrelAudio.contact(card,before,result,equipBeat*itemPace/1000);
      for(const tilt of [-18,18]) {
        const band=effect('fx-bind');
        band.style.width=(28+weight*43)+'px';
        move(band,[waypoint(0,at(gear,0,5),tilt,1.28,0),waypoint(.35,at(gear,0,4),tilt,.95,.92),waypoint(.65,at(gear,0,2),tilt,.78,.8),waypoint(1,gear,tilt,.58,0)],252,equipBeat-44);
      }
      impact(gear,'fx-parry',equipBeat,.47+weight*.93);
      note(`Power ${power}`,gear,equipBeat+32);
    }
  }
  function deal({root,faces,onFirst}) {
    if (faces?.length) ScoundrelAudio.deal(faces.length);
    if (!root || !faces || !Element.prototype.animate || compactMotion()) return;
    clearDeals(root);
    const layer = root.querySelector('.fx-layer');
    if (!layer || !layer.getClientRects().length) return;
    const bounds = layer.getBoundingClientRect();
    const deck = root.querySelector('.mini-deck')?.getBoundingClientRect();
    const start = deck ? {x:deck.left+deck.width/2-bounds.left,y:deck.top+deck.height/2-bounds.top} : {x:bounds.width*.25,y:bounds.height*.2};
    const pending = new Set();
    deals.set(root,pending);
    let i=0;
    for (const face of faces) {
      if (!face || !face.animate || !root.contains(face)) continue;
      const box=face.getBoundingClientRect();
      const end={x:box.left+box.width/2-bounds.left,y:box.top+box.height/2-bounds.top};
      const delay=i++*58;
      const place=face.parentElement;
      place.dataset.inFlight='';
      const shell=create('fx-deal-shell fx-card-back',layer);
      shell.style.width=box.width+'px';
      shell.style.height=box.height+'px';
      const options={duration:350,delay,easing:'linear',fill:'both'};
      const motion=shell.animate([
        {...pose(0,start,-12,.10,0),easing:'ease-out'},
        {...pose(.12,between(start,end,.12),-15,.25),easing:'cubic-bezier(.25,.45,.26,.98)'},
        pose(.82,end,0,1),
        {offset:1,opacity:1,transform:'translate('+end.x+'px,'+end.y+'px) translate(-50%,-50%) scaleX(.02)'}
      ],options);
      let flip;
      const finish=()=>{
        motion.onfinish=null;
        motion.cancel();
        flip?.cancel();
        delete place.dataset.inFlight;
        shell.remove();
        pending.delete(finish);
      };
      pending.add(finish);
      motion.onfinish=()=>{
        shell.remove();
        delete place.dataset.inFlight;
        if(onFirst) {onFirst(face);onFirst=null;}
        flip=face.animate([{transform:'perspective(700px) rotateY(-88deg)'},{transform:'perspective(700px) rotateY(0deg)'}],
          {duration:115,easing:'cubic-bezier(.2,.67,.32,1)'});
        flip.onfinish=finish;
      };
    }
  }
  return {play,deal,clear,finishPlay,prepare};
})();
