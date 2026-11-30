// The guard's boots stay planted. His sword arm bends at the shoulder and elbow.
const Guardian = (() => {
  const states = new WeakMap();
  let sequence = 0;
  const ready = [17.5,10.8,-91];
  const weaponSize=item=>19+(item.scale-.46)*47;
  const rotation = angle => 'rotate(' + angle + 'deg)';
  const joints = view => [view.upper,view.forearm,view.wrist];
  // Poses specify the wrist relative to the shoulder and the glove's bearing.
  // Solve the two fixed-length bones on the elbow-down side of the target.
  function angles([x,y,bearing]) {
    const upper=15.1, lower=12.1, degrees=180/Math.PI;
    const d=Math.min(upper+lower-.08,Math.max(upper-lower+.08,Math.hypot(x,y)));
    const shoulder=(Math.atan2(y,x)+Math.acos((upper*upper+d*d-lower*lower)/(2*upper*d)))*degrees-90;
    const elbow=-Math.acos((d*d-upper*upper-lower*lower)/(2*upper*lower))*degrees;
    const wrist=Math.min(36,Math.max(-36,bearing-shoulder-elbow));
    return [shoulder,elbow,wrist];
  }
  function arm(root,poses,duration,delay=0,start=document.timeline.currentTime) {
    const keys=StagePhysics.sample(duration,t=>({angles:angles([1,2,3].map(col=>StagePhysics.curve(poses,t,col)))}));
    return joints(state(root)).map((joint,i)=>{
      const frames=keys.map(key=>({offset:key.offset,transform:rotation(key.angles[i])}));
      const track=joint.animate(frames,{duration,delay,fill:'forwards',easing:'linear'});
      if (start!==null) track.startTime=start;
      return track;
    });
  }
  function mount(cell) {
    if (states.has(cell)) return;
    const id = 'scoundrel-guardian-' + (++sequence);
    const feather='M17 0H39.1L39.6 5.4 40.9 6.5 39.2 6.5 37.7 6.52 35 7.2 33.1 8.2 32.1 9.1 26 10.1 17 12Z';
    const stage = document.createElement('span');
    stage.className = 'guardian-stage';
    stage.setAttribute('aria-hidden','true');
    stage.innerHTML = `
      <svg class="guardian-backdrop" viewBox="0 0 160 80" preserveAspectRatio="none" aria-hidden="true">
        <path d="M3 74 Q79 71 157 74 M15 76 Q80 74 143 76" fill="none" stroke="#ba9a69" stroke-width=".65"/>
        <g fill="none" stroke="#a58e6a" stroke-width=".65" opacity=".53">
          <path d="M110 69V48q0-17 15-25 15 8 15 25v21 M114 68V48q0-14 11-21 11 7 11 21v20 M112 40l4 1m4-14 2 5m7-5-1 5m7 7 3-2m-3 14h5m-5 10h5m-30-9h4m-4 9h4"/>
          <path d="M9 63h6m131-4h7m-9-5h4m-128 14h6"/>
        </g>
      </svg>
      <svg class="guardian-player" viewBox="0 0 89 85" aria-hidden="true">
        <defs>
          <clipPath id="${id}-hilt" clipPathUnits="objectBoundingBox"><path d="M0 0.11 .45 .52 .49 .48 .53 .56 1 .98V1H0Z"/></clipPath>
          <clipPath id="${id}-tip" clipPathUnits="objectBoundingBox"><path d="M0 0H1V.98L.53 .56 .49 .48 .45 .52 0 .11Z"/></clipPath>
          <clipPath id="${id}-rear-thigh"><path d="M0 0H89V51L25 53 20 53 0 48Z"/><circle cx="22" cy="52" r="2.2"/></clipPath>
          <clipPath id="${id}-rear-shin"><path d="M0 49 21 51 25 51 89 48V85H0Z"/><circle cx="22" cy="52" r="2.2"/></clipPath>
          <clipPath id="${id}-lead-thigh"><path d="M0 0H89V49L55 53.4 48 54 0 60Z"/><circle cx="52.5" cy="52.5" r="2.3"/></clipPath>
          <clipPath id="${id}-lead-shin"><path d="M0 57 49 52 54 50.3 89 46V85H0Z"/><circle cx="52.5" cy="52.5" r="2.3"/></clipPath>
          <clipPath id="${id}-plume"><path d="${feather}"/></clipPath>
          <clipPath id="${id}-coat"><path clip-rule="evenodd" d="M0 0H89V85H0Z ${feather} M22.9 41.35h2.9v2.5h-2.9Z"/><circle cx="39.5" cy="6.1" r="1.4"/></clipPath>
          <linearGradient id="${id}-breeches" x2=".9" y2="1" gradientUnits="objectBoundingBox">
            <stop stop-color="#231c22"/><stop offset=".45" stop-color="#514345"/><stop offset="1" stop-color="#30252a"/>
          </linearGradient>
        </defs>
        <ellipse class="guardian-shadow" cx="37" cy="79" rx="26" ry="1.7" fill="#493829" opacity=".22"/>
        <g class="guardian-figure">
          <g class="guardian-waist">
            <path d="M29.4 36.3Q35 37.4 42 36.4Q45 37.6 45.9 42.6L43.2 45.1Q39 45.8 36.7 43.9Q33.7 46 30.6 44.9Q28.3 42 29.4 36.3Z" fill="url(#${id}-breeches)" stroke="#30242a" stroke-width=".55"/>
            <path d="m32 39 2 3.5m6.5-3-.9 3.9" fill="none" stroke="#796354" stroke-width=".55"/>
          </g>
          <g class="guardian-rear-leg">
            <g class="guardian-rear-shin"><image clip-path="url(#${id}-rear-shin)" href="./assets/duelist/rear-boot.webp" x="8.84" y="38.46" width="28.49" height="41.20"/></g>
            <image clip-path="url(#${id}-rear-thigh)" href="./assets/duelist/rear-boot.webp" x="8.84" y="38.46" width="28.49" height="41.20"/>
          </g>
          <g class="guardian-lead-leg">
            <g class="guardian-lead-shin"><image clip-path="url(#${id}-lead-shin)" href="./assets/duelist/lead-boot.webp" x="36.1" y="37.84" width="32.11" height="40.04"/></g>
            <image clip-path="url(#${id}-lead-thigh)" href="./assets/duelist/lead-boot.webp" x="36.1" y="37.84" width="32.11" height="40.04"/>
          </g>
          <g class="guardian-torso">
            <image class="guardian-cloak" href="./assets/duelist/cloak.webp" x="3.45" y="18.67" width="24.64" height="22.71"/>
            <image class="guardian-offhand" href="./assets/duelist/offhand.webp" x="45.49" y="19.13" width="11.94" height="16.17"/>
            <g class="guardian-plume"><image clip-path="url(#${id}-plume)" href="./assets/duelist/coat.webp" x="3.30" y="1.96" width="54.29" height="41.81"/></g>
            <image clip-path="url(#${id}-coat)" href="./assets/duelist/coat.webp" x="3.30" y="1.96" width="54.29" height="41.81"/>
            <g transform="translate(31.7 24.9)">
              <g class="guardian-upper-arm">
                <image href="./assets/duelist/sleeve.webp" x="-5.85" y="-3.8" width="12.45" height="19.49"/>
                <g transform="translate(0 15.1)"><g class="guardian-forearm">
                  <image href="./assets/duelist/bracer.webp" x="-4.04" y="-2.1" width="8.12" height="14.88"/>
                  <g transform="translate(0 12.1)"><g class="guardian-wrist">
                    <g transform="translate(.55 3.75) rotate(99)">
                      <g class="guardian-weapon">
                        <image class="guardian-whole" preserveAspectRatio="xMidYMid meet"/>
                        <g class="guardian-fragments">
                          <image class="guardian-hilt" clip-path="url(#${id}-hilt)" preserveAspectRatio="xMidYMid meet"/>
                          <image class="guardian-blade" clip-path="url(#${id}-tip)" preserveAspectRatio="xMidYMid meet"/>
                        </g>
                      </g>
                    </g>
                    <image href="./assets/duelist/glove.webp" x="-2.55" y="-1.35" width="5.32" height="7.38"/>
                  </g></g>
                </g></g>
              </g>
            </g>
          </g>
        </g>
      </svg>
      <span class="guardian-opponent"></span>
      <span class="guardian-contact"></span>`;
    cell.append(stage);
    const grab = name => stage.querySelector('.guardian-' + name);
    const view = {stage,upper:grab('upper-arm'),forearm:grab('forearm'),wrist:grab('wrist'),
      lead:grab('lead-leg'),offhand:grab('offhand'),
      torso:grab('torso'),weapon:grab('weapon'),whole:grab('whole'),pieces:grab('fragments'),
      hilt:grab('hilt'),tip:grab('blade'),flash:grab('contact'),opponent:grab('opponent'),
      displayed:null,power:0,action:null};
    states.set(cell,view);
    angles(ready).forEach((a,i) => joints(view)[i].style.transform = rotation(a));
  }
  function state(root) { return states.get(root) || states.get(root.querySelector('[data-stat="power"]')); }
  function equip(view,power) {
    if (view.displayed === power) return;
    view.displayed = power;
    const item = ItemArt.weapon(power);
    view.weapon.style.display = item ? '' : 'none';
    if (!item) {
      view.weapon.removeAttribute('data-weapon');
      for (const image of [view.whole,view.hilt,view.tip]) image.removeAttribute('href');
      return;
    }
    // Coordinates are the centre of each painted grip in its fitted square.
    const [gripX,gripY] = item.grip;
    StagePhysics.prepareWeapon(item);
    const size = weaponSize(item);
    view.weapon.dataset.weapon = item.name;
    for (const image of [view.whole,view.hilt,view.tip]) {
      image.setAttribute('x',-size * gripX);
      image.setAttribute('y',-size * gripY);
      image.setAttribute('width',size);
      image.setAttribute('height',size);
      image.setAttribute('href',item.image);
    }
  }
  function update(root,power) {
    const view = state(root);
    if (!view) return;
    view.stage.parentElement.toggleAttribute('data-unarmed',!power);
    view.power = power;
    if (!view.action) equip(view,power);
  }
  function opponent(root) { return state(root)?.opponent; }
  function defend(root,power,result,duration=1000) {
    const view = state(root);
    if (!view) return;
    view.action?.cancel();
    equip(view,power);
    const kind = result.breaks ? 'break' : result.blocked ? 'parry' : 'flinch';
    view.stage.dataset.defending = kind;
    const anims = [];
    const start = performance.now();
    const positions = [0,.25,.44,.57,.62,.70,.83,1];
    function play(node,frames) {
      const animation = node.animate(frames,{duration,fill:'both',easing:'linear'});
      // The planted enemy uses this same clock. A delayed first paint must
      // not push the blade break beyond its point of contact.
      animation.startTime = start;
      anims.push(animation);
    }
    function rotate(node,angles) {
      const keys=angles.map((angle,i)=>[positions[i],angle]);
      play(node,StagePhysics.sample(duration,t=>({transform:rotation(StagePhysics.curve(keys,t))})));
    }
    const armed = kind !== 'flinch';
    const guard = armed
      ? [ready,[16,11,-100],[13,4,-117],[18,1,-116],[20,0,-119],[14,4,-112],[16,8,-104],ready]
      : [ready,[16,11,-99],[13,8,-112],[11,4,-122],[10,2,-128],[9,3,-128],[13,7,-110],ready];
    anims.push(...arm(root,guard.map((point,i)=>[positions[i],...point]),duration,0,start));
    const recoil = kind==='parry' && !result.damage ? 3 : 8;
    rotate(view.torso,[0,-2,-4,1,2,-recoil,-recoil*.45,0]);
    rotate(view.offhand,armed ? [0,-1,-3,-6,-8,-5,-2,0] : [0,-4,-9,-15,-19,-12,-4,0]);
    play(view.lead,positions.map((offset,i)=>({offset,transform:'scaleY('+[1,.99,.97,.96,.95,.96,.985,1][i]+')'})));
    play(view.flash,[
      {offset:0,opacity:0,transform:'scale(.4)'},{offset:.59,opacity:0,transform:'scale(.4)'},
      {offset:.625,opacity:.95,transform:'scale(1)'},{offset:.69,opacity:.47,transform:'scale(.8)'},
      {offset:.75,opacity:0,transform:'scale(.55)'},{offset:1,opacity:0}
    ]);
    const action = {cancel};
    view.action = action;
    const timer = setTimeout(cancel,duration);
    function cancel() {
      if (view.action !== action) return;
      clearTimeout(timer);
      for (const anim of anims) anim.cancel();
      view.action = null;
      delete view.stage.dataset.defending;
      equip(view,view.power);
    }
    return action;
  }
  return {mount,update,opponent,defend,arm,ready,weaponSize};
})();
