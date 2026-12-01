/* Falling bodies run in actor space. Positive y points down and the floor is y=0. */
window.BrazierFalls = (() => {
  'use strict';
  const rate = 120;
  const dt = 1 / rate;
  const duration = 1.75;
  // A standing 1.8 m character occupies roughly 90 rig units.
  const gravity = 500;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const xy = p => ({x:p.x, y:p.y});
  const blendPoint = (a, b, t) => ({x:mix(a.x,b.x,t), y:mix(a.y,b.y,t)});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const turn = (a,b,c) => Math.atan2(
    (b.x-a.x)*(c.y-b.y) - (b.y-a.y)*(c.x-b.x),
    (b.x-a.x)*(c.x-b.x) + (b.y-a.y)*(c.y-b.y)
  );
  const mass = {pelvis:5.5, neck:2.2, head:3.4, Shoulder:1.9, Hip:1.9,
    Elbow:1.05, Wrist:.55, Hand:.45, Knee:1.9, Ankle:1.2, Toe:.5};
  const sides = ['near','far'];
  const torsoNames = ['pelvis','neck','nearShoulder','farShoulder','nearHip','farHip'];

  function particle(point, weight, radius, vx = 0, vy = 0) {
    return {x:point.x, y:point.y, ox:point.x, oy:point.y, vx, vy, weight,
      inverse:1/weight, radius, downward:0};
  }
  function advance(p, drag) {
    p.ox=p.x; p.oy=p.y;
    p.vx *= drag;
    p.vy = p.vy * drag + gravity * dt;
    p.downward=p.vy;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  function surface(p) { p.y = Math.min(p.y,-p.radius); }
  function finishStep(p, friction, bounce) {
    p.vx=(p.x-p.ox)*rate;
    p.vy=(p.y-p.oy)*rate;
    if (p.paintedContact) p.vx*=.94;
    if (p.y >= -p.radius-.02) {
      p.vx *= friction;
      if (Math.abs(p.vx)<.8) p.vx=0;
      p.vy=p.downward>45 ? -p.downward*bounce : Math.min(0,p.vy);
    }
  }
  function link(a,b) { return {a,b,length:distance(a,b)}; }
  function dampSwing({a,b},amount) {
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    const nx=-dy/length,ny=dx/length;
    const relative=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    const impulse=relative*amount/(a.inverse+b.inverse);
    a.vx+=nx*impulse*a.inverse; a.vy+=ny*impulse*a.inverse;
    b.vx-=nx*impulse*b.inverse; b.vy-=ny*impulse*b.inverse;
  }
  function solveLink({a,b,length}, onlySeparate = false) {
    const x=b.x-a.x, y=b.y-a.y;
    const lengthNow=Math.hypot(x,y);
    if (lengthNow<.00001 || (onlySeparate && lengthNow>=length)) return;
    const nx=x/lengthNow, ny=y/lengthNow, error=lengthNow-length;
    // A contact removes just the downward degree of freedom. Splitting a
    // correction equally and then discarding it at the floor shortens boots.
    const moveA=a.y < -a.radius-.002 || ny*error<=0;
    const moveB=b.y < -b.radius-.002 || ny*error>=0;
    const inverse=a.inverse*(nx*nx+(moveA?ny*ny:0)) + b.inverse*(nx*nx+(moveB?ny*ny:0));
    if (inverse<.0001) return;
    const correction=clamp(error/inverse,-4,4);
    a.x+=nx*correction*a.inverse;
    b.x-=nx*correction*b.inverse;
    if (moveA) a.y+=ny*correction*a.inverse;
    if (moveB) b.y-=ny*correction*b.inverse;
  }
  function hinge(a,b,c,low,high) { return {a,b,c,low,high}; }
  function solveHinge({a,b,c,low,high}) {
    let angle=turn(a,b,c);
    // Near a completely folded elbow the signed angle can wrap from -π to π.
    if (high<=0 && angle>2.85) angle-=Math.PI*2;
    if (low>=0 && angle<-2.85) angle+=Math.PI*2;
    const error=angle-clamp(angle,low,high);
    if (Math.abs(error)<.0001) return;
    const ax=b.x-a.x, ay=b.y-a.y, cx=c.x-b.x, cy=c.y-b.y;
    const aa=Math.max(1,ax*ax+ay*ay), cc=Math.max(1,cx*cx+cy*cy);
    const gax=-ay/aa, gay=ax/aa, gcx=-cy/cc, gcy=cx/cc;
    const gbx=-gax-gcx, gby=-gay-gcy;
    const scale=-clamp(error,-.42,.42) /
      (a.inverse*(gax*gax+gay*gay)+b.inverse*(gbx*gbx+gby*gby)+c.inverse*(gcx*gcx+gcy*gcy));
    a.x+=gax*scale*a.inverse; a.y+=gay*scale*a.inverse;
    b.x+=gbx*scale*b.inverse; b.y+=gby*scale*b.inverse;
    c.x+=gcx*scale*c.inverse; c.y+=gcy*scale*c.inverse;
  }

  // Each outline vertex stores distance along the bone (fraction) and
  // perpendicular to it (rig units), using the same affine map as the art.
  // Resolve the deepest painted vertex with a floor-normal impulse. Its two
  // anchors share the reaction, so a helmet brim can turn the falling head.
  function paintedFloor(solids,project) {
    let deepest=-Infinity;
    for (const {a,b,outline} of solids) {
      if (Math.max(a.y,b.y)<-28) continue;
      const dx=b.x-a.x, dy=b.y-a.y, length=Math.hypot(dx,dy) || 1;
      const nx=dx/length, ny=dy/length;
      let depth=-Infinity, along=0, width=0;
      for (let i=0;i<outline.length;i+=2) {
        const value=a.y+outline[i]*dy+outline[i+1]*nx;
        if (value>depth) {depth=value;along=outline[i];width=outline[i+1];}
      }
      deepest=Math.max(deepest,depth);
      if (!project || depth<0) continue;
      const bx=width*ny*ny/length, by=along-width*nx*ny/length;
      const ax=-bx, ay=1-by;
      const mass=a.inverse*(ax*ax+ay*ay)+b.inverse*(bx*bx+by*by);
      if (mass<.00001) continue;
      const amount=Math.min(depth/mass,2.8);
      a.x-=amount*a.inverse*ax; a.y-=amount*a.inverse*ay;
      b.x-=amount*b.inverse*bx; b.y-=amount*b.inverse*by;
      if (ay>.25) a.paintedContact=true;
      if (by>.25) b.paintedContact=true;
    }
    return deepest;
  }

  function separateLimbs({a,b,c,d,gap}) {
    // Two limbs are capsules on different depth layers of the illustration.
    // Keep their centerlines from passing through each other as they fold.
    if (Math.max(a.x,b.x)+gap<Math.min(c.x,d.x) || Math.max(c.x,d.x)+gap<Math.min(a.x,b.x) ||
        Math.max(a.y,b.y)+gap<Math.min(c.y,d.y) || Math.max(c.y,d.y)+gap<Math.min(a.y,b.y)) return;
    const ux=b.x-a.x, uy=b.y-a.y, vx=d.x-c.x, vy=d.y-c.y;
    const lu=Math.hypot(ux,uy), lv=Math.hypot(vx,vy);
    let best=Infinity, nx=0, ny=0;
    function axis(x,y) {
      const pa=a.x*x+a.y*y,pb=b.x*x+b.y*y,pc=c.x*x+c.y*y,pd=d.x*x+d.y*y;
      const right=Math.max(pa,pb)-Math.min(pc,pd)+gap;
      const left=Math.max(pc,pd)-Math.min(pa,pb)+gap;
      if (right<=0 || left<=0) return false;
      if (right<best) { best=right;nx=x;ny=y; }
      if (left<best) { best=left;nx=-x;ny=-y; }
      return true;
    }
    if (!(axis(-uy/lu,ux/lu)&&axis(-vy/lv,vx/lv)&&axis(ux/lu,uy/lu)&&axis(vx/lv,vy/lv))) return;
    const amount=Math.min(2,best)/(Math.min(a.inverse,b.inverse)+Math.min(c.inverse,d.inverse));
    const s1=amount*Math.min(a.inverse,b.inverse), s2=amount*Math.min(c.inverse,d.inverse);
    a.x-=nx*s1; a.y-=ny*s1; b.x-=nx*s1; b.y-=ny*s1;
    c.x+=nx*s2; c.y+=ny*s2; d.x+=nx*s2; d.y+=ny*s2;
  }

  // Shape matching gives the pelvis, ribcage and shoulder girdle one moment
  // of inertia. A planted wrist or boot can transmit a reaction through it.
  function rigidGroup(points) {
    const weight=points.reduce((sum,p)=>sum+p.weight,0);
    const center=() => {
      let x=0,y=0;
      for (const p of points) { x+=p.x*p.weight; y+=p.y*p.weight; }
      return {x:x/weight,y:y/weight};
    };
    const restCenter=center();
    const rest=points.map(p=>({x:p.x-restCenter.x, y:p.y-restCenter.y}));
    return () => {
      const c=center();
      let dot=0,cross=0;
      for (let i=0;i<points.length;i++) {
        const p=points[i], r=rest[i], x=p.x-c.x, y=p.y-c.y;
        dot+=p.weight*(r.x*x+r.y*y);
        cross+=p.weight*(r.x*y-r.y*x);
      }
      const norm=Math.hypot(dot,cross) || 1, cos=dot/norm, sin=cross/norm;
      for (let i=0;i<points.length;i++) {
        points[i].x=c.x+rest[i].x*cos-rest[i].y*sin;
        points[i].y=c.y+rest[i].x*sin+rest[i].y*cos;
      }
    };
  }

  // Equipment has its own center of mass. Once the fingers release, its
  // momentum and floor reactions are independent from the owner's body.
  function looseGear(source, hand, side, kind) {
    if (!source) return null;
    const e=source.extent;
    const cx=(e.left+e.right)/2, cy=(e.top+e.bottom)/2;
    const halfWidth=(e.right-e.left)/2, halfHeight=(e.bottom-e.top)/2;
    const inertia=Math.max(1,(halfWidth*halfWidth+halfHeight*halfHeight)/3);
    const release=(kind==='ash' ? .04 : .09)+(side==='far' ? .085 : 0);
    let angle=source.angle, x=0,y=0,vx=0,vy=0,spin=0;
    let attached=true;
    function shift() {
      const cos=Math.cos(angle), sin=Math.sin(angle);
      return {x:cx*cos-cy*sin, y:cx*sin+cy*cos};
    }
    function followHand() {
      const offset=shift();
      x=hand.x+offset.x; y=hand.y+offset.y;
    }
    followHand();
    function step(seconds) {
      if (attached) {
        followHand();
        if (seconds<release) return;
        attached=false;
        vx=hand.vx; vy=hand.vy;
        spin=clamp((side==='near' ? -.7 : .55) + hand.vx*.025,-3.6,3.6);
      }
      vy+=gravity*dt;
      x+=vx*dt; y+=vy*dt; angle+=spin*dt;
      for (let i=0;i<4;i++) {
        const cs=Math.cos(angle), sn=Math.sin(angle);
        let localX=sn>=0?halfWidth:-halfWidth, localY=cs>=0?halfHeight:-halfHeight;
        if (source.outline) {
          let lowest=-Infinity;
          for (const [px,py] of source.outline) {
            const bottom=(px-cx)*sn+(py-cy)*cs;
            if (bottom>lowest) {lowest=bottom;localX=px-cx;localY=py-cy;}
          }
        }
        const rx=localX*cs-localY*sn, ry=localX*sn+localY*cs;
        const depth=y+ry;
        if (depth<-.006) break;
        y-=Math.max(0,depth);
        const outward=vy+spin*rx;
        if (outward<=0) break;
        const restitution=outward>36 ? .16 : 0;
        const impulse=-(1+restitution)*outward/(1+rx*rx/inertia);
        vy+=impulse; spin+=rx*impulse/inertia;
        const slip=vx-spin*ry;
        const friction=clamp(-slip/(1+ry*ry/inertia),impulse*.65,-impulse*.65);
        vx+=friction; spin-=ry*friction/inertia;
      }
    }
    function sample() {
      const offset=shift();
      return {...source,point:{x:x-offset.x,y:y-offset.y},angle,detached:!attached};
    }
    return {step,sample};
  }

  function create(col,source,{kind='impact',radii=window.BrazierRig.contacts(col)}={}) {
    const j={};
    const ash=kind==='ash';
    for (const [name,point] of Object.entries(source.joints)) {
      const segment=name.replace(/^(near|far)/,'');
      const r=radii[name] ?? radii[segment] ?? 2;
      const height=clamp(-point.y/80,0,1);
      // A blow turns the shoulder girdle while the boots retain purchase.
      // A spent fighter instead loses support at the knees; heavy plate
      // starts a stronger backwards pitch as the shield drops.
      const impulse=ash ? -(col===2?38:18)*height : -[82,77,70,68][col]*height*height;
      // The knees buckle towards the toes when the supporting muscles give way.
      const buckle=segment==='Knee' ? (ash?37:19) : 0;
      j[name]=particle(point,mass[segment] || 1,r,impulse+buckle,0);
    }
    const body=Object.values(j);
    const solids=window.BrazierRig.solids(col,source.costume).map(({from,to,outline})=>({a:j[from],b:j[to],outline}));
    const rigid=rigidGroup(torsoNames.map(name=>j[name]));
    const limbPairs=[];
    for (const chain of [['Shoulder','Elbow','Wrist','Hand'],['Hip','Knee','Ankle','Toe']]) {
      for (let near=0;near<chain.length-1;near++) for (let far=0;far<chain.length-1;far++) {
        limbPairs.push({a:j['near'+chain[near]],b:j['near'+chain[near+1]],c:j['far'+chain[far]],d:j['far'+chain[far+1]],
          gap:near===0 && far===0 ? .65 : 1.3});
      }
    }
    const ties=[link(j.neck,j.head)];
    const hinges=[hinge(j.pelvis,j.neck,j.head,-.58,.60)];
    for (const side of sides) {
      const shoulder=j[side+'Shoulder'], elbow=j[side+'Elbow'], wrist=j[side+'Wrist'], hand=j[side+'Hand'];
      const hip=j[side+'Hip'], knee=j[side+'Knee'], ankle=j[side+'Ankle'], toe=j[side+'Toe'];
      ties.push(link(shoulder,elbow),link(elbow,wrist),link(wrist,hand),link(hip,knee),link(knee,ankle),link(ankle,toe));
      const elbowAtStart=turn(shoulder,elbow,wrist);
      hinges.push(elbowAtStart>.1 ? hinge(shoulder,elbow,wrist,.03,Math.max(2.55,elbowAtStart)) :
        hinge(shoulder,elbow,wrist,Math.min(-2.55,elbowAtStart),Math.max(-.03,elbowAtStart)));
      hinges.push(hinge(elbow,wrist,hand,-.64,.64));
      const kneeAtStart=turn(hip,knee,ankle);
      hinges.push(hinge(hip,knee,ankle,Math.min(.035,kneeAtStart),Math.max(2.45,kneeAtStart)));
      const hipAtStart=turn(j.neck,hip,knee);
      hinges.push(hinge(j.neck,hip,knee,Math.min(-1.35,hipAtStart),Math.max(.55,hipAtStart)));
      const ankleAtStart=turn(knee,ankle,toe);
      hinges.push(hinge(knee,ankle,toe,ankleAtStart-.52,ankleAtStart+.94));
    }
    const separations=[];
    for (const [first,second] of [['nearHand','head'],['farHand','head'],['nearHand','farHand'],
      ['nearKnee','head'],['farKnee','head'],['nearHand','pelvis'],['farHand','pelvis']]) {
      const a=j[first], b=j[second];
      separations.push({a,b,length:Math.min(distance(a,b),a.radius+b.radius)});
    }
    const cloth=source.cloth?.map((p,i)=>particle(p,1,i ? .5 : 0,ash?0:-22)) || [];
    const folds=cloth.slice(1).map((p,i)=>link(cloth[i],p));
    if (cloth.length) cloth[0].inverse=0;
    const gear=Object.fromEntries(sides.map(side=>[side,looseGear(source.gear?.[side],j[side+'Hand'],side,kind)]));
    const collar=cloth.length ? {x:cloth[0].x-j.farShoulder.x,y:cloth[0].y-j.farShoulder.y} : null;
    const initialAngle=Math.atan2(j.neck.y-j.pelvis.y,j.neck.x-j.pelvis.x);
    function stepCloth() {
      if (!cloth.length) return;
      const rotated=Math.atan2(j.neck.y-j.pelvis.y,j.neck.x-j.pelvis.x)-initialAngle;
      const cs=Math.cos(rotated), sn=Math.sin(rotated);
      cloth[0].x=j.farShoulder.x+collar.x*cs-collar.y*sn;
      cloth[0].y=j.farShoulder.y+collar.x*sn+collar.y*cs;
      for (let i=1;i<cloth.length;i++) advance(cloth[i],.976);
      // Cloth is solved after the solid body. It cannot prop up the spine.
      for (let pass=0;pass<7;pass++) {
        for (const fold of folds) solveLink(fold);
        for (let i=1;i<cloth.length;i++) surface(cloth[i]);
      }
      for (let i=1;i<cloth.length;i++) finishStep(cloth[i],.62,0);
    }
    function step(seconds) {
      for (const p of body) { p.paintedContact=false; advance(p,.998); }
      for (let pass=0;pass<9;pass++) {
        rigid();
        for (const tie of ties) solveLink(tie);
        for (const stop of hinges) solveHinge(stop);
        for (const gap of separations) solveLink(gap,true);
        for (const pair of limbPairs) separateLimbs(pair);
        for (const p of body) surface(p);
        if (pass===3 || pass===6 || pass===8) paintedFloor(solids,true);
      }
      // Finish the contact manifold with length constraints so the last
      // ankle or elbow limit correction cannot leave the painted bone short.
      for (let pass=0;pass<2;pass++) {
        for (const tie of ties) solveLink(tie);
        for (const p of body) surface(p);
      }
      // The final length projection moves an outline by fractions of a pixel.
      // Translate the linked body together to remove that remaining overlap.
      const overlap=paintedFloor(solids,false);
      if (overlap>0) for (const p of body) p.y-=overlap;
      for (const p of body) finishStep(p,.63,col===2?.035:.09);
      // Joint friction absorbs relative rotation as the torso meets the
      // floor; the limbs cannot keep kicking by drawing energy from a hinge.
      const friction=j.pelvis.y>-23 ? .13 : .025;
      for (const tie of ties) dampSwing(tie,friction);
      stepCloth();
      for (const side of sides) gear[side]?.step(seconds);
    }
    function snapshot() {
      return {paintedBottom:paintedFloor(solids,false),
        joints:Object.fromEntries(Object.entries(j).map(([name,p])=>[name,xy(p)])),
        cloth:cloth.length?cloth.map(xy):null,
        gear:Object.fromEntries(sides.map(side=>[side,gear[side]?.sample() || null]))};
    }
    const frames=[snapshot()];
    function sample(elapsed) {
      const tick=clamp(elapsed,0,duration)*rate;
      const lo=Math.floor(tick), hi=Math.ceil(tick), fraction=tick-lo;
      while (frames.length<=hi) {
        step(frames.length / rate);
        frames.push(snapshot());
      }
      const first=frames[lo], last=frames[hi];
      const joints={};
      let bottom=-Infinity;
      for (const name of Object.keys(j)) {
        joints[name]=fraction ? blendPoint(first.joints[name],last.joints[name],fraction) : first.joints[name];
        bottom=Math.max(bottom,joints[name].y+j[name].radius);
      }
      let left=Infinity, right=-Infinity;
      for (const [name,point] of Object.entries(joints)) {
        const radius=j[name].radius;
        if (point.y+radius>=bottom-6) {
          left=Math.min(left,point.x-radius); right=Math.max(right,point.x+radius);
        }
      }
      const bodyBottom=mix(first.paintedBottom,last.paintedBottom,fraction);
      const result={...source,...first,joints,fallen:true,ground:{left,right,center:(left+right)/2,bodyBottom}};
      if (fraction) {
        result.cloth=first.cloth?.map((p,i)=>blendPoint(p,last.cloth[i],fraction)) || null;
        result.gear={};
        for (const side of sides) {
          const a=first.gear[side], b=last.gear[side];
          result.gear[side]=a&&{...a,detached:a.detached||b.detached,
            point:blendPoint(a.point,b.point,fraction),angle:mix(a.angle,b.angle,fraction)};
        }
      }
      return result;
    }
    return {sample};
  }
  return Object.freeze({create,duration});
})();
