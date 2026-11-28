(function(){
'use strict';
const $=id=>document.getElementById(id),E=window.InkEngine,P=window.PaperSurface,N=window.Handwriting,S=window.WritingPresets,R=window.RevisionEngine;
const controls=['style','font','paper','ink','size','letterSpacing','lineHeight','intensity','photoAmount','margin','photoSpacing','mistakeRate','smearRate','rewriteAfter','rewriteAbove','rewriteGap','rewriteSize','minGap','messyRatio','strokeChaos','inkFlow','emphasisText','tilt'];
const presets=S.items;let lastPreset='presetDoctor';
const W=794,H=1123,M=70,SCALE=2,QING_WIDTH=1.7;
let seed=Date.now()>>>0,pageIndex=0,pages=[[]],cfg=null,busy=false,timer=0,revision=0,db=null;
let library=new Map(),glyphCache=new Map(),customFont=null,storageWarning='',isExporting=false;
const photoPapers=new Map();
const sampleText='把日子慢慢写下来\n\n今天整理了一些零散的想法。很多事情不必急着找到答案，先记下来，过一阵子再回头看看。\n\n读书的时候，把喜欢的句子留下；做事的时候，把重要的步骤理清。纸上的几行字，既是记录，也给自己留一点余地。\n\n明天要做的事：\n一、读完手边的书，记下三点收获。\n二、整理文件，把没完成的事情列出来。\n三、早点休息，给自己留一点空闲。';
function status(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function grainInk(g,ink,r){
 const size=240,tile=canvas(size,size),x=tile.getContext('2d'),d=x.createImageData(size,size);
 for(let i=3;i<d.data.length;i+=4)d.data[i]=(Math.pow(r(),2)*80)|0;
 x.putImageData(d,0,0);
 g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-out';
 g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,ink.width,ink.height);g.restore();
}
const tick=()=>new Promise(r=>setTimeout(r,0));
const outputScale=c=>c.paper==='scan'?2480/W:SCALE;
function readConfig(){
 const paper=$('paper').value;
 return{style:$('style').value,font:customFont&&$('font').value==='custom'?'PersonalFont':$('font').value==='mine'?S.fonts.yozai.family:(S.fonts[$('font').value]||S.fonts.builtin).family,paper,ink:$('ink').value,size:+$('size').value*P.textScale(paper),row:+$('size').value*+$('lineHeight').value*1.9,lineHeight:+$('lineHeight').value,letterSpacing:+$('letterSpacing').value*P.textScale(paper),intensity:+$('intensity').value/100,scene:paper==='scan'?'flat':'photo',photo:+$('photoAmount').value/100,mine:$('font').value==='mine',margin:+$('margin').value,photoSpacing:+$('photoSpacing').value,mistakes:+$('mistakeRate').value/100,smear:+$('smearRate').value/100,rewriteAfter:+$('rewriteAfter').value,rewriteAbove:+$('rewriteAbove').value,rewriteGap:+$('rewriteGap').value,rewriteScale:+$('rewriteSize').value/100,minGap:+$('minGap').value,messy:+$('messyRatio').value/100,strokeChaos:+$('strokeChaos').value/100,inkFlow:+$('inkFlow').value/100,emphasis:$('emphasisText').value,tilt:+$('tilt').value,text:$('text').value.replace(/\r\n?/g,'\n')};
}
function counts(){const chars=Array.from($('text').value);$('charCount').textContent=chars.length.toLocaleString()+' / 10,000 字';
 const needed=[...new Set(chars.filter(c=>! /\s/.test(c)))],covered=needed.filter(c=>library.has(c));
 $('libraryCount').textContent=library.size;
 const mineMode=$('font').value==='mine';
 $('coverage').textContent=mineMode?(library.size?`本篇字库覆盖 ${covered.length} / ${needed.length} 个不同字符；缺字用悠哉手写补齐。`:'还没有个人样本，可在「我的笔迹」里采集并导入。'):'字库暂不参与：整页使用所选字形底本；要整页用自己的字，请在上方选择「我的字迹」。';
 for(const id of ['size','letterSpacing','lineHeight','intensity','photoAmount','margin','inkFlow','messyRatio','strokeChaos','mistakeRate','smearRate','rewriteSize','minGap']){
  $(id+'Out').value=$(id).value;const field=$(id+'Value');if(field&&document.activeElement!==field)field.value=$(id).value;
 }
 if(document.activeElement!==$('tiltValue'))$('tiltValue').value=$('tilt').value;
 $('revisionSummary').textContent=`笔误 ${$('mistakeRate').value}% · 涂抹 ${$('smearRate').value}% · 后接 ${$('rewriteAfter').value}%`;
 $('gapTotal').textContent=`合计 ${+$('rewriteAfter').value + +$('rewriteAbove').value + +$('rewriteGap').value}%`;

 const chosen=Object.entries(presets).find(([,p])=>p.font===$('font').value&&p.style===$('style').value);
 if(chosen)lastPreset=chosen[0];for(const id of Object.keys(presets)){const selected=chosen?.[0]===id;$(id).classList.toggle('selected',selected);$(id).setAttribute('aria-pressed',String(selected));}
 $('presetHint').textContent=chosen?chosen[1].name+' · '+(Object.entries(S.values(chosen[1])).every(([key,value])=>$(key).value===value)?'已调校':'已微调'):'当前使用自定义字迹';
 $('tiltOut').value=(+$('tilt').value>0?'+':'')+$('tilt').value+'°';
 const paper=$('paper').value,photo=P.isPhoto(paper),ruled=P.isRuled(paper);$('lineHeight').disabled=false;$('lineHeightField').hidden=false;$('photoSpacingField').hidden=!ruled;
 $('spacingHint').textContent=ruled?'1 倍按所选横线排布；调大拉开行距，调小更紧凑。':'1 倍为默认行距，调大更疏，调小更紧。';$('photoAmountField').hidden=!photo;$('paperHint').textContent=P.types[paper]?.hint||'';
 $('paperSwatch').hidden=!photo;if(photo)$('paperSwatch').style.backgroundImage='url("assets/papers/'+P.types[paper].file+'")';

}
function saveDraft(){const state={text:$('text').value,values:{paperPhotoVersion:1,calibratedPresets:3,spacingVersion:1}};for(const id of controls)state.values[id]=$(id).type==='checkbox'?$(id).checked:id==='font'&&$(id).value==='custom'?'builtin':$(id).value;
 try{localStorage.setItem('shouxie-draft-v2',JSON.stringify(state));}catch{storageWarning='浏览器未允许保存草稿，请先导出文字或成品。';}}
function restoreDraft(){try{const state=JSON.parse(localStorage.getItem('shouxie-draft-v2'));if(!state){$('text').value=sampleText;return;}$('text').value=String(state.text??'').slice(0,10000);for(const id of controls){if(state.values?.[id]===undefined)continue;if($(id).type==='checkbox')$(id).checked=!!state.values[id];else $(id).value=state.values[id];}
 if(!state.values?.spacingVersion)$('lineHeight').value=Math.max(.6,Math.min(3,(+state.values?.lineHeight||1.9)/1.9));
 if(!state.values?.paperPhotoVersion)$('paper').value='photo-lined';
 
 if(!P.types[$('paper').value])$('paper').value=state.values?.paper==='photo-lined'?'photo-lined':'scan';
 if(state.values?.calibratedPresets!==3){const item=$('font').value==='longcang'?presets.presetEveryday:$('font').value==='yozai'?presets.presetClear:$('font').value==='builtin'?presets.presetCursive:presets.presetDoctor;for(const[key,value]of Object.entries(S.values(item)))$(key).value=value;}
 }catch{$('text').value=sampleText;}}
async function openDB(){try{db=await new Promise((resolve,reject)=>{const req=indexedDB.open('shouxie-personal-v2',1);req.onupgradeneeded=()=>req.result.createObjectStore('glyphs',{keyPath:'ch'});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
 const records=await new Promise((resolve,reject)=>{const req=db.transaction('glyphs').objectStore('glyphs').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});library=new Map(records.map(r=>[r.ch,r.variants]));
 }catch{storageWarning='浏览器未允许保存笔迹，当前样本只能临时使用，请备份字库。';}}
function persist(records){if(!db)return Promise.reject(new Error('本地字库存储不可用'));return new Promise((resolve,reject)=>{const tx=db.transaction('glyphs','readwrite'),store=tx.objectStore('glyphs');for(const r of records)r.variants.length?store.put(r):store.delete(r.ch);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
function cropInk(source){const g=source.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,source.width,source.height),a=d.data;let left=source.width,right=-1,top=source.height,bottom=-1;
 for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++){if(a[(y*source.width+x)*4+3]>40){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
 if(right<left)return null;return{left,top,width:right-left+1,height:bottom-top+1};}
function normalize(source,target=80,punctuation=false){const box=cropInk(source);if(!box)return null;const out=canvas(96,96),g=out.getContext('2d'),scale=target/Math.max(box.width,box.height),width=box.width*scale,height=box.height*scale,x=punctuation?18:(96-width)/2,y=punctuation?72-height:(96-height)/2;
 g.drawImage(source,box.left,box.top,box.width,box.height,x,y,width,height);return{canvas:out,box,scale,x,y};}
function imageFrom(url){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('图片无法读取'));im.src=url;});}
async function loadPhotoPaper(paper){
 if(photoPapers.has(paper))return photoPapers.get(paper);
 const source=paper==='photo-lined'?window.PhotoPaperSource:window.PaperPhotoSources?.[paper];
 if(!source)throw new Error('纸张底图未能载入，请检查 assets 里的纸张脚本是否完整');
 const pending=imageFrom(source).catch(()=>{photoPapers.delete(paper);throw new Error('纸张图片无法读取，请检查 assets 文件夹');});photoPapers.set(paper,pending);return pending;
}
function rasterPaths(c,thr=65){const a=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,96,96).data,bits=new Uint8Array(96*96);for(let i=0;i<bits.length;i++)bits[i]=a[i*4+3]>thr?1:0;
 return E.trace(E.thin(bits,96,96),96,96).filter(p=>p.length>0);}
async function glyph(ch,variant,c){const mine=c.mine?library.get(ch):null,which=mine?variant%mine.length:-1,key=c.font+'|'+ch+'|'+which;
 if(glyphCache.has(key))return glyphCache.get(key);let out=canvas(96,96),paths;
 if(mine){const s=mine[which];out.getContext('2d').drawImage(await imageFrom(s.png),0,0,96,96);paths=s.paths?.length?s.paths:rasterPaths(out);}
 else{const g=out.getContext('2d');const fam=c.font==='InkLong'?(/[fF]/.test(ch)?'InkLiu':/[A-Za-z0-9\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/.test(ch)?'InkLong':'InkYozai'):c.font;g.fillStyle='#000';g.font=(c.font==='InkQing'?96:c.font==='InkLong'?96:80)+'px "'+fam+'", "InkYozai"';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,48,48);const box=cropInk(out);if(box){const dx=48-(box.left+box.width/2);if(Math.abs(dx)>.5){const shifted=canvas(96,96);shifted.getContext('2d').drawImage(out,dx,0);out=shifted;}}paths=rasterPaths(out,c.font==='InkLong'?20:65);}
 const result={canvas:out,paths};if(glyphCache.size>1500)glyphCache.clear();glyphCache.set(key,result);return result;
}
function advance(ch,c,index){let width;if(ch==='\t')width=c.size*2;else if(/\s/.test(ch))width=c.size*.42;else if(/[，。、；：？！,.!?;:]/.test(ch))width=c.size*.48;else if(/[\x00-\x7F]/.test(ch))width=c.size*.53;else width=c.size*(c.style==='doctor'?.88:c.style==='note'?.95:1.02);return Math.max(c.size*.12,width+(c.letterSpacing||0))*N.spacing(seed,index,c.messy);}
function paperCanvas(c,r){const scale=outputScale(c),out=canvas(Math.round(W*scale),Math.round(H*scale)),g=out.getContext('2d');g.scale(scale,scale);g.fillStyle=c.paper==='scan'?'#fff':'#faf9f3';g.fillRect(0,0,W,H);
 if(c.paper==='scan'){g.lineWidth=.45;g.strokeStyle='#b8b8b8';for(let y=M+c.row*.78;y<H-M;y+=c.row){g.beginPath();g.moveTo(M-12,y);g.lineTo(W-M+12,y);g.stroke();}return out;}
 const light=g.createLinearGradient(0,0,W,H);light.addColorStop(0,'#ffffff75');light.addColorStop(1,'#b8b3a314');g.fillStyle=light;g.fillRect(0,0,W,H);
 g.lineWidth=.6;g.strokeStyle=c.paper==='redgrid'?'#c7686866':'#88a9bd66';const row=c.paper==='redgrid'?c.row:c.row;
 if(c.paper!=='white'){for(let y=M+row*.78;y<H-M+1;y+=row){g.beginPath();g.moveTo(M-12,y);g.lineTo(W-M+12,y);g.stroke();}
 if(c.paper==='grid'||c.paper==='redgrid'){const step=c.paper==='redgrid'?c.size:row;for(let x=M-12;x<=W-M+12;x+=step){g.beginPath();g.moveTo(x,M+row*.78);g.lineTo(x,H-M);g.stroke();}}}
 for(let i=0;i<6500;i++){g.fillStyle=r()<.5?'#796e5010':'#ffffff35';g.fillRect(r()*W,r()*H,.4+r(),.4+r());}return out;
}
function smoothStroke(g,points,width,alpha,r){if(!points.length)return;g.globalAlpha=alpha;g.lineCap='round';g.lineJoin='round';const real=Array.isArray(width);
 if(points.length===1){g.lineWidth=real?width[0]:width;g.beginPath();g.arc(points[0][0],points[0][1],g.lineWidth*.6,0,Math.PI*2);g.fill();return;}
 let from=points[0];const pressure=.9+r()*.12;
 for(let i=1;i<points.length;i++){const a=points[i],b=points[i+1],to=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a,t=i/(points.length-1);
  g.lineWidth=real?width[Math.min(i,width.length-1)]*pressure:width*pressure*(.7+.3*Math.sin(Math.PI*t));g.globalAlpha=real?alpha:alpha*(.9+.1*Math.sin(Math.PI*t));g.beginPath();g.moveTo(...from);g.quadraticCurveTo(a[0],a[1],to[0],to[1]);g.stroke();from=to;}
}
function inkWidthOf(data,size,habit){const ws=[];for(const p of data?.paths||[])for(const q of p)if(q.length>2)ws.push(q[2]);if(!ws.length)return habit.width;ws.sort((a,b)=>a-b);return ws[ws.length>>1]*size/96*(habit.inkK||1);}
function drawGlyph(g,data,x,y,c,r,habit,prior){
 const intensity=c.style==='doctor'?c.intensity:c.style==='grass'?c.intensity*.78:c.style==='cursive'?c.intensity*.5:c.style==='note'?c.intensity*.33:c.style==='hand'?c.intensity*.3:0,size=c.size,realGlyph=!!(data.paths?.[0]?.[0]&&data.paths[0][0].length>2),shape=N.glyph(c,r,habit,realGlyph?.35:1),{sx,sy,slant,angle}=shape;
 const map=(p,stroke)=>{let q=shape.map(p,stroke);if(habit.paper){const paper=habit.paper;q=paper.project(paper.row,paper.x,q[0],q[1]);}return[x+q[0],y+q[1]];};
 if(c.style==='original'){
  const tint=canvas(96,96),t=tint.getContext('2d');t.drawImage(data.canvas,0,0);t.globalCompositeOperation='source-in';t.fillStyle=c.ink;t.fillRect(0,0,96,96);
  let mat=null;
  if(habit.paper){const pp=habit.paper,o=pp.project(pp.row,pp.x,0,0),ax=pp.project(pp.row,pp.x,1,0),ay=pp.project(pp.row,pp.x,0,1),fx=Math.min(2.5,Math.max(.3,ax[0]-o[0])),fy=Math.min(2.5,Math.max(.3,ay[1]-o[1]));mat=[fx,ax[1]-o[1],fy];}
  g.save();g.translate(x,y);if(mat)g.transform(mat[0],mat[1],0,mat[2],0,0);else g.rotate(angle);g.transform(1,0,-slant,1,0,0);g.globalAlpha=Math.min(1,.5+c.inkFlow*.5);g.drawImage(tint,-size/2,-size*.79,size,size);g.restore();
  const project=(u,v)=>mat?[u*mat[0],u*mat[1]+v*mat[2]]:[u*Math.cos(angle)-v*Math.sin(angle),u*Math.sin(angle)+v*Math.cos(angle)];
  const corners=[[-size/2,-size*.79],[size/2,-size*.79],[-size/2,size*.21],[size/2,size*.21]].map(([a,b])=>{const u=a-b*slant,v=b,p=project(u,v);return[x+p[0],y+p[1]];});
  return{tail:null,bounds:{left:Math.min(...corners.map(p=>p[0])),right:Math.max(...corners.map(p=>p[0])),top:Math.min(...corners.map(p=>p[1])),bottom:Math.max(...corners.map(p=>p[1]))}};
 }
 let paths=data.paths.map(p=>E.simplify(p,(['hand','note'].includes(c.style)? .55:1)+intensity*(c.style==='doctor'?3.5:1.8)+c.strokeChaos*(c.style==='doctor'?1.5:.65))).filter(p=>p.length>0);
 // Order nearby pieces as one hurried gesture; use actual sample trajectories when supplied.
 const ordered=[];let cursor=[18,25];while(paths.length){let best=0,reverse=false,distance=Infinity;
  for(let i=0;i<paths.length;i++){for(const rev of [false,true]){const p=rev?paths[i].at(-1):paths[i][0],d=Math.hypot(p[0]-cursor[0],p[1]-cursor[1]);if(d<distance){best=i;reverse=rev;distance=d;}}}
  let p=paths.splice(best,1)[0];if(reverse)p=p.slice().reverse();ordered.push(p);cursor=p.at(-1);
 }
 let prev=null,first=null;const bounds={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
 const include=points=>{for(const p of points){bounds.left=Math.min(bounds.left,p[0]);bounds.right=Math.max(bounds.right,p[0]);bounds.top=Math.min(bounds.top,p[1]);bounds.bottom=Math.max(bounds.bottom,p[1]);}};
 for(let stroke=0;stroke<ordered.length;stroke++){const path=ordered[stroke];const rawW=path[0]?.length>2;let points=habit.paper?N.projectPath(path,p=>map(p,stroke),size):path.map(p=>{const q=map(p,stroke);return rawW?[q[0],q[1],p[2]]:q;});const widths=rawW?points.map(p=>p[2]*size/96*(habit.inkK||1)):null;include(points);if(!first)first=points[0];
  if(prev&&r()<(['hand','note'].includes(c.style)? .025+intensity*.4+c.strokeChaos*.10:.12+intensity*.8)&&Math.hypot(points[0][0]-prev[0],points[0][1]-prev[1])<size*.85){const mid=[(prev[0]+points[0][0])/2+size*.10*intensity,(prev[1]+points[0][1])/2-size*.10*intensity];include([mid]);smoothStroke(g,[prev,mid,points[0]],habit.width*.60,(widths?habit.inkAlpha:habit.opacity)*.86,r);}
  smoothStroke(g,points,widths||habit.width*(.82+r()*(.32+c.strokeChaos*.15)),(widths?habit.inkAlpha:habit.opacity)*(.96+r()*.04),r);prev=points.at(-1);
  if(path.length>2&&r()<c.strokeChaos*.23){const tip=points.at(-1),before=points.at(-2),dx=tip[0]-before[0],dy=tip[1]-before[1],length=Math.hypot(dx,dy)||1;
   const flick=[tip[0]+dx/length*size*.09,tip[1]+dy/length*size*.09-size*.025];include([flick]);smoothStroke(g,[tip,flick],habit.width*.49,(widths?habit.inkAlpha:habit.opacity)*.78,r);}
 }
 // A connecting stroke follows the end of one character to the start of the next.
 if(prior&&first&&r()<intensity*.88&&Math.hypot(first[0]-prior[0],first[1]-prior[1])<size*1.7){smoothStroke(g,[prior,[(prior[0]+first[0])/2+size*.12,(prior[1]+first[1])/2-size*.13],first],habit.width*.58,(realGlyph?habit.inkAlpha:habit.opacity)*.83,r);}
 return{tail:prev,bounds:Number.isFinite(bounds.left)?bounds:null};
}
function drawRevision(g,mark,x,y,c,r,habit,bounds){g.save();for(const points of N.markPaths(mark,x,y,c.size,r,bounds))smoothStroke(g,points,habit.width*(.82+r()*.26),habit.opacity,r);g.restore();}
function drawEmphasis(g,positions,selected,c,r,habit,row,sheet){
 const groups=[];let group=[];for(const p of positions){if(selected.has(p.index)){if(group.length&&p.index!==group.at(-1).index+1){groups.push(group);group=[];}group.push(p);}else if(group.length){groups.push(group);group=[];}}if(group.length)groups.push(group);
 g.save();for(const items of groups){const left=Math.min(...items.map(p=>p.bounds.left)),right=Math.max(...items.map(p=>p.bounds.right)),base=Math.max(...items.map(p=>p.bounds.bottom))+c.size*.075;
  if(sheet.surface){const offset=Math.max(...items.map(p=>p.bounds.bottom-sheet.baseline(row,(p.bounds.left+p.bounds.right)/2)))+c.size*.075,count=Math.max(2,Math.ceil((right-left)/12)),points=Array.from({length:count+1},(_,i)=>{const x=left+(right-left)*i/count;return[x,sheet.baseline(row,x)+offset];});smoothStroke(g,points,habit.width*.85,habit.inkAlpha||habit.opacity,r);}
  else smoothStroke(g,[[left,base],[(left+right)/2,base+c.size*.03],[right,base-c.size*.015]],habit.width*.85,habit.inkAlpha||habit.opacity,r);
 }g.restore();
}
function photograph(raw,c,r){
 if(c.paper==='scan')return raw;
 if(P.isPhoto(c.paper)){
  if(c.photo){const g=raw.getContext('2d'),shade=g.createLinearGradient(0,0,raw.width,raw.height);shade.addColorStop(0,`rgba(255,251,236,${c.photo*.055})`);shade.addColorStop(.5,'rgba(255,255,255,0)');shade.addColorStop(1,`rgba(35,36,31,${c.photo*.035})`);g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle=shade;g.fillRect(0,0,raw.width,raw.height);g.restore();}
  if(c.scene==='flat'){const crop=P.spec(c).crop,out=canvas(crop.width*SCALE,crop.height*SCALE);out.getContext('2d').drawImage(raw,crop.x*SCALE,crop.y*SCALE,out.width,out.height,0,0,out.width,out.height);return out;}
  return raw;
 }
 if(c.scene==='flat')return raw;const pad=62,out=canvas((W+pad*2)*SCALE,(H+pad*2)*SCALE),g=out.getContext('2d');g.scale(SCALE,SCALE);const ww=out.width/SCALE,hh=out.height/SCALE;
 const bg=g.createLinearGradient(0,0,ww,hh);bg.addColorStop(0,'#c9c6bf');bg.addColorStop(1,'#9e9e96');g.fillStyle=bg;g.fillRect(0,0,ww,hh);
 for(let i=0;i<450;i++){g.fillStyle='#413b3005';g.fillRect(r()*ww,0,.5+r(),hh);}
 g.save();g.translate(ww/2,hh/2);g.rotate((-.9+c.photo*-.7)*Math.PI/180);g.transform(1,0,c.photo*.012,1,0,0);g.shadowColor='#24231e50';g.shadowBlur=18+c.photo*22;g.shadowOffsetX=3;g.shadowOffsetY=8;g.drawImage(raw,-W/2,-H/2,W,H);g.restore();
 const glow=g.createLinearGradient(0,0,ww,hh);glow.addColorStop(0,`rgba(255,252,237,${c.photo*.19})`);glow.addColorStop(.6,'rgba(255,255,255,0)');glow.addColorStop(1,`rgba(40,37,28,${c.photo*.12})`);g.fillStyle=glow;g.fillRect(0,0,ww,hh);return out;
}
async function renderPage(index,c,token){
 const r=E.rng(seed+index*7853),pen=N.penProfile(c.inkFlow),habit={slant:Math.tan(c.tilt*Math.PI/180)+(r()-.5)*.015,width:c.size/32*(.76+r()*.06)*pen.width*(c.style==='note'?1.12:1)*(c.font==='InkQing'?QING_WIDTH:1),opacity:pen.opacity,inkK:.42+c.inkFlow*.62,inkAlpha:pen.opacity*(.5+c.inkFlow*.5)},sheet=P.spec(c),occupied=[],emphasis=N.emphasisIndices(c.text,c.emphasis),measure=canvas(1,1).getContext('2d');
 let raw;if(P.isPhoto(c.paper)){const im=await loadPhotoPaper(c.paper);raw=canvas(sheet.width*SCALE,sheet.height*SCALE);raw.getContext('2d').drawImage(im,0,0,raw.width,raw.height);}else raw=paperCanvas(c,r);
 const ink=canvas(raw.width,raw.height),g=ink.getContext('2d');g.scale(outputScale(c),outputScale(c));g.fillStyle=c.ink;g.strokeStyle=c.ink;let n=0,markCount=0;const details=[];
 if(sheet.crop){g.beginPath();g.rect(sheet.crop.x,sheet.crop.y,sheet.crop.width,sheet.crop.height);g.clip();}
 const occurrences=new Map();for(let row=0;row<pages[index].length;row++){
  const line=pages[index][row],positions=[];let prior=null;
  for(const item of line){if(item.kind==='rule'){const x0=sheet.left+item.x,x1=x0+item.width,len=x1-x0,yy=sheet.baseline(row,(x0+x1)/2)+item.dy;const amp=Math.min(c.size*.15,Math.max(1.5,len*.018)),slope=(r()-.5)*c.size*.09,bend=(r()-.5)*amp*1.8,n=Math.max(3,Math.round(len/(c.size*1.3)));let drift=0;const pts=[];for(let i=0;i<=n;i++){const t=i/n;drift=(drift+(r()-.5)*amp*.5)*.62;pts.push([x0+len*t,yy+slope*(t-.5)+bend*Math.sin(Math.PI*t)+drift]);}smoothStroke(g,pts,habit.width*(.95+r()*.3),habit.opacity*.9,r);continue;}
   if(/\s/.test(item.ch)){prior=null;continue;}
   const seen=occurrences.get(item.ch)||0;occurrences.set(item.ch,seen+1);const data=await glyph(item.ch,seen+index,c);if(token!==revision)return null;
   const error=item.tex?null:c.revisions.get(item.index),base=item.tex?item.advance:advance(item.ch,c,item.index),wrongAdvance=error?advance(error.wrong,c,item.index):0,metrics=R.metrics(error,base,wrongAdvance,c.size,c.rewriteScale);
   const correctItem={...item,x:item.x+metrics.offset,advance:metrics.correctAdvance},pos=N.position(correctItem,line,row,index,seed,c,sheet),letterHabit={...habit,angle:pos.angle,paper:pos.paper};let written=null;
   if(error){
    const wrongData=await glyph(error.wrong,seen+index,c);if(token!==revision)return null;
    const wp=N.position({...item,advance:wrongAdvance},line,row,index,seed,c,sheet),wh={...habit,angle:wp.angle,paper:wp.paper},wrongShape=drawGlyph(measure,wrongData,0,0,c,N.rng(seed,item.index,0x5f13),wh,null);
    const rc=error.placement==='after'?c:{...c,size:c.size*c.rewriteScale},rh={...letterHabit,width:habit.width*(error.placement==='after'?1:.83)},rightShape=drawGlyph(measure,data,0,0,rc,N.rng(seed,item.index,0x2b57),rh,null);
    if(wrongShape.bounds&&rightShape.bounds){const wb=R.move(wrongShape.bounds,wp.x,wp.y),placement=R.place(error,wb,rightShape.bounds,pos,c.size,sheet,occupied,N.rng(seed,item.index,0x75df));
     if(placement){
      const revHabit={...habit,width:inkWidthOf(wrongData,c.size,habit)/(c.font==='InkQing'?QING_WIDTH:1),opacity:(wrongData.paths?.[0]?.[0]?.length>2?habit.inkAlpha:habit.opacity)};
      drawGlyph(g,wrongData,wp.x,wp.y,c,N.rng(seed,item.index,0x5f13),wh,null);drawRevision(g,error.mark,wp.x,wp.y,c,N.rng(seed,item.index,0x614d),revHabit,wb);
      written=drawGlyph(g,data,placement.x,placement.y,rc,N.rng(seed,item.index,0x2b57),{...rh,paper:rh.paper?{...rh.paper,x:placement.x}:null},null);occupied.push(wb);prior=error.placement==='after'?written.tail:null;markCount++;
      if(error.placement==='gap'){const x=placement.x-c.size*.18,y=placement.y+c.size*.11;smoothStroke(g,[[x-3,y+3],[x,y],[x+3,y+3]],revHabit.width*.8,revHabit.opacity,r);}
      details.push({index:item.index,correct:item.ch,wrong:error.wrong,placement:error.placement,kind:error.mark.kind});
     }
    }
   }
   if(!written){const fallback=N.position({...item,advance:base},line,row,index,seed,c,sheet);const sc=item.scale||1;let ic=sc!==1?{...c,size:c.size*sc}:c,ih=sc!==1?{...habit,width:habit.width*sc}:habit;if(item.math){ic={...ic,intensity:0,strokeChaos:0};ih={...ih,width:Math.max(ih.width*(c.font==='InkQing'?.5:.85),c.size*.05)};prior=null;}if(item.bold)ih={...ih,width:ih.width*1.22};written=drawGlyph(g,data,fallback.x,fallback.y+(item.dy||0),ic,N.rng(seed,item.index,0x2b57),{...ih,angle:item.math?0:fallback.angle,paper:fallback.paper},prior);if(!item.math)prior=written.tail;}
   if(written.bounds){occupied.push(written.bounds);positions.push({index:item.index,bounds:written.bounds});}
   if(/[，。、；：？！,.!?;:]/.test(item.ch))prior=null;if(++n%24===0)await tick();
  }drawEmphasis(g,positions,emphasis,c,N.rng(seed,index*113+row,0x4ce9),habit,row,sheet);
 }
 const surface=raw.getContext('2d');surface.save();surface.setTransform(1,0,0,1,0,0);surface.globalCompositeOperation='multiply';surface.filter=P.isPhoto(c.paper)?'blur('+Math.max(.6,Math.min(1.35,c.size*.033)).toFixed(2)+'px)':'none';if(P.isPhoto(c.paper)){surface.globalAlpha=.93;grainInk(ink.getContext('2d'),ink,r);}surface.drawImage(ink,0,0);surface.restore();const result=photograph(raw,c,r);result.revisionMarks=markCount;result.revisionDetails=details;return result;
}
function setBusy(value){busy=value;$('loading').hidden=!value;for(const id of ['download','downloadAll','generate','prev','next'])$(id).disabled=value;}
function navigation(){const total=pages.length;$('pageInfo').textContent=`第 ${pageIndex+1} / ${total} 页`;$('prev').disabled=pageIndex===0||busy;$('next').disabled=pageIndex===total-1||busy;}
async function generate(reseed=false){
 if(isExporting)return;const token=++revision;clearTimeout(timer);if(reseed)seed=(seed+Math.floor(Math.random()*100000)+1)>>>0;setBusy(true);counts();saveDraft();const current=readConfig();
 try{
  await document.fonts.load('80px "'+current.font+'"');if(token!==revision)return;const texMode=!!(window.InkTex&&InkTex.detect(current.text));current.revisions=texMode?new Map():R.plan(current.text,current,seed);const sheet=P.spec(current);
  const texMeasure=ch=>{const z=current.size;let w;if(ch==='\t')w=z*2;else if(/\s/.test(ch))w=z*.42;else if(/[，。、；：？！,.!?;:]/.test(ch))w=z*.48;else if(/[\x00-\x7F]/.test(ch))w=z*.53;else w=z*(current.style==='doctor'?.88:current.style==='note'?.95:1.02);return Math.max(z*.12,w+(current.letterSpacing||0));};
  const texMw=(ch,z)=>{if(/[A-Za-z0-9]/.test(ch))return z*.54;if(/[Α-Ωα-ω]/.test(ch))return z*.6;if(/[=≠≈≡≤≥≦≧<>⊂⊆∈∉→←⇒⇔∼≃≅∝]/.test(ch))return z*.55;if(/[+−\-±∓×÷·⋅∗]/.test(ch))return z*.5;if(/[()\[\]|]/.test(ch))return z*.34;if(/[，。、；：？！,.;:…]/.test(ch))return z*.4;if(/[∑∏∫√∞∂∇∠⊥∥∪∩]/.test(ch))return z*.6;return z*.55;};
  const result=texMode?InkTex.pages(current.text,{size:current.size,textWidth:sheet.textWidth,rows:sheet.rows,row:current.row,measure:texMeasure,mw:texMw}):E.layout(current.text,{contentWidth:sheet.textWidth,rows:sheet.rows},(ch,index)=>{const error=current.revisions.get(index);return R.metrics(error,advance(ch,current,index),error?advance(error.wrong,current,index):0,current.size,current.rewriteScale).advance;});
  cfg=current;pages=result.pages;pageIndex=Math.min(pageIndex,pages.length-1);const picture=await renderPage(pageIndex,current,token);if(!picture||token!==revision)return;
  const p=$('preview');p.width=picture.width;p.height=picture.height;p.getContext('2d').drawImage(picture,0,0);p.revisionDetails=picture.revisionDetails;
  $('dimensions').textContent=`${p.width} × ${p.height} px`;$('renderInfo').textContent=($('font').value==='mine'?'我的字迹':S.fonts[$('font').value]?.name||'个人字体')+' · '+$('style').selectedOptions[0].text+(' · '+(P.types[current.paper]?.name||''))+` · 笔误 ${picture.revisionMarks} 处`;
  const after=picture.revisionDetails.filter(x=>x.placement==='after').length;$('actualRevisions').textContent=`本页实际 ${picture.revisionMarks} 处 · 后接 ${after} 处 · 上方/插缝 ${picture.revisionMarks-after} 处`;
  status(storageWarning||(current.text.trim()?`已写好 · 共 ${pages.length} 页，预览和导出一致。${texMode?'（已按 LaTeX 公式排版）':''}`:'纸张已准备好，请输入内容。'));
  if(!window.InkTex&&/\\(?:documentclass|begin\{document\}|frac|dfrac|tfrac)\b|\\\[|\$\$/.test(current.text))status('未加载公式模块 assets/lib/tex.js，所以按普通文本排了。请按 Ctrl+F5 强制刷新；仍不行就看 assets 目录里有没有 tex.js。',true);
 }catch(err){status('生成失败：'+err.message,true);}finally{if(token===revision){setBusy(false);navigation();}}
}
function schedule(){counts();saveDraft();clearTimeout(timer);if(!isExporting)timer=setTimeout(()=>generate(),160);}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function jpg(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(new Error('图片导出失败')),'image/jpeg',.94));}
async function exportImages(all){if(busy||isExporting)return;clearTimeout(timer);await generate();if(busy||$('status').classList.contains('error'))return;isExporting=true;setBusy(true);document.querySelector('.workspace').inert=true;$('openLibrary').disabled=true;
 try{if(!all){downloadBlob(await jpg($('preview')),`手写笔记-${pageIndex+1}.jpg`);status('当前页图片已导出。');}else{
   const entries=[],snapshot={...cfg};for(let i=0;i<pages.length;i++){status(`正在打包 ${i+1} / ${pages.length} 页…`);const c=await renderPage(i,snapshot,revision);if(!c)throw new Error('内容发生变化，请重新导出');entries.push({name:`手写笔记-${String(i+1).padStart(3,'0')}.jpg`,data:new Uint8Array(await(await jpg(c)).arrayBuffer())});}
   downloadBlob(E.zip(entries),'手写笔记.zip');status(`已打包 ${pages.length} 页 JPG。`);
  }}catch(err){status('导出失败：'+err.message,true);}finally{isExporting=false;document.querySelector('.workspace').inert=false;$('openLibrary').disabled=false;setBusy(false);navigation();}
}
// Capture true trajectories where possible. Raster images are normalized and vectorized separately.
const pad=$('pad'),pg=pad.getContext('2d',{willReadFrequently:true});let strokes=[],activeStroke=null,padRaster=false;
function clearPad(){pg.clearRect(0,0,360,360);strokes=[];activeStroke=null;padRaster=false;}
function padPoint(e){const rect=pad.getBoundingClientRect();return[(e.clientX-rect.left)*360/rect.width,(e.clientY-rect.top)*360/rect.height];}
pad.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();pad.setPointerCapture(e.pointerId);const p=padPoint(e);activeStroke=[p];strokes.push(activeStroke);pg.strokeStyle='#172632';pg.fillStyle='#172632';pg.lineWidth=2.4;pg.lineCap='round';pg.lineJoin='round';pg.beginPath();pg.arc(...p,1.2,0,Math.PI*2);pg.fill();});
pad.addEventListener('pointermove',e=>{if(!activeStroke)return;const p=padPoint(e),last=activeStroke.at(-1);if(Math.hypot(p[0]-last[0],p[1]-last[1])<.8)return;activeStroke.push(p);pg.beginPath();pg.moveTo(...last);pg.lineTo(...p);pg.stroke();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,()=>{activeStroke=null;});
async function saveSample(){const chs=Array.from($('sampleChar').value.trim());if(chs.length!==1){$('sampleStatus').textContent='请输入一个字、字母或标点。';return;}const punctuation=/[，。、；：？！,.!?;:]/.test(chs[0]),n=normalize(pad,punctuation?22:80,punctuation);if(!n){$('sampleStatus').textContent='先写一个字，或上传单字照片。';return;}
 const ch=chs[0],variants=library.get(ch)||[];if(variants.length>=12){$('sampleStatus').textContent='这个字已存 12 个写法，可先移除不满意的写法。';return;}
 const paths=padRaster?null:strokes.map(s=>s.map(p=>[(p[0]-n.box.left)*n.scale+n.x,(p[1]-n.box.top)*n.scale+n.y]));
 const next=[...variants,{png:n.canvas.toDataURL('image/png'),paths}];library.set(ch,next);glyphCache.clear();
 try{await persist([{ch,variants:next}]);$('sampleStatus').textContent=`「${ch}」已保存第 ${next.length} 个写法，可重写并再保存。`;}catch{$('sampleStatus').textContent='样本已临时添加，未能保存到浏览器；请立即备份字库。';}
 clearPad();renderLibrary();schedule();
}
function renderLibrary(){counts();$('sampleTotal').textContent=library.size+' 字';const list=$('glyphList');list.replaceChildren();
 if(!library.size){const p=document.createElement('p');p.className='hint';p.textContent='这里还没有字迹。从「的」「一」「是」这些常用字开始就好。';list.append(p);}
 for(const[ch,variants]of library){const row=document.createElement('div');row.className='glyph-row';const title=document.createElement('strong');title.textContent=ch;row.append(title);
  variants.forEach((v,i)=>{const wrap=document.createElement('span');wrap.className='glyph-variant';const img=document.createElement('img');img.src=v.png;img.alt=`${ch}，写法${i+1}`;const del=document.createElement('button');del.className='glyph-delete';del.textContent='×';del.title=`移除「${ch}」的第${i+1}个写法`;del.setAttribute('aria-label',del.title);del.onclick=async()=>{const next=(library.get(ch)||[]).filter((_,j)=>j!==i);next.length?library.set(ch,next):library.delete(ch);try{await persist([{ch,variants:next}]);}catch{storageWarning='笔迹改动未能保存，请备份字库。';}glyphCache.clear();renderLibrary();schedule();};wrap.append(img,del);row.append(wrap);});list.append(row);
 }
}
function nextMissing(){const chars=[...new Set(Array.from($('text').value).filter(c=>! /\s/.test(c)))],ch=chars.find(c=>!library.has(c));if(ch){$('sampleChar').value=ch;clearPad();$('sampleStatus').textContent='请按平时的写法写这个字。';}else $('sampleStatus').textContent='本篇出现的字都已经采集过，可以再添几个不同写法。';}
$('sampleImage').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>15*1024*1024)throw new Error('请选择 15MB 以内的单字照片');const url=URL.createObjectURL(f);let im;try{im=await imageFrom(url);}finally{URL.revokeObjectURL(url);}const scale=Math.min(1,1000/Math.max(im.width,im.height)),c=canvas(Math.round(im.width*scale),Math.round(im.height*scale)),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height);
 for(let i=0;i<d.data.length;i+=4){const luminance=(d.data[i]+d.data[i+1]+d.data[i+2])/3,alpha=luminance>190?0:Math.min(255,(190-luminance)*2.2)*d.data[i+3]/255;d.data[i]=d.data[i+1]=d.data[i+2]=0;d.data[i+3]=alpha;}g.putImageData(d,0,0);const n=normalize(c);if(!n)throw new Error('没有检测到深色笔迹');clearPad();pg.drawImage(n.canvas,20,20,320,320);padRaster=true;$('sampleStatus').textContent='预览确认只含这个字后，点「保存这个写法」。';}catch(err){$('sampleStatus').textContent=err.message;}e.target.value='';};
