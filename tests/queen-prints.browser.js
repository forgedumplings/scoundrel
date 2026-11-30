// Run on the game page with await import('./tests/queen-prints.browser.js').then(m => m.checkQueenPrints()).
export async function checkQueenPrints() {
  function canvas(w,h) {
    const node=document.createElement('canvas');node.width=w;node.height=h;return node;
  }
  function check(ok,message) {if (!ok) throw new Error(message);}
  function alphaAt(print,x,y) {
    return print.getContext('2d').getImageData(Math.round(x),Math.round(y),1,1).data[3];
  }
  for (const id of ['qs','qc']) {
    const img=new Image();img.src=EnemyArt.get(DeckGame.cards[id]).image;await img.decode();
    const scale=Math.min(1,380/Math.max(img.width,img.height));
    const w=Math.round(img.width*scale),h=Math.round(img.height*scale),portrait=canvas(w,h);
    portrait.getContext('2d').drawImage(img,0,0,w,h);
    const {staff,body}=QueenPrints.prepare(id,portrait,canvas);
    if (id==='qs') {
      for (const [x,y] of [[22,64],[24.2,75],[26.3,88]]) {
        check(alphaAt(body,w*x/100,h*y/100)>180,'Sceptre left an opening in the Raven Queen’s cloak');
      }
    } else {
      check(alphaAt(portrait,.24*w,.56*h)<10,'Paper behind the thorn staff is visible');
      check(alphaAt(body,.21*w,.849*h)<10,'Piece of staff left above the embroidered hem');
      check(alphaAt(body,.21*w,.915*h)>180,'Flowered hem is missing');
    }
    for (const y of (id==='qs' ? [.55,.72,.9] : [.83,.86,.90])) {
      const row=staff.getContext('2d').getImageData(0,Math.round(y*h),w,1).data;
      const ink=[];
      for(let x=0;x<w;x++) if(row[x*4+3]>80) ink.push(x);
      check(ink.length>0 && ink.at(-1)-ink[0]<w*.037,id+' lifted a piece of robe on the shaft');
    }

    const mount=document.createElement('div');mount.style.cssText='position:fixed;left:-900px;width:240px;height:260px';
    mount.append(img);document.body.append(mount);
    try {
      for(const [mode,ms] of [['idle',500],['strike',540],['strike',810],['strike',1830],['strike',2780]]) {
        const animation=FighterRig.animate(mount,id,mode,1240,mode==='strike' ? 'victory' : null,performance.now()-ms);
        try {
          const surface=mount.querySelector('canvas'),dx=(surface.width-w)/2,dy=(surface.height-h)/2;
          const x=id==='qs' ? .242 : .21,y=id==='qs' ? .75 : .915;
          check(alphaAt(surface,dx+x*w,dy+y*h)>145,id+' robe opened during '+mode+' at '+ms+' ms');
        } finally {animation.cancel();}
      }
    } finally {mount.remove();}
  }
  return 'Both original prints, isolated staffs and robes, and ten animation frames passed.';
}
