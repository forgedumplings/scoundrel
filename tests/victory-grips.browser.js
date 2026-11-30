// Run on the game page. Compare a piece of each painted gripping hand with
// the pixels at its expected contact point in the actual animation surface.
export async function checkVictoryGrips() {
  const knuckles={
    '2c':[21,55],'3c':[62,9],'4c':[14,38],'5c':[12,30],'6c':[34,42],
    '7c':[20,51],'8c':[36,46],'9c':[14,37],tc:[38,44],jc:[34.2,44.7],qc:[20,33],kc:[20,23],ac:[46.4,40.7],
    '2s':[27,46],'3s':[24,52],'4s':[37,25],'5s':[14,27],'6s':[27.3,29.2],
    '7s':[36.4,33],'8s':[28.3,46.7],'9s':[14,33],ts:[35,33],js:[57,46],qs:[18,40],ks:[55.2,50.8],as:[33,37],
    jk1:[87.5,49.3],jk2:[20,45]
  };
  const mount=document.createElement('div');
  mount.style.cssText='position:fixed;left:-1000px;width:225px;height:260px';
  document.body.append(mount);
  const solve=SalutePose.pose;
  let arm,pose,frames=0;
  SalutePose.pose=(...args)=>{arm=args[0];pose=solve(...args);return pose;};
  try {
    for (const [id,[x,y]] of Object.entries(knuckles)) {
      const img=new Image();img.src=EnemyArt.get(DeckGame.cards[id]).image;
      await img.decode();mount.replaceChildren(img);
      const k=Math.min(1,380/Math.max(img.naturalWidth,img.naturalHeight));
      const w=Math.round(img.naturalWidth*k),h=Math.round(img.naturalHeight*k);
      const print=document.createElement('canvas');print.width=w;print.height=h;
      print.getContext('2d').drawImage(img,0,0,w,h);
      for (const after of [335,470,625,780,1032,1562,1840]) {
        const animation=FighterRig.animate(mount,id,'strike',1240,'victory',performance.now()-1240-after);
        try {
          const surface=mount.querySelector('canvas'),expected=document.createElement('canvas');
          expected.width=surface.width;expected.height=surface.height;
          const c=expected.getContext('2d');
          c.translate((surface.width-w)/2+pose.wrist[0],(surface.height-h)/2+pose.wrist[1]);
          c.rotate(pose.turn);c.translate(-arm.wrist[0],-arm.wrist[1]);
          if (id==='ks') {c.translate(w*1.075,-h*.019);c.scale(-1,1);}
          c.drawImage(print,0,0);
          const center=new DOMPoint(w*x/100,h*y/100).matrixTransform(c.getTransform());
          const left=Math.round(center.x)-2,top=Math.round(center.y)-2;
          const ref=c.getImageData(left,top,5,5).data;
          const frame=surface.getContext('2d').getImageData(left,top,5,5).data;
          let error=0,count=0;
          for (let i=0;i<ref.length;i+=4) {
            if (ref[i+3]<220) continue;
            for (let ch=0;ch<4;ch++) error+=Math.abs(ref[i+ch]-frame[i+ch]);
            count++;
          }
          if (count<12 || error/(4*count)>16) throw Error(id+' lost its painted grip at '+after+' ms');
          frames++;
        } finally {animation.cancel();}
      }
    }
  } finally {SalutePose.pose=solve;mount.remove();}
  return frames+' painted grip frames passed';
}
