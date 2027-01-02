/** Deterministic, layered stone and cloud maps. No simulation RNG or external assets. */
function hash(x:number,y:number,seed:number){
  let h=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041))|0;
  h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
}
const wrap=(n:number,s:number)=>((n%s)+s)%s;
function noise(x:number,y:number,frequency:number,seed:number){
  const px=x*frequency,py=y*frequency,ix=Math.floor(px),iy=Math.floor(py);
  const a=px-ix,b=py-iy,u=a*a*(3-2*a),v=b*b*(3-2*b);
  const h=(dx:number,dy:number)=>hash(wrap(ix+dx,frequency),wrap(iy+dy,frequency),seed);
  return (h(0,0)*(1-u)+h(1,0)*u)*(1-v)+(h(0,1)*(1-u)+h(1,1)*u)*v;
}
export function makeCloudField(size=512):HTMLCanvasElement {
  const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d')!,im=ctx.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size;
    const n=noise(u,v,4,36)*.48+noise(u,v,12,81)*.25+noise(u,v,28,192)*.16+noise(u,v,72,194)*.08+noise(u,v,144,196)*.03;
    const val=Math.round(255*Math.max(0,Math.min(1,(n-.22)*1.8)));
    const o=(y*size+x)*4;im.data[o]=im.data[o+1]=im.data[o+2]=val;im.data[o+3]=255;
  }
  ctx.putImageData(im,0,0);return c;
}

interface SurfaceMaps { color:CanvasRenderingContext2D; height:CanvasRenderingContext2D; rough:CanvasRenderingContext2D }
/** Multi-element masonry: hewn polygonal stones, broken facets, mineral streaks,
 * mortar, damp patches and matching height/roughness. Resolution is native. */
