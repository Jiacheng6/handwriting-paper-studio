/* Simulated pen slips: a wrong glyph is deleted; the source glyph is preserved. */
(function(root){
'use strict';
const N=typeof module!=='undefined'&&module.exports?require('./handwriting.js'):root.Handwriting;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rates(after=85,above=10,gap=5){const a=[after,above,gap].map(x=>Math.max(0,Number(x)||0)),sum=a.reduce((s,v)=>s+v,0);return sum?a.map(x=>x/sum):[.85,.1,.05];}
function balance(values,changed,value){const out=values.map(v=>clamp(Number(v)||0,0,100)),v=clamp(Number(value)||0,0,100),others=[0,1,2].filter(i=>i!==changed),sum=out[others[0]]+out[others[1]];out[changed]=v;out[others[0]]=Math.round((100-v)*(sum?out[others[0]]/sum:.5));out[others[1]]=100-v-out[others[0]];return out;}
const confusions={'的':'地得','地':'的得','得':'的地','在':'再','再':'在','已':'己巳','己':'已','日':'曰目','目':'日','末':'未','未':'末','休':'体','体':'休','午':'牛','牛':'午','情':'清晴','清':'情','晴':'睛','睛':'晴','人':'入','入':'人','大':'太天','天':'大','土':'士','士':'土','今':'令','令':'今','干':'千','千':'干','明':'朋','朋':'明'};
function wrongGlyph(chars,index,r){const ch=chars[index];if(confusions[ch]){const list=Array.from(confusions[ch]);return list[Math.floor(r()*list.length)];}if(/[0-9]/.test(ch))return String((+ch+1+Math.floor(r()*8))%10);if(/[a-z]/i.test(ch)){const base=ch===ch.toUpperCase()?65:97;return String.fromCharCode(base+(ch.charCodeAt(0)-base+1+Math.floor(r()*24))%26);}if(/\p{Script=Han}/u.test(ch)){const nearby=chars.slice(Math.max(0,index-3),index+4).filter(x=>x!==ch&&/\p{Script=Han}/u.test(x));const list=nearby.length?nearby:Array.from('日人大小上下行');return list[Math.floor(r()*list.length)];}return null;}
function plan(text,c,seed){const chars=Array.from(text.replace(/\r\n?/g,'\n')),out=new Map(),weights=rates(c.rewriteAfter,c.rewriteAbove,c.rewriteGap);let previous=-Infinity;for(let i=0;i<chars.length;i++){
 if(i-previous<Math.max(1,c.minGap||1)||!/[\p{L}\p{N}]/u.test(chars[i]))continue;const r=N.rng(seed,i,0x4db3);if(r()>=clamp(c.mistakes||0,0,1))continue;const wrong=wrongGlyph(chars,i,r);if(!wrong||wrong===chars[i])continue;const p=r(),placement=p<weights[0]?'after':p<weights[0]+weights[1]?'above':'gap';
 const smear=r()<clamp(c.smear??.9,0,1);out.set(i,{index:i,correct:chars[i],wrong,placement,mark:{kind:smear?'scribble':'strike',passes:smear?2+Math.floor(r()*2):1+Math.floor(r()*2)}});previous=i;
 }
 // Distribute rare placements in small batches so a short note is still mostly inline.
 const values=[...out.values()],names=['after','above','gap'];
 for(let start=0;start<values.length;start+=20){const chunk=values.slice(start,start+20),quota=weights.map(w=>Math.floor(w*chunk.length)),fractions=weights.map((w,i)=>({i,rest:w*chunk.length-quota[i]})).sort((a,b)=>b.rest-a.rest);let left=chunk.length-quota.reduce((a,b)=>a+b,0);for(let i=0;i<left;i++)quota[fractions[i].i]++;
  const deck=quota.flatMap((count,i)=>Array(count).fill(names[i])),r=N.rng(seed,start,0x6c31);for(let i=deck.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}chunk.forEach((p,i)=>p.placement=deck[i]);
 }
 return out;}
function metrics(p,correct,wrong,size,scale=.65){const space=size*.22;if(!p)return{advance:correct,offset:0,correctAdvance:correct};if(p.placement==='above')return{advance:Math.max(correct,wrong),offset:0,correctAdvance:correct};const right=p.placement==='gap'?correct*scale:correct;return{advance:wrong+space+right,offset:wrong+space,correctAdvance:right};}
function move(b,x,y){return{left:b.left+x,right:b.right+x,top:b.top+y,bottom:b.bottom+y};}
function place(p,wrong,relative,anchor,size,sheet,occupied=[],r=()=>.5){let x=anchor.x,y=anchor.y;if(p.placement==='above'){x=(wrong.left+wrong.right-relative.left-relative.right)/2+(r()-.5)*size*.1;y=wrong.top-size*(.06+r()*.03)-relative.bottom;}else if(p.placement==='gap')y-=size*.18;
 const bounds=move(relative,x,y),paper=sheet.crop||{x:8,y:8,width:sheet.width-16,height:sheet.height-16};if(bounds.left<paper.x+2||bounds.right>paper.x+paper.width-2||bounds.top<paper.y+2||bounds.bottom>paper.y+paper.height-2)return null;
 if(p.placement!=='above'&&bounds.left<wrong.right+size*.12&&bounds.right>wrong.left-size*.12&&bounds.top<wrong.bottom+2&&bounds.bottom>wrong.top-2)return null;
 if(p.placement!=='after'&&occupied.some(b=>bounds.left<b.right+2&&bounds.right>b.left-2&&bounds.top<b.bottom+2&&bounds.bottom>b.top-2))return null;return{x,y,bounds};}
const api={rates,balance,wrongGlyph,plan,metrics,move,place};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RevisionEngine=api;
})(typeof window!=='undefined'?window:globalThis);