$('exportLibrary').onclick=()=>downloadBlob(new Blob([JSON.stringify({format:'shouxie-glyphs',version:1,glyphs:Array.from(library,([ch,variants])=>({ch,variants}))})],{type:'application/json'}),'我的笔迹.json');
$('importLibrary').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>25*1024*1024)throw new Error('字库文件不能超过 25MB');const data=JSON.parse(await f.text());if(data.format!=='shouxie-glyphs'||data.version!==1||!Array.isArray(data.glyphs)||data.glyphs.length>10000)throw new Error('不是支持的字库备份');const records=[];const pending=new Map();const inkCache=new Map();
 const alphaOf=async png=>{const key=png.length+'|'+png.slice(-40);if(!inkCache.has(key)){const im=await imageFrom(png),c=canvas(96,96),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);inkCache.set(key,g.getImageData(0,0,96,96).data);}return inkCache.get(key);};
 const sameInk=async(a,b)=>{if(a===b)return true;const x=await alphaOf(a),y=await alphaOf(b);for(let i=3;i<x.length;i+=4)if(x[i]!==y[i])return false;return true;};
 for(const row of data.glyphs){if(typeof row.ch!=='string'||Array.from(row.ch).length!==1||!Array.isArray(row.variants))throw new Error('字库字符格式错误');const next=[...(pending.get(row.ch)||library.get(row.ch)||[])];for(const v of row.variants){if(typeof v.png!=='string'||v.png.length>100000||!/^data:image\/png;base64,/.test(v.png))throw new Error('字库图片格式错误');const im=await imageFrom(v.png);if(im.width!==96||im.height!==96)throw new Error('字库图片尺寸不符');let paths=null;if(v.paths){if(!Array.isArray(v.paths)||v.paths.length>500)throw new Error('笔迹路径过大');paths=v.paths.map(p=>{if(!Array.isArray(p)||p.length>10000)throw new Error('路径格式错误');return p.map(q=>{if(!Array.isArray(q)||(q.length!==2&&q.length!==3)||!Number.isFinite(q[0])||q[0]<0||q[0]>96||!Number.isFinite(q[1])||q[1]<0||q[1]>96)throw new Error('坐标格式错误');if(q.length===3&&(!Number.isFinite(q[2])||q[2]<=0||q[2]>32))throw new Error('笔宽格式错误');return q;});});}const widthPaths=paths&&paths.some(p=>p[0]?.length===3);if(widthPaths){let wi=-1;for(let i=0;i<next.length;i++){if(next[i].paths?.some(p=>p[0]?.length===3))continue;if(await sameInk(next[i].png,v.png)){wi=i;break;}}if(wi>=0){next[wi]={png:v.png,paths};for(let i=next.length-1;i>=0;i--)if(i!==wi&&next[i].png===v.png)next.splice(i,1);continue;}}
 const dup=next.findIndex(x=>x.png===v.png);if(dup>=0){if(widthPaths)next[dup]={png:v.png,paths};continue;}if(next.length>=12)continue;next.push({png:v.png,paths});}pending.set(row.ch,next);}
 for(const[ch,variants]of pending)if(variants.length)records.push({ch,variants});await persist(records);for(const row of records)library.set(row.ch,row.variants);glyphCache.clear();renderLibrary();schedule();$('sampleStatus').textContent=`已合并 ${records.length} 个字，重复样本自动跳过。`;
 }catch(err){$('sampleStatus').textContent='导入失败：'+err.message;}e.target.value='';};
