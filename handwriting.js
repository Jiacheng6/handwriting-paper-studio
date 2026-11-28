/* Seeded spacing, character deformation and revision marks. No source text is changed. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed,index=0,salt=0){let a=(seed^Math.imul(index+1,0x45d9f3b)^salt)>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const amount=(c,key)=>clamp(Number(c[key])||0,0,1);
function penProfile(flow=.75){const v=clamp(Number(flow)||0,0,1);return{width:.98+v*.45,opacity:.86+v*.12};}
function spacing(seed,index,chaos){return 1+(rng(seed,index,0x1248)()-.5)*.18*clamp(chaos||0,0,1);}
function position(item,line,row,page,seed,c,sheet){
 const m=amount(c,'messy'),size=c.size,r=rng(seed,item.index,0x37a9),lr=rng(seed,page*113+row,0x56e3);
 const used=line.length?line.at(-1).x+line.at(-1).advance:0,indent=lr()*Math.min(Math.max(0,sheet.textWidth-used),size*.75)*m;
 const rise=(lr()-.5)*size*.09*m,slope=(lr()-.5)*size*.15*m,phase=lr()*Math.PI*2;
 let x=sheet.left+item.x+item.advance*.5+indent+(r()-.5)*size*.12*m;
 x=clamp(x,sheet.left+size*.35,sheet.left+sheet.textWidth-size*.35);
 let y=sheet.baseline(row,x)+rise+slope*(item.x/sheet.textWidth-.5)+Math.sin(item.x/(size*4.5)+phase)*size*.045*m+(r()-.5)*size*.075*m;
 y=clamp(y,(sheet.crop?.y||12)+size*.87,(sheet.crop?sheet.crop.y+sheet.crop.height:sheet.height-12)-size*.28);
 return{x,y,angle:(sheet.surface?0:sheet.angle?.(row,x)||0)+(r()-.5)*.022*m,paper:sheet.surface?{row,x,project:sheet.surface}:null};
}
function projectPath(path,map,size,step=4){
 if(!path.length)return[];const withW=path[0].length>2,out=[],first=map(path[0],0);out.push(withW?[first[0],first[1],path[0][2]]:first);
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],count=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*size/96/step));for(let k=1;k<=count;k++){const t=k/count,p=map([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],i);out.push(withW&&a.length>2&&b.length>2?[p[0],p[1],a[2]+(b[2]-a[2])*t]:p);}}
 return out;
}
function glyph(c,r,habit,damp=1){
 const chaos=amount(c,'strokeChaos'),intensity=c.style==='doctor'?c.intensity:c.style==='grass'?c.intensity*.78:c.style==='cursive'?c.intensity*.5:c.style==='note'?c.intensity*.33:c.style==='hand'?c.intensity*.3:0,size=c.size,rough=c.style==='doctor',note=c.style==='note';
 const sx=(note?.94:.98)+(r()-.5)*(.045+chaos*(rough?.30:.16))*damp,sy=rough?.65+(r()-.5)*(.10+chaos*.12)*damp:(note?1.06:.95)+(r()-.5)*(.055+chaos*.10)*damp;
 const slant=habit.slant+(r()-.5)*(.012+chaos*.022),angle=(habit.angle||0)+(r()-.5)*(.012+chaos*.025),phase=r()*Math.PI*2,phase2=r()*Math.PI*2;
 const drift=(r()-.5)*size*(.025+chaos*.025),cos=Math.cos(angle),sin=Math.sin(angle),bend=size*(chaos*(rough?.09:.055)+intensity*.018);
 const map=(p,stroke=0)=>{
  const xx=(p[0]-48)/48,yy=(p[1]-48)/48;
  const dx=Math.sin(yy*2.6+phase)*bend+Math.sin(stroke*2.17+phase)*size*chaos*.006;
  const dy=Math.sin(xx*2.5+phase2)*bend*.76+Math.cos(stroke*1.73+phase2)*size*chaos*.006;
  const by=(p[1]-76)*size/96*sy,ax=(p[0]-48)*size/96*sx-by*slant+dx,ay=by+dy+drift;
  return[ax*cos-ay*sin,ax*sin+ay*cos];
 };
 return{sx,sy,slant,angle,map};
}
function correction(seed,index,rate,ch){
 if(!/[\p{L}\p{N}]/u.test(ch)||!rate)return null;const r=rng(seed,index,0x7d2f);
 if(r()>=clamp(rate,0,1))return null;
 const choice=r();return{kind:choice<.82?'strike':choice<.90?'cross':'scribble',passes:r()<.72?1:2};
}
function markPaths(mark,x,y,size,r,bounds){
 const paths=[],left=bounds?bounds.left-size*.05:x-size*.45,right=bounds?bounds.right+size*.05:x+size*.45,top=bounds?bounds.top-size*.02:y-size*.53,bottom=bounds?bounds.bottom+size*.02:y-size*.02,mid=(top+bottom)/2,height=bottom-top;
 if(mark.kind==='cross')return[[[left,top],[right,bottom]],[[left,bottom],[right,top]],[[left-1,mid+2],[right+2,mid-2]]];
 if(mark.kind==='scribble'){
  const width=right-left,passes=clamp(mark.passes||2,1,4);
  for(let k=0;k<passes;k++){const path=[],steps=10+Math.floor(r()*5),phase=r()*2;
   for(let i=0;i<=steps;i++){const t=k%2?1-i/steps:i/steps;path.push([left+width*t+Math.sin(i*1.8+phase)*width*.075,mid+Math.sin(i*1.45+phase)*height*(.30+r()*.12)+(r()-.5)*height*.10]);}paths.push(path);
  }return paths;
 }
 for(let k=0;k<mark.passes;k++)paths.push([[left-size*.025*r(),mid+(k-1)*height*.16],[(left+right)/2,mid+(r()-.5)*height*.26],[right+size*.025*r(),mid+(k-1)*height*.12+(r()-.5)*height*.12]]);
 return paths;
}
function rewritePlan(bounds,x,y,size,sheet,occupied=[],r=()=>.5){
 const scale=.57+(r()-.5)*.08,gap=Math.max(2,size*(.055+r()*.025)),rewriteX=x+(r()-.5)*size*.14,rewriteY=bounds.top-gap-(bounds.bottom-y)*scale;
 const b={left:rewriteX+(bounds.left-x)*scale,right:rewriteX+(bounds.right-x)*scale,top:rewriteY+(bounds.top-y)*scale,bottom:bounds.top-gap};
 const paper=sheet.crop||{x:10,y:10,width:sheet.width-20,height:sheet.height-20};
 if(b.left<paper.x+3||b.right>paper.x+paper.width-3||b.top<paper.y+3||b.bottom>paper.y+paper.height-3)return null;
 if(occupied.some(p=>b.left<p.right+gap&&b.right>p.left-gap&&b.top<p.bottom+gap&&b.bottom>p.top-gap))return null;
 return{x:rewriteX,y:rewriteY,scale,bounds:b};
}
function emphasisIndices(text,phrase){
 const chars=Array.from(text),needle=Array.from(phrase.trim()),indices=new Set();if(!needle.length||needle.length>60)return indices;
 for(let i=0;i<=chars.length-needle.length;i++)if(needle.every((ch,j)=>chars[i+j]===ch))for(let j=0;j<needle.length;j++)indices.add(i+j);
 return indices;
}
const api={rng,spacing,position,glyph,projectPath,correction,markPaths,penProfile,rewritePlan,emphasisIndices};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Handwriting=api;
})(typeof window!=='undefined'?window:globalThis);