export function paintBasaltSurface(maps:SurfaceMaps,size:number){
  const {color,height,rough}=maps,contexts=[color,height,rough];
  const tiles=8,step=size/tiles;
  color.fillStyle='#252027';height.fillStyle='#3a3a3a';rough.fillStyle='#c2c2c2';
  for(const c of contexts)c.fillRect(0,0,size,size);
  function polygon(ctx:CanvasRenderingContext2D,points:readonly (readonly[number,number])[]){
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  }
  const grey=(n:number)=>`rgb(${n|0},${n|0},${n|0})`;
  // Repeat exact tile IDs at borders; every slab has irregular chipped corners.
  for(let y=-1;y<=tiles;y++)for(let x=-2;x<=tiles;x++){
    const tx=wrap(x,tiles),ty=wrap(y,tiles),seed=hash(tx,ty,43),style=hash(tx,ty,45);
    if(seed<.14)continue;
    const xc=(x+.5+(y%2===0?0:.5))*step,yc=(y+.5)*step;
    const w=step*(.79+seed*.12)/2,h=step*(.78+style*.10)/2;
    const chip=(i:number)=>step*(.035+hash(tx*11+i,ty,77)*.115);
    const points=[[-w+chip(0),-h],[w-chip(1),-h],[w,-h+chip(2)],[w,h-chip(3)],[w-chip(4),h],[-w+chip(5),h],[-w,h-chip(6)],[-w,-h+chip(7)]] as const;
    const shard=hash(tx,ty,101)>.82;
    for(const c of contexts){c.save();c.translate(xc,yc);c.rotate((style-.5)*.045);}
    const tone=48+seed*38,warm=hash(tx,ty,91)>.72;
    const gradient=color.createLinearGradient(-w,-h,w,h);
    gradient.addColorStop(0,`rgb(${tone+14},${tone+10},${tone+(warm?4:18)})`);
    gradient.addColorStop(.52,`rgb(${tone+4},${tone},${tone+(warm?-2:8)})`);
    gradient.addColorStop(1,`rgb(${tone-9},${tone-12},${tone+(warm?-10:-4)})`);
    const value=155+seed*46;
    // Edge bevel width is physically coherent across paint and height.
    polygon(color,points);color.fillStyle=gradient;color.fill();
    color.strokeStyle='rgba(12,10,15,.82)';color.lineWidth=step*.033;color.stroke();
    polygon(height,points);height.fillStyle=grey(value);height.fill();
    height.strokeStyle='#555';height.lineWidth=step*.045;height.stroke();
    polygon(rough,points);rough.fillStyle=grey(190+style*42);rough.fill();
    for(const c of contexts){polygon(c,points);c.clip();}
    // Irregular diagonal mineral fracture anchored to the same location across maps.
    const sx=(hash(tx,ty,22)-.5)*w,sy=-h,ex=(hash(tx,ty,23)-.5)*w*1.6;
    for(const c of [color,height]){
      c.strokeStyle=c===color?'rgba(13,10,15,.72)':'rgba(45,45,45,.8)';
      c.lineWidth=step*(shard?.027:.012);c.beginPath();c.moveTo(sx,sy);
      c.lineTo(sx+w*.21,-h*.35);c.lineTo(ex-w*.16,h*.15);c.lineTo(ex,h);c.stroke();
      c.lineWidth=step*.007;c.strokeStyle=c===color?'rgba(150,127,115,.32)':'rgba(215,215,215,.3)';
      c.beginPath();c.moveTo(sx+w*.03,sy);c.lineTo(sx+w*.24,-h*.35);c.lineTo(ex-w*.13,h*.15);c.lineTo(ex+w*.03,h);c.stroke();
    }
    for(let i=0;i<6;i++){
      const m=hash(tx*19+i,ty,43),px=(m-.5)*w*2,py=(hash(tx*19+i,ty,44)-.5)*h*2,rad=step*(.028+hash(tx*19+i,ty,46)*.16);
      const g=color.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,m>.55?'rgba(129,109,91,.18)':'rgba(15,27,24,.30)');g.addColorStop(1,'rgba(0,0,0,0)');
      color.fillStyle=g;color.fillRect(px-rad,py-rad,rad*2,rad*2);
    }
    for(const c of contexts)c.restore();
  }
  // Seamless low-frequency patina, bitmapped native micro-pits and wet areas.
  for(let i=0;i<30;i++){
    const px=hash(i,8,521)*size,py=hash(i,9,521)*size,rad=size*(.018+hash(i,10,521)*.067);
    for(const dx of [-size,0,size])for(const dy of [-size,0,size]){
      if(px+dx+rad<0||px+dx-rad>size||py+dy+rad<0||py+dy-rad>size)continue;
      for(const [c,inner,outer] of [[color,'rgba(16,18,22,.55)','rgba(0,0,0,0)'],[rough,'rgba(72,72,72,.80)','rgba(72,72,72,0)'],[height,'rgba(96,96,96,.40)','rgba(96,96,96,0)']] as const){
        const g=c.createRadialGradient(px+dx,py+dy,0,px+dx,py+dy,rad);g.addColorStop(0,inner);g.addColorStop(1,outer);
        c.fillStyle=g;c.fillRect(px+dx-rad,py+dy-rad,rad*2,rad*2);
      }
    }
  }
  const grains=Math.round(size*size*.017);
  for(let i=0;i<grains;i++){
    const x=hash(i,1,755)*size,y=hash(i,2,755)*size,r=.65+hash(i,3,755)*2.1,light=hash(i,4,755)>.62;
    color.fillStyle=light?'rgba(171,152,125,.18)':'rgba(12,15,20,.16)';
    height.fillStyle=light?'rgba(212,212,212,.18)':'rgba(32,32,32,.20)';
    rough.fillStyle=light?'rgba(170,170,170,.10)':'rgba(240,240,240,.12)';
    for(const c of contexts)c.fillRect(x,y,r,r*.75);
  }
}

/** Actual pigment and height detail at native 1024px in the other ground atlases.
 * Existing broad pattern is retained; micro-fractures are newly painted. */
