const cfg=await (await fetch('config.json')).json();
const canvas=document.getElementById('frame'),ctx=canvas.getContext('2d');
canvas.width=cfg.width;canvas.height=cfg.height;
const W=cfg.width,H=cfg.height,images={};
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const radians=d=>d*Math.PI/180;
const sources=new Set([cfg.background.file,cfg.paper.file,cfg.hole.file,...cfg.letters.map(s=>s.file),...cfg.labels.map(s=>s.file),...cfg.cards.map(s=>s.file),...(cfg.mobile.stamps??[]).map(s=>s.file)]);
await Promise.all([...sources].map(file=>new Promise((resolve,reject)=>{
 const image=new Image();image.onload=()=>{images[file]=image;resolve()};image.onerror=()=>reject(Error(`Cannot load ${file}`));image.src=file;
})));

function extract(spec){
 const source=images[spec.file],crop=spec.crop??[0,0,source.width,source.height];
 const [x,y,w,h]=crop;
 if(x<0||y<0||w<=0||h<=0||x+w>source.width||y+h>source.height)throw Error(`Invalid crop for ${spec.id}`);
 const result=document.createElement('canvas');result.width=w;result.height=h;
 const g=result.getContext('2d');g.drawImage(source,x,y,w,h,0,0,w,h);
 if(spec.cleanAlpha){
  const data=g.getImageData(0,0,w,h),bytes=data.data,visited=new Uint8Array(w*h),mask=new Uint8Array(w*h),queue=new Int32Array(w*h);
  const [seedX,seedY]=spec.seed??[Math.floor(w/2),Math.floor(h/2)];
  const start=seedY*w+seedX;
  if(bytes[start*4+3]<176)throw Error(`Alpha-clean seed is not inside opaque paper: ${spec.id}`);
  let read=0,write=1;queue[0]=start;visited[start]=1;
  while(read<write){const p=queue[read++];mask[p]=1;
   for(const q of [p-1,p+1,p-w,p+w]){
    if(q<0||q>=w*h||visited[q]||(Math.abs(q-p)===1&&Math.floor(q/w)!==Math.floor(p/w)))continue;
    visited[q]=1;if(bytes[q*4+3]>175)queue[write++]=q;
   }
  }
  for(let p=0;p<w*h;p++)if(!mask[p]&&(bytes[p*4+3]<140||![p-1,p+1,p-w,p+w].some(q=>q>=0&&q<w*h&&mask[q])))bytes[p*4+3]=0;
  g.putImageData(data,0,0);
 }
 if(spec.trim){
  const d=g.getImageData(0,0,w,h);let x0=w,y0=h,x1=-1,y1=-1;
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++)if(d.data[(yy*w+xx)*4+3]>100){x0=Math.min(x0,xx);y0=Math.min(y0,yy);x1=Math.max(x1,xx);y1=Math.max(y1,yy);}
  if(x1<0)throw Error(`Empty stamp: ${spec.id}`);
  const trimmed=document.createElement('canvas');trimmed.width=x1-x0+1;trimmed.height=y1-y0+1;
  trimmed.getContext('2d').drawImage(result,x0,y0,trimmed.width,trimmed.height,0,0,trimmed.width,trimmed.height);return trimmed;
 }
 return result;
}
const letters=cfg.letters.map(s=>({...s,image:extract(s)}));
const labels=cfg.labels.map(s=>({...s,image:extract(s)}));
const cards=cfg.cards.map(s=>({...s,image:extract(s)}));
const stamps=(cfg.mobile.stamps??[]).map(s=>({...s,image:extract(s)}));
function drawPiece(piece,x,y,angle){
 const h=piece.width*piece.image.height/piece.image.width;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(piece.image,-piece.width/2,-h/2,piece.width,h);ctx.restore();
}
function falling(piece,t){
 const local=t-piece.start;if(local<0)return;
 const flight=piece.flight??cfg.motion.flight;
 let offset=0,angle=radians(piece.angle??0);
 if((piece.model??cfg.motion.model)==='spring'){
  const progress=local>=(cfg.motion.settle??.65)?1:1-Math.exp(-10*local)*Math.cos(17*local);
  offset=-(piece.distance??cfg.motion.distance??850)*(1-progress);angle+=(1-progress)*radians(piece.entryAngle??((piece.angle??0)>0?-16:16));
 }
 else if(local<flight){const u=local/flight;offset=-(piece.distance??H*.85)*(1-u*u);angle+=(1-u)*radians(piece.entryAngle??(piece.x<W/2?-22:22));}
 else{const u=local-flight;offset=-(piece.bounce??26)*Math.exp(-u*19)*Math.sin(u*25);angle+=.07*Math.exp(-u*18)*Math.sin(u*28);}
 drawPiece(piece,piece.x,piece.y+offset,angle);
}
function brand(t){ctx.drawImage(images[cfg.background.file],0,0,W,H);letters.forEach(p=>falling(p,t));labels.forEach(p=>falling(p,t));}
function dot(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=cfg.mobile.ink;ctx.fill();}
function cueScale(t,piece){
 const cue=(cfg.mobile.cues??[]).find(c=>c.id===piece.id);if(!cue||t<=cue.start||t>=cue.end)return 1;
 const u=t<cue.peak?(t-cue.start)/(cue.peak-cue.start):(cue.end-t)/(cue.end-cue.peak);
 return 1+(cue.amount??.12)*smooth(u);
}
function lesson(t){
 const paper=images[cfg.paper.file],crop=cfg.paper.crop??[0,0,paper.width,paper.height];
 ctx.drawImage(paper,...crop,0,0,W,H);
 const anchor=cfg.mobile.anchor,pins=[];
 ctx.fillStyle=cfg.mobile.ink;
 if(!cfg.mobile.hideBrandText){ctx.font=cfg.mobile.brandFont;ctx.textAlign='left';ctx.fillText(cfg.brand,...cfg.mobile.brandPosition);}
 stamps.forEach(p=>{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(radians(p.angle??0));ctx.drawImage(p.image,0,0,p.width,p.width*p.image.height/p.image.width);ctx.restore();});
 const layouts=cards.map((piece,i)=>{
  const h=piece.width*piece.image.height/piece.image.width;
  const a=radians(piece.angle??0)+radians(cfg.mobile.amplitude)*Math.sin(t*cfg.mobile.frequency+i*.9)+.018*Math.exp(-t*1.8)*Math.sin(t*9+i);
  const top=piece.topPin??.12,bottom=piece.bottomPin??.82;
  const scale=cueScale(t,piece),center=h*(.5-top);
  const world=y=>{const d=center+(y-center)*scale;return [piece.x-Math.sin(a)*d,piece.y+Math.cos(a)*d];};
  return {piece,h,a,top,scale,center,topPoint:world(0),bottomPoint:world(h*(bottom-top))};
 });
 layouts.forEach(v=>{
  const {piece,h,a,top,scale,center,topPoint,bottomPoint}=v;
  ctx.strokeStyle=cfg.mobile.ink;ctx.lineWidth=cfg.mobile.lineWidth;
  ctx.beginPath();ctx.moveTo(...anchor);ctx.lineTo(...topPoint);ctx.stroke();
  ctx.save();ctx.translate(piece.x,piece.y);ctx.rotate(a);ctx.translate(0,center);ctx.scale(scale,scale);ctx.translate(0,-center);ctx.drawImage(piece.image,-piece.width/2,-h*top,piece.width,h);ctx.restore();
  dot(...topPoint,cfg.mobile.pinRadius*scale);pins.push(bottomPoint);
 });
 ctx.beginPath();ctx.moveTo(...pins[0]);
 for(let i=1;i<pins.length;i++){const a=pins[i-1],b=pins[i];ctx.quadraticCurveTo((a[0]+b[0])/2,Math.max(a[1],b[1])+cfg.mobile.stringSag,...b);}
 ctx.stroke();pins.forEach(p=>dot(...p,cfg.mobile.pinRadius*.85));dot(...anchor,cfg.mobile.pinRadius*1.1);
 ctx.font=cfg.mobile.infoFont;ctx.textAlign='center';ctx.fillText(cfg.info,...cfg.mobile.infoPosition);
}
function openingMask(){
 const image=images[cfg.hole.file],w=image.width,h=image.height;
 const result=document.createElement('canvas');result.width=w;result.height=h;const g=result.getContext('2d');g.drawImage(image,0,0);
 const source=g.getImageData(0,0,w,h),dest=g.createImageData(w,h),seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
 const seed=cfg.hole.seed??[Math.floor(w/2),Math.floor(h/2)],start=seed[1]*w+seed[0];
 if(source.data[start*4+3]>80)throw Error('Hole seed must be in transparent center');
 let read=0,write=1;queue[0]=start;seen[start]=1;
 while(read<write){const p=queue[read++];dest.data[p*4+3]=255;
  if(p<w||p>=w*(h-1)||p%w===0||p%w===w-1)throw Error('Hole alpha leaks to image perimeter; use a closed rim or custom mask');
  for(const q of [p-1,p+1,p-w,p+w]){if(seen[q])continue;seen[q]=1;if(source.data[q*4+3]<80)queue[write++]=q;}
 }
 g.putImageData(dest,0,0);return result;
}
const mask=openingMask(),front=document.createElement('canvas');front.width=W;front.height=H;const fg=front.getContext('2d');
window.DUR=cfg.duration;
window.render=t=>{
 ctx.clearRect(0,0,W,H);ctx.fillStyle=cfg.paperColor;ctx.fillRect(0,0,W,H);
 if(cfg.mode==='brand'){brand(t);return;}
 if(cfg.mode==='lesson'){lesson(t);return;}
 if(t<cfg.hole.start){brand(t);return;}
 const dt=t-cfg.hole.start;lesson(dt);
 const hole=cfg.hole;
 if(dt>=hole.duration)return;
 let scale;
 if(dt<hole.expand)scale=hole.initialScale+(hole.pauseScale-hole.initialScale)*smooth(dt/hole.expand);
 else if(dt<hole.expand+hole.pause)scale=hole.pauseScale;
 else scale=hole.pauseScale+(hole.finalScale-hole.pauseScale)*smooth((dt-hole.expand-hole.pause)/(hole.duration-hole.expand-hole.pause));
 const below=ctx.getImageData(0,0,W,H);ctx.clearRect(0,0,W,H);brand(t);
 fg.clearRect(0,0,W,H);fg.drawImage(canvas,0,0);fg.globalCompositeOperation='destination-out';
 const [cx,cy]=hole.center;
 fg.save();fg.translate(cx,cy);fg.scale(scale,scale);fg.drawImage(mask,-W/2,-H/2,W,H);fg.restore();fg.globalCompositeOperation='source-over';
 ctx.putImageData(below,0,0);ctx.drawImage(front,0,0);
 ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);ctx.drawImage(images[hole.file],-W/2,-H/2,W,H);ctx.restore();
};
window.REVIEW={mode:cfg.mode??'intro',letters:letters.map(p=>({id:p.id,text:p.text,crop:p.crop,x:p.x,y:p.y})),cards:cards.map(p=>({id:p.id,text:p.text})),cues:cfg.mobile.cues??[],stamps:stamps.map(p=>p.id),holeClosed:true};
window.READY=true;window.render(0);
