const assert=require('node:assert/strict'),{test}=require('node:test');
const R=require('../revisions.js'),E=require('../engine.js');
const c={mistakes:.3,smear:.95,minGap:3,rewriteAfter:85,rewriteAbove:10,rewriteGap:5};
test('simulated errors delete a different glyph and preserve source indices',()=>{
 const text='在今天的日常里，已看清123ABC。\n'.repeat(200),chars=Array.from(text),plan=R.plan(text,c,77);let prev=-100;
 assert.ok(plan.size>400);
 for(const [i,p]of plan){assert.equal(p.correct,chars[i]);assert.notEqual(p.correct,p.wrong);assert.ok(i-prev>=c.minGap);assert.ok(/[\p{L}\p{N}]/u.test(p.correct));prev=i;}
 assert.deepEqual(R.plan(text,c,77),plan);assert.equal(R.plan(text,{...c,mistakes:0},77).size,0);
});
test('default revision weights mostly produce smears and inline rewrites',()=>{
 const p=[...R.plan('日常写字'.repeat(20000),{...c,minGap:1},123).values()];
 const after=p.filter(x=>x.placement==='after').length/p.length,smear=p.filter(x=>x.mark.kind==='scribble').length/p.length;
 assert.ok(after>.83&&after<.87,after);assert.ok(smear>.93&&smear<.97,smear);
 for(const placement of ['after','above','gap']){const weights={rewriteAfter:0,rewriteAbove:0,rewriteGap:0};weights[{after:'rewriteAfter',above:'rewriteAbove',gap:'rewriteGap'}[placement]]=100;assert.ok([...R.plan('写字'.repeat(100),{...c,...weights},23).values()].every(x=>x.placement===placement));}
});
test('short notes keep the majority of corrections inline',()=>{
 for(let seed=0;seed<100;seed++){const p=[...R.plan('今天在日常里慢慢写字，'.repeat(8),{...c,mistakes:.08,minGap:10},seed).values()];if(p.length>=3)assert.ok(p.filter(x=>x.placement==='after').length>p.length/2);}
});
test('rewrite position controls always add to exactly 100',()=>{
 for(let i=0;i<3;i++)for(let value=0;value<=100;value++){const result=R.balance([85,10,5],i,value);assert.equal(result[i],value);assert.equal(result.reduce((a,b)=>a+b),100);assert.ok(result.every(v=>v>=0&&v<=100));}
 assert.deepEqual(R.balance([0,0,0],0,0),[0,50,50]);
});
test('expanded correction spacing preserves source across pages',()=>{
 const text='原文必须完整保留，𠮷也一样123。'.repeat(300),plan=R.plan(text,c,89),laid=E.layout(text,{contentWidth:450,rows:12},(ch,i)=>R.metrics(plan.get(i),30,30,30).advance);
 assert.equal(laid.pages.flat(2).map(x=>x.ch).join(''),text);assert.ok(laid.pages.length>10);
 for(const line of laid.pages.flat())for(const item of line)assert.ok(item.x+item.advance<=450);
});
test('above rewrites clear deleted glyphs, existing writing and paper edges',()=>{
 const wrong={left:110,right:130,top:150,bottom:180},relative={left:-7,right:7,top:-16,bottom:0},sheet={width:400,height:500},anchor={x:120,y:180};
 const placement=R.place({placement:'above'},wrong,relative,anchor,30,sheet);
 assert.ok(placement.bounds.bottom<wrong.top);assert.equal(R.place({placement:'above'},wrong,relative,anchor,30,sheet,[placement.bounds]),null);
 assert.equal(R.place({placement:'above'},{...wrong,top:12},relative,anchor,30,sheet),null);
 const m=R.metrics({placement:'after'},30,30,30);assert.ok(m.advance>60);assert.ok(m.offset>30);
 assert.equal(R.place({placement:'after'},wrong,relative,anchor,30,sheet),null);
 assert.ok(R.place({placement:'after'},wrong,relative,{x:150,y:180},30,sheet));
});
test('doctor is most expressive, and everyday/clear use live stroke geometry',()=>{
 const s=require('../presets.js').items;assert.equal(+s.presetDoctor.intensity,100);assert.equal(+s.presetDoctor.strokeChaos,100);assert.ok(+s.presetDoctor.messyRatio>=95);
 assert.equal(s.presetEveryday.style,'note');assert.equal(s.presetClear.style,'hand');assert.equal(s.presetGrass.style,'grass');
});