$('fontFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>40*1024*1024)throw new Error('字体不能超过 40MB');const face=await new FontFace('PersonalFont',await f.arrayBuffer()).load();if(customFont)document.fonts.delete(customFont);document.fonts.add(face);customFont=face;if(!$('font').querySelector('[value="custom"]'))$('font').add(new Option('','custom'));$('font').querySelector('[value="custom"]').textContent=f.name+'（本次使用）';$('font').value='custom';glyphCache.clear();generate();}catch(err){status('字体导入失败：'+err.message,true);}e.target.value='';};
$('textFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>200000)throw new Error('文本文件过大，请分段导入');let value=await f.text();if(value.includes('\uFFFD'))value=new TextDecoder('gb18030').decode(await f.arrayBuffer());if(Array.from(value).length>10000)throw new Error('超过 10,000 字，请分段导入；当前内容未替换');$('text').value=value;schedule();}catch(err){status(err.message,true);}e.target.value='';};
const placements=['rewriteAfter','rewriteAbove','rewriteGap'];
function controlChanged(id){if(id==='paper')pageIndex=0;if(placements.includes(id)){const values=R.balance(placements.map(key=>+$(key).value),placements.indexOf(id),+$(id).value);placements.forEach((key,i)=>$(key).value=values[i]);}schedule();}
for(const id of controls)$(id).addEventListener('input',()=>controlChanged(id));
for(const id of ['size','letterSpacing','tilt','inkFlow','intensity','messyRatio','strokeChaos','mistakeRate','smearRate','rewriteSize','minGap','margin','photoAmount','lineHeight'])$(id+'Value').addEventListener('input',()=>{if($(id+'Value').value==='')return;$(id).value=$(id+'Value').value;controlChanged(id);});
for(const tab of ['Ink','Revision','Paper'])$('tab'+tab).onclick=()=>{for(const name of ['Ink','Revision','Paper']){$('panel'+name).hidden=name!==tab;$('tab'+name).setAttribute('aria-selected',String(name===tab));}};
function applyPreset(id){lastPreset=id;for(const[key,value]of Object.entries(S.values(presets[id])))$(key).value=value;pageIndex=0;schedule();}
for(const id of Object.keys(presets))$(id).onclick=()=>applyPreset(id);
$('restorePreset').onclick=()=>applyPreset(lastPreset);

$('text').addEventListener('input',()=>{pageIndex=0;schedule();});$('generate').onclick=()=>generate(true);$('prev').onclick=()=>{if(pageIndex>0){pageIndex--;generate();}};$('next').onclick=()=>{if(pageIndex<pages.length-1){pageIndex++;generate();}};
$('download').onclick=()=>exportImages(false);$('downloadAll').onclick=()=>exportImages(true);
$('openLibrary').onclick=()=>{renderLibrary();$('libraryDialog').showModal();};$('closeLibrary').onclick=()=>$('libraryDialog').close();$('clearPad').onclick=clearPad;$('saveSample').onclick=saveSample;$('nextMissing').onclick=nextMissing;
async function renderPresetSamples(){for(const item of Object.values(presets)){
 const family=S.fonts[item.font].family;await document.fonts.load('80px "'+family+'"');const out=$(item.sample),g=out.getContext('2d');g.clearRect(0,0,out.width,out.height);g.fillStyle='#f9f8f2';g.fillRect(0,0,out.width,out.height);g.strokeStyle='#b9b6ab';g.lineWidth=.6;g.beginPath();g.moveTo(15,94);g.lineTo(out.width-15,94);g.stroke();
 const c={font:family,style:item.style,size:80,intensity:+item.intensity/100,strokeChaos:+item.strokeChaos/100,mine:false},pen=N.penProfile(+item.inkFlow/100),habit={slant:Math.tan(+item.tilt*Math.PI/180),width:80/32*.78*pen.width*(item.style==='note'?1.12:1)*(family==='InkQing'?QING_WIDTH:1),opacity:pen.opacity};
 const layer=canvas(out.width,out.height),lg=layer.getContext('2d');lg.fillStyle=lg.strokeStyle='#202b38';let prior=null,index=0;
 for(const ch of Array.from('慢慢写字')){const data=await glyph(ch,index,c),result=drawGlyph(lg,data,64+index*96,91,c,N.rng(4701,index),habit,prior);prior=result.tail;index++;}await tick();
 g.save();g.globalAlpha=.94;g.filter='blur(1.15px)';g.drawImage(layer,0,0);g.restore();
}}
restoreDraft();openDB().then(()=>generate());renderPresetSamples().catch(()=>{$('presetHint').textContent='样张暂未载入，请检查字体文件；仍可点击选择。';});
})();
