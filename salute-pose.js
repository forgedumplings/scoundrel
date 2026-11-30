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
    const start=Math.atan2(arm.wrist[1]-arm.shoulder[1],arm.wrist[0]-arm.shoulder[0]);
    const goal=Math.atan2(raised[1]-root[1],raised[0]-root[0]);
    const turnToGoal=Math.atan2(Math.sin(goal-start),Math.cos(goal-start));
    const direction=start+turnToGoal*lift;
    const reach=mix(arm.rest,distance(raised,root),lift)-height*(.037*Math.sin(Math.PI*lift)-.012*accent);
    const want=[root[0]+reach*Math.cos(direction),root[1]+reach*Math.sin(direction)];
    const turn=angle*lift+.08*Math.sin(Math.PI*lift)+.027*accent;
    const otherRoot=other && [other.shoulder[0],other.shoulder[1]+shift];
    const gloveTurn=turn+(arm.roll || 0)*lift;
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
    const elbow=elbowAt(arm,root,wrist,lift);
    const result={root,elbow,wrist,turn};
    if (palmOffset) {
      result.palm=[wrist[0]+palmOffset[0],wrist[1]+palmOffset[1]];
      result.gloveTurn=gloveTurn;
    }
    if (other) {
      const rear=[wrist[0]+offset[0],wrist[1]+offset[1]];
      result.other={root:otherRoot,elbow:elbowAt(other,otherRoot,rear,lift),wrist:rear};
    }
    return result;
  }
  return {bind,pose};
})();
