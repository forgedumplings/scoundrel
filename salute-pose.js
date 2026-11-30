// The print is a side view. An elbow pointing towards the viewer makes both
// limb segments look shorter on paper, even though their bone lengths are fixed.
const SalutePose = (() => {
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  function rotate(x,y,angle) {
    return [x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle)];
  }

  function bind(shoulder,elbow,wrist,height,outside) {
    const upper=distance(shoulder,elbow),lower=distance(elbow,wrist),rest=distance(shoulder,wrist);
    const short=Math.min(upper,lower);
    const depth=Math.sqrt(Math.max(0,(height*.155)**2-short*short));
    const a=Math.hypot(upper,depth),b=Math.hypot(lower,depth);
    const dx=(wrist[0]-shoulder[0])/rest,dy=(wrist[1]-shoulder[1])/rest;
    const across=dx*(elbow[1]-shoulder[1])-dy*(elbow[0]-shoulder[0]);
    return {shoulder,elbow,wrist,a,b,rest,outside,
      swivel:across/(Math.hypot(across,depth)||1),
      min:Math.min(rest,Math.abs(a-b)+height*.075),max:Math.max(rest,(a+b)*.97)};
  }

  function elbowAt(arm,root,wrist,lift) {
    const r=distance(root,wrist),dx=(wrist[0]-root[0])/r,dy=(wrist[1]-root[1])/r;
    const along=(arm.a**2-arm.b**2+r*r)/(2*r);
    const radius=Math.sqrt(Math.max(0,arm.a**2-along**2));
    const swivel=mix(arm.swivel,arm.outside*.89,lift);
    const across=swivel*radius;
    return [root[0]+dx*along-dy*across,root[1]+dy*along+dx*across,
      radius*Math.sqrt(Math.max(0,1-swivel*swivel))];
  }
  function nearest(point,center,arm) {
    const d=distance(point,center);
    if (d<1e-8) return [center[0]+arm.min,center[1]];
    const factor=clamp(d,arm.min,arm.max)/d;
    return [center[0]+(point[0]-center[0])*factor,center[1]+(point[1]-center[1])*factor];
  }
  function within(p,c,arm) {
    const d=distance(p,c);
    return d>=arm.min-1e-6 && d<=arm.max+1e-6;
  }
  // With both wrists on one rigid shaft, legal translations are the overlap
  // of two reach rings. At a shared boundary both elbows can still bend.
  function gripPosition(want,root,arm,otherRoot,other) {
    const first=nearest(want,root,arm);
    if (!other || within(first,otherRoot,other)) return first;
    const second=nearest(want,otherRoot,other);
    if (within(second,root,arm)) return second;
    const span=distance(root,otherRoot);
    if (span<1e-8) return null;
    const ux=(otherRoot[0]-root[0])/span,uy=(otherRoot[1]-root[1])/span;
    let closest=null,best=Infinity;
    for (const r of [arm.max,arm.min]) for (const s of [other.max,other.min]) {
      if (span>r+s || span<Math.abs(r-s)) continue;
      const x=(r*r-s*s+span*span)/(2*span),y=Math.sqrt(Math.max(0,r*r-x*x));
      for (const sign of [-1,1]) {
        const p=[root[0]+ux*x-sign*uy*y,root[1]+uy*x+sign*ux*y];
        const delta=distance(p,want);
        if (delta<best) {closest=p;best=delta;}
      }
    }
    return closest;
  }
  function pose(arm,other,raised,angle,lift,accent,height) {
    const shift=-height*(.025*lift+.005*accent);
    const root=[arm.shoulder[0],arm.shoulder[1]+shift];
    let want;
    if (other) {
      // A broad two-hand grip cannot fold through the shoulder. Sweep it
      // around the shoulder at its working distance as the shaft goes up.
      const from=Math.atan2(arm.wrist[1]-arm.shoulder[1],arm.wrist[0]-arm.shoulder[0]);
      const to=Math.atan2(raised[1]-root[1],raised[0]-root[0]);
      const direction=from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*lift;
      const reach=mix(arm.rest,distance(raised,root),lift)+height*(.012*accent-.037*Math.sin(Math.PI*lift));
      want=[root[0]+reach*Math.cos(direction),root[1]+reach*Math.sin(direction)];
    } else {
      // First bring the wrist beside the head at chest level, then lift.
      // The two components overlap so the fist follows a continuous arc.
      const lateral=1-(1-lift)**2.5,rise=lift**1.85;
      want=[mix(arm.wrist[0],raised[0],lateral),mix(arm.wrist[1],raised[1],rise)-height*.012*accent];
    }
    const turn=angle*lift+.08*Math.sin(Math.PI*lift)+.027*accent;
    const otherRoot=other && [other.shoulder[0],other.shoulder[1]+shift];
    const gloveTurn=turn+(arm.roll || 0)*lift;
    return hold(arm,other,root,otherRoot,want,turn,gloveTurn,lift);
  }

  function hold(arm,other,root,otherRoot,want,turn,gloveTurn,bend) {
    let offset,shared,palmOffset;
    if (other) {
      if (arm.palm) {
        palmOffset=rotate(arm.palm[0]-arm.wrist[0],arm.palm[1]-arm.wrist[1],gloveTurn);
        const shaft=rotate(other.palm[0]-arm.palm[0],other.palm[1]-arm.palm[1],turn);
        const cuff=rotate(other.wrist[0]-other.palm[0],other.wrist[1]-other.palm[1],gloveTurn);
        offset=[palmOffset[0]+shaft[0]+cuff[0],palmOffset[1]+shaft[1]+cuff[1]];
      } else offset=rotate(other.wrist[0]-arm.wrist[0],other.wrist[1]-arm.wrist[1],turn);
      shared=[otherRoot[0]-offset[0],otherRoot[1]-offset[1]];
    }
    const wrist=gripPosition(want,root,arm,shared,other);
    if (!wrist) return null;
    const elbow=elbowAt(arm,root,wrist,bend);
    const result={root,elbow,wrist,turn};
    if (palmOffset) {
      result.palm=[wrist[0]+palmOffset[0],wrist[1]+palmOffset[1]];
      result.gloveTurn=gloveTurn;
    }
    if (other) {
      const rear=[wrist[0]+offset[0],wrist[1]+offset[1]];
      result.other={root:otherRoot,elbow:elbowAt(other,otherRoot,rear,bend),wrist:rear};
    }
    return result;
  }
  function crossed(pose) {
    const side=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    const front=[pose.root,pose.elbow,pose.wrist],rear=[pose.other.root,pose.other.elbow,pose.other.wrist];
    for (let i=0;i<2;i++) for (let j=0;j<2;j++) {
      const a=front[i],b=front[i+1],c=rear[j],d=rear[j+1];
      if (side(a,b,c)*side(a,b,d)<-1e-6 && side(c,d,a)*side(c,d,b)<-1e-6) return true;
    }
    return false;
  }

  function swing(arm,other,pivot,angle) {
    for (let i=0;i<=12;i++) {
      const turn=angle*(1-i/12);
      const rel=rotate(arm.wrist[0]-pivot[0],arm.wrist[1]-pivot[1],turn);
      const want=[pivot[0]+rel[0],pivot[1]+rel[1]];
      const p=hold(arm,other,arm.shoulder,other.shoulder,want,turn,turn,0);
      if (p && !crossed(p)) return p;
    }
    return hold(arm,other,arm.shoulder,other.shoulder,arm.wrist,0,0,0);
  }

  function lower(arm,other,edge,w,h,ground,recoil,pivot=arm.wrist) {
    const {limp,rotation,depth}=ground,sn=Math.sin(rotation),cs=Math.cos(rotation);
    const front=arm.palm || arm.wrist,rear=other.palm || other.wrist;
    const axis=Math.atan2(rear[1]-front[1],rear[0]-front[0]);
    const aim=mix(recoil,clamp(-rotation-axis,-1.7,1.25),limp);
    const gravity=[sn,cs],root=arm.shoulder,back=other.shoulder;
    const offset=rotate(arm.wrist[0]-pivot[0],arm.wrist[1]-pivot[1],recoil);
    const want=[mix(pivot[0]+offset[0],arm.wrist[0]+sn*h*.11,limp),
      mix(pivot[1]+offset[1],arm.wrist[1]+cs*h*.11,limp)];
    let best=null,cost=Infinity;
    // Lower the shaft as far as the arms and the floor permit. A reduction in
    // tilt keeps the shoulder and elbow on their own side of the other sleeve.
    for (let i=0;i<=12;i++) {
      const turn=aim*(1-i/12),sin=Math.sin(turn+rotation),cos=Math.cos(turn+rotation);
      let reach=want;
      for (let n=0;n<3;n++) {
        const p=hold(arm,other,root,back,reach,turn,turn,limp*.65);
        if (!p || crossed(p)) break;
        const grip=p.palm || p.wrist;
        const plane=(grip[0]-w/2)*sn+(grip[1]-h/2)*cs;
        const side=(grip[0]-w/2)*cs-(grip[1]-h/2)*sn;
        let sink=0,outside=0;
        for (const [x,y] of edge) {
          const wx=side+x*cos-y*sin;
          sink=Math.max(sink,plane+x*sin+y*cos-depth);
          outside=Math.max(outside,ground.left-wx,wx-ground.right);
        }
        const score=sink*5+outside*2+Math.abs(turn-aim)*h*.035+distance(grip,front)*.018;
        if (score<cost) {best=p;cost=score;}
        if (sink<.15) break;
        reach=[reach[0]-gravity[0]*sink,reach[1]-gravity[1]*sink];
      }
    }
    best??=hold(arm,other,root,back,arm.wrist,0,0,0);
    // Floor contact can change which candidate fits best between two frames.
    // Carry the existing grip into the next pose so the shaft cannot teleport.
    const last=ground.angles?.coupled;
    if (last && ground.time>=last.time) {
      const dt=ground.time-last.time,previous=last.pose;
      const travel=distance(best.wrist,previous.wrist),spin=Math.abs(best.turn-previous.turn);
      let step=Math.min(1,1.55*h*dt/(travel || 1),4.8*dt/(spin || 1e-8));
      let next;
      for (let i=0;i<6;i++,step*=.5) {
        const target=previous.wrist.map((v,i)=>mix(v,best.wrist[i],step));
        const turn=mix(previous.turn,best.turn,step);
        next=hold(arm,other,root,back,target,turn,turn,limp*.65);
        if (next && !crossed(next)) break;
        next=null;
      }
      best=next || previous;
    }
    if (ground.angles) ground.angles.coupled={time:ground.time,pose:best};
    return best;
  }
  return {bind,pose,swing,lower,crossed};
})();