export function finishGroundMap(color:CanvasRenderingContext2D,height:CanvasRenderingContext2D,size:number,kind:'cobble'|'marble'|'crystal'){
  const seed=kind==='cobble'?63:kind==='marble'?77:89;
  color.setTransform(1,0,0,1,0,0);height.setTransform(1,0,0,1,0,0);
  for(let i=0;i<42;i++){
    const x=hash(i,1,seed)*size,y=hash(i,2,seed)*size,r=12+hash(i,3,seed)*82;
    const g=color.createRadialGradient(x,y,0,x,y,r);
    const pigment=kind==='cobble'?'rgba(42,70,44,.22)':kind==='marble'?'rgba(170,139,92,.16)':'rgba(48,108,124,.19)';
    g.addColorStop(0,pigment);g.addColorStop(1,'rgba(0,0,0,0)');
    color.fillStyle=g;color.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<65;i++){
    const x=hash(i,4,seed)*size,y=hash(i,5,seed)*size,a=hash(i,6,seed)*Math.PI*2,l=10+hash(i,7,seed)*55;
    for(const c of [color,height]){
      c.strokeStyle=c===height?'rgba(32,32,32,.30)':kind==='crystal'?'rgba(133,92,170,.24)':'rgba(17,14,18,.38)';
      c.lineWidth=.8+hash(i,8,seed)*1.3;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l*.52,y+Math.sin(a)*l*.52);c.lineTo(x+Math.cos(a+.35)*l,y+Math.sin(a+.35)*l);c.stroke();
    }
  }
  for(let i=0;i<15500;i++){
    const x=hash(i,17,seed)*size,y=hash(i,21,seed)*size,r=.4+hash(i,22,seed)*1.8,b=hash(i,23,seed)>.64;
    color.fillStyle=b?'rgba(170,150,129,.15)':'rgba(16,14,22,.20)';
    height.fillStyle=b?'rgba(221,221,221,.15)':'rgba(28,28,28,.19)';
    color.fillRect(x,y,r,r*.75);height.fillRect(x,y,r,r*.75);
  }
}

/** Pores, short fiber striations, mottled oxidization and small cracks on native
 * shared procedural material atlases (art-specific pattern, not more mesh noise). */
export function finishCreatureMap(color:CanvasRenderingContext2D,height:CanvasRenderingContext2D,size:number,kind:'bronze'|'flesh'|'chitin'){
  const seed=kind==='bronze'?421:kind==='flesh'?601:903;
  color.setTransform(1,0,0,1,0,0);height.setTransform(1,0,0,1,0,0);
  for(let i=0;i<55;i++){
    const x=hash(i,6,seed)*size,y=hash(i,7,seed)*size,r=size*(.018+hash(i,8,seed)*.075);
    const g=color.createRadialGradient(x,y,0,x,y,r);
    const dye=kind==='bronze'?'rgba(26,94,83,.30)':kind==='flesh'?'rgba(110,25,40,.34)':'rgba(42,95,74,.26)';
    g.addColorStop(0,dye);g.addColorStop(1,'rgba(0,0,0,0)');color.fillStyle=g;color.fillRect(x-r,y-r,r*2,r*2);
  }
  for(let i=0;i<Math.round(size*size*.012);i++){
    const x=hash(i,1,seed)*size,y=hash(i,2,seed)*size,len=.7+hash(i,3,seed)*3.3,wh=hash(i,4,seed),bright=wh>.66;
    color.fillStyle=kind==='flesh'?(bright?'rgba(183,85,81,.16)':'rgba(35,12,24,.24)'):kind==='chitin'?(bright?'rgba(135,168,139,.18)':'rgba(10,18,19,.25)'):(bright?'rgba(187,151,87,.20)':'rgba(28,55,47,.23)');
    height.fillStyle=bright?'rgba(209,209,209,.17)':'rgba(28,28,28,.24)';
    const aspect=kind==='flesh'?.35:kind==='bronze'?.45:.76;
    color.fillRect(x,y,len,len*aspect);height.fillRect(x,y,len,len*aspect);
  }
  for(let i=0;i<85;i++){
    const x=hash(i,5,seed)*size,y=hash(i,6,seed)*size,l=5+hash(i,10,seed)*36,a=kind==='bronze'?.10+hash(i,11,seed)*.3:hash(i,11,seed)*Math.PI*2;
    for(const c of [color,height]){
      c.strokeStyle=c===height?'rgba(38,38,38,.22)':kind==='flesh'?'rgba(98,18,36,.30)':'rgba(15,21,24,.30)';
      c.lineWidth=.6+hash(i,12,seed)*1.5;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l*.40,y+Math.sin(a)*l*.40);c.lineTo(x+Math.cos(a+.18)*l,y+Math.sin(a+.18)*l);c.stroke();
    }
  }
}
