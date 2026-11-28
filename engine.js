/* Layout, centerline extraction and ZIP packaging; runs without dependencies. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function rng(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const closers=/[，。、；：？！）】》」』”’,.!?;:%]/,openers=/[（【《「『“‘(]/;
function layout(text,cfg,measure){
 const width=cfg.contentWidth??cfg.width-cfg.margin*2,rows=cfg.rows??Math.max(1,Math.floor((cfg.height-cfg.margin*2)/cfg.row));
 const lines=[];let line=[],used=0;const chars=Array.from(text.replace(/\r\n?/g,'\n'));
 function flush(){lines.push(line);line=[];used=0;}
 for(let i=0;i<chars.length;i++){
  const ch=chars[i];if(ch==='\n'){flush();continue;}
  const advance=measure(ch,i),reserve=openers.test(ch)&&chars[i+1]&&chars[i+1]!=='\n'?measure(chars[i+1],i+1):0;
  if(used+advance+reserve>width&&line.length){
   if(closers.test(ch)){const last=line.length>1?line.pop():null;flush();if(last){line.push({...last,x:0});used=last.advance;}}
   else flush();
  }
  line.push({ch,x:used,advance,index:i});used+=advance;
 }
 if(line.length||!lines.length||chars.at(-1)==='\n')flush();
 const pages=[];for(let i=0;i<lines.length;i+=rows)pages.push(lines.slice(i,i+rows));
 return{pages,rows,characters:chars.length};
}
// The graph records visible geometry, not the original stroke order.
function thin(input,w,h){
 const a=Uint8Array.from(input);let changed=true,round=0;
 while(changed&&round++<80){changed=false;for(let pass=0;pass<2;pass++){
  const remove=[];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const p=y*w+x;if(!a[p])continue;
   const n=[a[p-w],a[p-w+1],a[p+1],a[p+w+1],a[p+w],a[p+w-1],a[p-1],a[p-w-1]];
   const sum=n.reduce((s,v)=>s+v,0);if(sum<2||sum>6)continue;
   let changes=0;for(let j=0;j<8;j++)if(!n[j]&&n[(j+1)%8])changes++;
   if(changes!==1)continue;
   if(pass===0?(n[0]*n[2]*n[4]||n[2]*n[4]*n[6]):(n[0]*n[2]*n[6]||n[0]*n[4]*n[6]))continue;
   remove.push(p);
  }
  if(remove.length)changed=true;for(const p of remove)a[p]=0;
 }}return a;
}
function trace(a,w,h){
 const neighbors=p=>{const x=p%w,y=Math.floor(p/w),n=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if((!dx&&!dy)||x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
   const q=p+dy*w+dx;if(a[q]){if(dx&&dy&&(a[p+dx]||a[p+dy*w]))continue;n.push(q);}
  }return n;};
 const nodes=[];for(let p=0;p<a.length;p++)if(a[p])nodes.push(p);
 const graph=new Map(nodes.map(p=>[p,neighbors(p)])),seen=new Set(),paths=[];
 const key=(p,q)=>p<q?p+':'+q:q+':'+p;
 const starts=[...nodes.filter(p=>graph.get(p).length!==2),...nodes.filter(p=>graph.get(p).length===2)];
 for(const p of starts){const nb=graph.get(p);if(!nb.length){paths.push([[p%w,Math.floor(p/w)]]);continue;}
  for(const q of nb){if(seen.has(key(p,q)))continue;const path=[p];let prev=p,cur=q;seen.add(key(prev,cur));
   while(true){path.push(cur);const ns=graph.get(cur);if(ns.length!==2)break;const next=ns[0]===prev?ns[1]:ns[0];if(seen.has(key(cur,next)))break;seen.add(key(cur,next));prev=cur;cur=next;}
   if(path.length>=2)paths.push(path.map(v=>[v%w,Math.floor(v/w)]));
  }
 }return paths;
}
function simplify(points,epsilon){
 if(points.length<3)return points;const a=points[0],b=points.at(-1);let max=0,idx=0;
 for(let i=1;i<points.length-1;i++){const p=points[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1),d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);if(d>max){max=d;idx=i;}}
 return max>epsilon?[...simplify(points.slice(0,idx+1),epsilon).slice(0,-1),...simplify(points.slice(idx),epsilon)]:[a,b];
}
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;}return(c^0xffffffff)>>>0;}
function zip(entries){
 const chunks=[],directory=[];let offset=0;const enc=new TextEncoder();
 function record(n){const b=new Uint8Array(n);return[b,new DataView(b.buffer)];}
 for(const entry of entries){const name=enc.encode(entry.name),data=entry.data,crc=crc32(data),[local,v]=record(30+name.length);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.set(name,30);chunks.push(local,data);
  const[central,c]=record(46+name.length);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,33,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,offset,true);central.set(name,46);directory.push(central);offset+=local.length+data.length;
 }
 const dirSize=directory.reduce((s,b)=>s+b.length,0),[end,e]=record(22);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,dirSize,true);e.setUint32(16,offset,true);return new Blob([...chunks,...directory,end],{type:'application/zip'});
}
const api={rng,layout,thin,trace,simplify,zip,crc32};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkEngine=api;
})(typeof window!=='undefined'?window:globalThis);
