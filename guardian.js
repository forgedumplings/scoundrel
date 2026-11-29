// The guard's boots stay planted. His sword arm bends at the shoulder and elbow.
const Guardian = (() => {
  const states = new WeakMap();
  let sequence = 0;
  function mount(cell) {
    if (states.has(cell)) return;
    const id = 'scoundrel-guardian-' + (++sequence);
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
        </defs>
        <ellipse cx="36" cy="80" rx="24" ry="2.6" fill="#110d16" opacity=".55"/>
        <g class="guardian-figure" stroke="#312326" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
          <g class="guardian-legs">
            <path d="M26 49 40 50 36 60 34 72 28 72 26 60 22 56Z" fill="#64554a"/>
            <path d="M26 64 36 64 33 74l3 2-1 3-13 .5-.5-2.5L26 73Z" fill="#563c32"/>
            <path d="m29 65 5 .4m-10 12 8-.5" fill="none" stroke="#ca9e65" stroke-width="1"/>
            <path d="m25.6 67 4.2 2m-4.7.5 3.3 1.5m-.7-15.1 5.2 2.5m-4.5.3 3.2 1.6" fill="none" stroke="#382e2a" stroke-width=".65"/>
            <path d="M34 48q8-.8 13 4l-1 6-4 5 6 8-5 4-8-9-1-4 4-7-6 2Z" fill="#a68663"/>
            <path d="m39 67 6-4 5 8-2 2 1 2 6 .7 2.4 2.8q-4.4 1.9-13 .4l-2.1-4Z" fill="#6c4331"/>
            <path d="m41 68 5-3m-.5 9.8-.5 3m4.2-1.1 3.2.1" fill="none" stroke="#e4b77b" stroke-width="1"/>
          </g>
          <g class="guardian-torso">
            <path d="M24 29q-5 5-7 12L8 60l3 2 4-2 1 3q8-3 13-12l7-14-4-9Z" fill="#8f3442"/>
            <path d="M24 34q-3 12-11 23m11-14q-3 9-7 14" fill="none" stroke="#c57465" stroke-width=".9"/>
            <path d="m16 54-3.5 6m6-9.4-3.4 8.1m4.9-6.5-2.5 6.2m3.7-5.7-1.4 3.8" fill="none" stroke="#64353b" stroke-width=".65"/>
            <g class="guardian-back-arm">
              <path d="M23 31q-6 2-5 9l2 6 4 1 4-3-3-8Z" fill="#a14a4b"/>
              <path d="m20 44 5-1 5 5 5-3 2 2-4 5-4 1-7-4Z" fill="#ddd0a4"/>
            </g>
            <path d="M24 29q5-4 12-1l6 8-4 8 2 9-4 3-8-3-7 1 2-12-2-7Z" fill="#a33e44"/>
            <path d="m27 30 6 5 2 10-3 5-5-1 2-10-5-7Z" fill="#b85b50" stroke="none"/>
            <path d="m26 30 7 5 4-6m-5 8 2 7m-8-7 1 7m-5 7q8-3 15-1" fill="none" stroke="#e3bd7f" stroke-width="1.1"/>
            <path d="m22 47 16-2 .8 4-17.3 3Z" fill="#51392c"/>
            <path d="m24 40 1.1 3.4m-.8-1.2.8 2.1m9.7-8.2 1.2.8m-1.1 1 1.4.6m-1.2 1.2 1 .4m-9.9 11.8 4.5 1.4m-3 0 3.1 1.1" fill="none" stroke="#67383a" stroke-width=".55"/>
            <path d="m31 47 3.5-.6.5 2.2-3.5.7Z" fill="#d9b06e" stroke-width=".8"/>
            <path d="m27 28 2-6 7-2 1.3 7L34 31Z" fill="#c8a67a"/>
            <path d="M23 15q3-7 11-6l5 5-.2 3.8 3 3.5-2.9 1.1-1.5 4.2-3 .7-5-1.7-2.4-3.6-2.1-.7Z" fill="#eac797"/>
            <path d="M23 14q4-4 9-2l1 3-4 3-1 4-3-1-1.5 2.4q-3-3-1.6-5.5Z" fill="#64432d"/>
            <path d="m34.7 16.8 2.2.2m-1.1 5.6 2 .4m-8.2.6 1.4 2.3" stroke="#633f30" stroke-width=".95" fill="none"/>
            <path d="m34.3 18.1 2 .1m-8.3.8 1.3-.6-.1 1.6m3.3 3.2 1.1 1m.3-1 .8.8" fill="none" stroke="#67513a" stroke-width=".52"/>
            <circle cx="35.65" cy="18.23" r=".46" fill="#392d27" stroke="none"/>
            <path d="M21 14q-2-5 3-8l6-1 6 3 2 4-4 1.4-5-1.1-4 3.5Z" fill="#933d47"/>
            <path d="M19 15q7-5 20-4l3 1-1.2 2q-10-.8-16 3.5Z" fill="#ae7352"/>
            <path d="M25 10Q17 7 17 1c4.9-.3 9 2 11 7l-2.5.2 2.5 2.4Z" fill="#f2dfb1"/>
            <path d="M19 2.4q5 3 7.5 7" fill="none" stroke="#a58258" stroke-width=".8"/>
            <g class="guardian-upper-arm">
              <path d="M33 30q3-3.8 8-.9l2 4.6-2.7 3.6-5.8-.4-2.5-3Z" fill="#dab272"/>
              <path d="M33.8 30.4q3-2.5 6-.8m-6.4 3.1q3.7 2.2 8.4 1.1m-7.2.6q2.5 1.3 5.4.9" fill="none" stroke="#8e653f" stroke-width=".68"/>
              <path d="M36 35q2.7-1 5-.8l7.3 8.7 2 3.5-2.2 4-5-1-6.2-6.7Z" fill="#aa454a"/>
              <path d="m38 37 5.8 6.7m-2.6-8 4.8 6.1" fill="none" stroke="#e6aa78" stroke-width=".95"/>
              <g class="guardian-forearm">
                <path d="m44 46.5 5 1.4 8.5-7.5 3.6 3.6-9.5 9-3.5.4-3.4-2.3Z" fill="#e4c997"/>
                <path d="m49 48.2 3.2 2.5m0-5.3 3.4 2.6" fill="none" stroke="#866a4b" stroke-width=".9"/>
                <g class="guardian-weapon">
                  <image class="guardian-whole" preserveAspectRatio="xMidYMid meet"/>
                  <g class="guardian-fragments">
                    <image class="guardian-hilt" clip-path="url(#${id}-hilt)" preserveAspectRatio="xMidYMid meet"/>
                    <image class="guardian-blade" clip-path="url(#${id}-tip)" preserveAspectRatio="xMidYMid meet"/>
                  </g>
                </g>
                <path d="m55.8 40.5 2.7-2.7 2.7-.1 1.1 1.2-1.2 1.5.8 1.6-1.6 2.1-2.4.2Z" fill="#c99e6a"/>
                <path d="m57.7 40 2.5 1.4m-1.3-2.7 2.2 1.4" fill="none" stroke="#6b4b36" stroke-width=".7"/>
              </g>
            </g>
          </g>
        </g>
      </svg>
      <span class="guardian-opponent"></span>
      <span class="guardian-contact"></span>`;
    cell.append(stage);
    const grab = name => stage.querySelector('.guardian-' + name);
    states.set(cell,{stage,upper:grab('upper-arm'),forearm:grab('forearm'),rear:grab('back-arm'),
      torso:grab('torso'),weapon:grab('weapon'),whole:grab('whole'),pieces:grab('fragments'),
      hilt:grab('hilt'),tip:grab('blade'),flash:grab('contact'),opponent:grab('opponent'),
      displayed:null,power:0,action:null});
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
    const size = 19 + (item.scale - .46) * 47;
    view.weapon.dataset.weapon = item.name;
    for (const image of [view.whole,view.hilt,view.tip]) {
      image.setAttribute('x',59.3 - size * gripX);
      image.setAttribute('y',41.2 - size * gripY);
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
      play(node,angles.map((angle,i) => ({offset:positions[i],transform:'rotate('+angle+'deg)'})));
    }
    // A fighter with empty hands brings both forearms up to protect the face.
    const armed = kind !== 'flinch';
    rotate(view.upper,armed ? [0,5,-18,6,9,-14,-8,0] : [0,3,-7,-18,-23,-38,-13,0]);
    rotate(view.forearm,armed ? [0,-5,-27,-9,-7,-24,-11,0] : [0,-1,-15,-46,-58,-44,-14,0]);
    rotate(view.rear,armed ? [0,-5,8,20,22,5,-2,0] : [0,-4,-14,-35,-46,-32,-12,0]);
    const recoil = kind === 'parry' && !result.damage ? 3 : 8;
    rotate(view.torso,[0,-1,1.5,2.5,2.5,-recoil,-recoil*.45,0]);
    play(view.flash,[
      {offset:0,opacity:0,transform:'scale(.4)'},{offset:.59,opacity:0,transform:'scale(.4)'},
      {offset:.625,opacity:.95,transform:'scale(1)'},{offset:.69,opacity:.47,transform:'scale(.8)'},
      {offset:.75,opacity:0,transform:'scale(.55)'},{offset:1,opacity:0}
    ]);
    if (kind === 'break') {
      play(view.whole,[{offset:0,opacity:1},{offset:.619,opacity:1},{offset:.62,opacity:0},{offset:1,opacity:0}]);
      play(view.pieces,[{offset:0,opacity:0},{offset:.619,opacity:0},{offset:.62,opacity:1},{offset:1,opacity:1}]);
      play(view.tip,[{offset:0,transform:'none'},{offset:.62,transform:'none'},
        {offset:.78,transform:'translate(8px,-6px) rotate(32deg)',opacity:1},
        {offset:1,transform:'translate(15px,18px) rotate(85deg)',opacity:0}]);
      play(view.hilt,[{offset:0,opacity:1},{offset:.8,opacity:1},{offset:.96,opacity:0},{offset:1,opacity:0}]);
    }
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
  return {mount,update,opponent,defend};
})();
