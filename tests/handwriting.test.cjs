const assert=require('node:assert/strict');
const {test}=require('node:test');
const N=require('../handwriting.js'),E=require('../engine.js'),P=require('../paper.js');
const c={paper:'photo-lined',margin:16,photoSpacing:1,size:44.8,row:60.8,style:'doctor',intensity:.95,strokeChaos:.9,messy:.85,mistakes:.09};
test('revision probability has exact off/on endpoints and never targets punctuation or whitespace',()=>{
 for(let i=0;i<200;i++){
  assert.equal(N.correction(123,i,0,'字'),null);
  assert.ok(N.correction(123,i,1,'字'));
  for(const ch of [' ','\n','，','。','!'])assert.equal(N.correction(123,i,1,ch),null);
 }
 let count=0;for(let i=0;i<10000;i++)if(N.correction(123,i,.09,'字'))count++;
 assert.ok(count>780&&count<1020,count);
});
test('same seed reproduces positions, stroke geometry and revision styles independently',()=>{
 const sheet=P.spec(c),line=E.layout('今天把零散的想法写下来。',{contentWidth:sheet.textWidth,rows:sheet.rows},()=>40).pages[0][0];
 const plan=()=>line.map(item=>({position:N.position(item,line,0,0,42,c,sheet),mark:N.correction(42,item.index,c.mistakes,item.ch),point:N.glyph(c,N.rng(42,item.index,4),{slant:.2}).map([20,50],2)}));
 assert.deepEqual(plan(),plan());
 for(const item of line)assert.deepEqual(N.position(item,line,0,0,42,c,sheet),N.position(item,line,0,0,42,{...c,mistakes:1,strokeChaos:0},sheet));
});
test('zero position chaos has no drift while high chaos creates independent x/y variation',()=>{
 const sheet=P.spec(c),line=Array.from({length:12},(_,i)=>({ch:'字',x:i*40,advance:40,index:i}));
 let moved=0;for(const item of line){
  const neat=N.position(item,line,0,0,14,{...c,messy:0},sheet),messy=N.position(item,line,0,0,14,c,sheet);
  assert.equal(neat.x,sheet.left+item.x+20);assert.equal(neat.y,sheet.baseline(0,neat.x));assert.ok(neat.angle===0);
  if(Math.abs(messy.y-neat.y)>.5)moved++;
 }
 assert.ok(moved>=4);assert.ok(new Set(line.map(item=>N.position(item,line,0,0,14,c,sheet).angle)).size>5);
});
test('stroke chaos changes local geometry beyond a rigid rotation and keeps finite coordinates',()=>{
 const points=[[10,10],[20,80],[50,50],[80,20],[90,90]],make=chaos=>N.glyph({...c,strokeChaos:chaos},N.rng(12),{slant:.2});
 const neat=make(0),messy=make(1),distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 assert.notEqual(distance(neat.map(points[0]),neat.map(points[1])),distance(messy.map(points[0]),messy.map(points[1])));
 for(let seed=0;seed<100;seed++)for(const p of points)assert.ok(N.glyph(c,N.rng(seed),{slant:.2}).map(p).every(Number.isFinite));
});
test('extreme position settings stay inside paper bounds and random spacing keeps source order',()=>{
 const sheet=P.spec({...c,margin:0}),text='第一段：今天写字，明天读书。（ABC 123）'.repeat(200),source=Array.from(text);
 const measure=(ch,i)=>40*N.spacing(42,i,1),result=E.layout(text,{contentWidth:sheet.textWidth,rows:sheet.rows},measure);
 assert.equal(result.pages.flat(2).map(x=>x.ch).join(''),text);
 for(let page=0;page<result.pages.length;page++)for(let row=0;row<result.pages[page].length;row++){
  const line=result.pages[page][row];for(const item of line){
   assert.equal(item.ch,source[item.index]);assert.ok(item.x+item.advance<=sheet.textWidth);
   const p=N.position(item,line,row,page,42,{...c,messy:1},sheet);
   assert.ok(p.x>=sheet.left&&p.x<=sheet.left+sheet.textWidth);assert.ok(p.y>sheet.crop.y&&p.y<sheet.crop.y+sheet.crop.height);
  }
 }
});
test('all revision styles produce finite visible mark geometry',()=>{
 for(const kind of ['strike','cross','scribble']){
  const paths=N.markPaths({kind,passes:3},100,120,45,N.rng(12));
  assert.ok(paths.length>0&&paths.flat().length>=4);assert.ok(paths.flat(2).every(Number.isFinite));
 }
});
test('corrections are deletion marks rather than ambiguous emphasis circles',()=>{
 const styles=new Set();for(let i=0;i<500;i++)styles.add(N.correction(42,i,1,'字').kind);
 assert.deepEqual([...styles].sort(),['cross','scribble','strike']);
 const bounds={left:220,right:242,top:155,bottom:179};
 for(const kind of styles){const paths=N.markPaths({kind,passes:2},100,120,45,N.rng(42),bounds),xs=paths.flat().map(p=>p[0]),ys=paths.flat().map(p=>p[1]);
  assert.ok(Math.min(...xs)<bounds.left&&Math.max(...xs)>bounds.right);
  assert.ok(ys.some(y=>y>bounds.top&&y<bounds.bottom));
 }
});
test('rewritten characters stay above the deleted glyph and clear existing writing',()=>{
 const sheet=P.spec(c),bounds={left:220,right:246,top:180,bottom:201},plan=N.rewritePlan(bounds,232,205,45,sheet);
 assert.ok(plan);assert.ok(plan.bounds.bottom<bounds.top);assert.ok(plan.bounds.top>sheet.crop.y);
 assert.equal(N.rewritePlan(bounds,232,205,45,sheet,[plan.bounds]),null);
 const edge={left:220,right:246,top:48,bottom:70};assert.equal(N.rewritePlan(edge,232,74,45,sheet),null);
});
test('emphasis only targets exact user phrases, including repeated and astral characters',()=>{
 assert.deepEqual([...N.emphasisIndices('甲早点休息乙早点休息。','早点休息')],[1,2,3,4,6,7,8,9]);
 assert.equal(N.emphasisIndices('早点休息','').size,0);assert.equal(N.emphasisIndices('早点休息','读书').size,0);
 assert.deepEqual([...N.emphasisIndices('甲𠮷乙𠮷','𠮷')],[1,3]);
});
test('greater ink flow increases coverage and opacity while keeping fine pen widths',()=>{
 const light=N.penProfile(0),normal=N.penProfile(.75),dark=N.penProfile(1);
 assert.ok(light.width<normal.width&&normal.width<dark.width);assert.ok(light.opacity<normal.opacity&&normal.opacity<dark.opacity);
 assert.ok(dark.width<1.5&&dark.opacity<=1);assert.deepEqual(N.penProfile(-1),light);assert.deepEqual(N.penProfile(2),dark);
});
test('characters share a writing direction rather than rotating independently',()=>{
 const sheet=P.spec(c),item={ch:'字',x:120,advance:40,index:0},line=[item],habit={slant:.18};
 for(let i=0;i<500;i++){
  item.index=i;const p=N.position(item,line,1,0,42,{...c,messy:1},sheet),g=N.glyph({...c,strokeChaos:1},N.rng(42,i),{...habit,angle:p.angle});
  assert.ok(Math.abs(g.angle)<.035);assert.ok(g.slant>.16&&g.slant<.20);
 }
});
test('long strokes are sampled before paper projection so their interior bends too',()=>{
 const sheet=P.spec({...c,paper:'photo-notebook'}),map=p=>sheet.surface(0,390,p[0]-48,p[1]-48),source=[[24,48],[72,48]],points=N.projectPath(source,map,96);
 assert.ok(points.length>=13);assert.deepEqual(points[0],map(source[0]));assert.deepEqual(points.at(-1),map(source[1]));
 const a=points[0],b=points.at(-1),distance=p=>Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/Math.hypot(b[0]-a[0],b[1]-a[1]);
 assert.ok(points.some(p=>distance(p)>1));assert.deepEqual(source,[[24,48],[72,48]]);assert.deepEqual(N.projectPath([],map,96),[]);
});
