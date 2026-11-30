// In a game page, import this module and call checkVictoryFaces().
export async function checkVictoryFaces() {
  // Interior of the eyes, cheeks or visor on each original print, in percent.
  const features={
    '2c':[27.5,31,6,6.5],'3c':[34,26.5,5,5],'4c':[51,28.7,3.8,4.5],
    '5c':[31.4,30.2,5,5],'6c':[42.1,27.4,4,4.8],'7c':[24,24,4.6,4.7],
    '8c':[39.2,21.5,4.7,6.5],'9c':[51.9,28.7,5,3.8],tc:[42.6,17.1,5.4,5.6],
    jc:[63.6,20.6,3.6,4.3],qc:[53.2,20.3,3.9,3.7],kc:[54.9,27.7,4.8,4.8],
    ac:[50.5,20.2,2.9,4.1],jk1:[49.8,26.4,3.9,4.3],
    '2s':[30.8,17.7,4.1,5.3],'3s':[42.5,18.2,5,4.4],'4s':[59.6,16.1,4.4,3.4],
    '5s':[54.4,16.2,5.1,4.8],'6s':[46.1,17.3,5.7,3.8],'7s':[60.9,23.3,3.9,4.4],
    '8s':[36.3,17.2,3.8,4.1],'9s':[54.8,22.6,3.4,3],ts:[53.3,13.3,5.4,6.7],
    js:[42.2,19.6,3.9,3.7],qs:[46.1,19.4,3.8,3.8],ks:[48.8,16.4,4.1,4.3],
    as:[44.7,16,4.2,5.7],jk2:[43.8,22.4,3.8,5.3]
  };
  const mount=document.createElement('div');
  mount.style.cssText='position:fixed;left:-1000px;width:225px;height:260px';
  document.body.append(mount);
  let frames=0;
  try {
    for (const card of Object.values(DeckGame.cards).filter(card=>card.kind==='Enemy')) {
      const [cx,cy,rx,ry]=features[card.id];
      const img=new Image();img.src=EnemyArt.get(card).image;await img.decode();mount.replaceChildren(img);
      const scale=Math.min(1,380/Math.max(img.naturalWidth,img.naturalHeight));
      const w=Math.round(img.naturalWidth*scale),h=Math.round(img.naturalHeight*scale);
      const x=Math.floor(w*(cx-rx)/100),y=Math.floor(h*(cy-ry)/100);
      const width=Math.ceil(2*w*rx/100),height=Math.ceil(2*h*ry/100);
      const print=document.createElement('canvas');print.width=w;print.height=h;
      const c=print.getContext('2d');c.drawImage(img,0,0,w,h);
      const original=c.getImageData(x,y,width,height).data;
      const strings={'4c':[44.52,22,.91], '9c':[41.83,20.98,.761], '9s':[47.5,18,1.415]};
      const string=strings[card.id],pixels=[],portraitPixels=[];
      for (let j=0;j<height;j++) for (let i=0;i<width;i++) {
        if (((i+.5-width/2)/(width/2))**2+((j+.5-height/2)/(height/2))**2>=1) continue;
        const at=(j*width+i)*4;
        if (original[at+3]<240) continue;
        pixels.push(at);
        const px=100*(x+i+.5)/w,py=100*(y+j+.5)/h;
        if (!string || Math.abs(px-string[0]-(py-string[1])*string[2])>1.15) portraitPixels.push(at);
      }
      if (!portraitPixels.length) throw Error('Missing face in '+card.id);
      function render(after) {
        const animation=FighterRig.animate(mount,card.id,'strike',1240,'victory',performance.now()-1240-after);
        try {
          const surface=mount.querySelector('canvas');
          return surface.getContext('2d').getImageData((surface.width-w)/2+x,(surface.height-h)/2+y,width,height).data;
        } finally { animation.cancel(); }
      }
      const final=render(1910);
      function difference(a,b,samples=pixels) {
        let changed=0;
        for (const at of samples) {
          if ([0,1,2,3].some(k=>Math.abs(a[at+k]-b[at+k])>12)) changed++;
        }
        return changed/samples.length;
      }
      const portraitError=difference(original,final,portraitPixels);
      if (portraitError>.025) throw Error(card.id+' final salute obscured '+(100*portraitError).toFixed(1)+'% of the face');
      for (const after of [25,125,195,250,325,400,475,550,625,700,775,850,1032,1562,1820]) {
        const error=difference(final,render(after));
        if (error>.025) throw Error(card.id+' covered '+(100*error).toFixed(1)+'% of the face at '+after+' ms');
        frames++;
      }
    }
  } finally {mount.remove();}
  return frames+' victory frames passed';
}
