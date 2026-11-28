const assert=require('node:assert/strict');
const {test}=require('node:test');
const E=require('../engine.js');
const P=require('../paper.js');
const base={paper:'photo-lined',margin:16,photoSpacing:1,row:60.8};
test('photo paper paginates at its 30 real ruled lines and preserves every character',()=>{
 const sheet=P.spec(base),text=Array.from({length:61},(_,i)=>'第'+i+'行').join('\n');
 const {pages}=E.layout(text,{contentWidth:sheet.textWidth,rows:sheet.rows},()=>40);
 assert.deepEqual(pages.map(p=>p.length),[30,30,1]);
 assert.equal(pages.flat().map(line=>line.map(x=>x.ch).join('')).join('\n'),text);
 assert.ok(pages.flat(2).every(x=>x.x+x.advance<=sheet.textWidth));
});
test('alternate lines use the same photograph coordinates and hold 15 lines per page',()=>{
 const normal=P.spec(base),alternate=P.spec({...base,photoSpacing:2});
 assert.equal(alternate.rows,15);
 for(let i=0;i<15;i++)assert.equal(alternate.baseline(i,550),normal.baseline(i*2,550));
});
test('ink baselines stay on the paper even with maximum side inset',()=>{
 for(const margin of [0,16,90]){
  const sheet=P.spec({...base,margin});
  assert.equal(sheet.left+sheet.textWidth/2,561);
  for(let row=0;row<sheet.rows;row++)for(const x of [sheet.left,sheet.left+sheet.textWidth]){
   const y=sheet.baseline(row,x),crop=sheet.crop;
   assert.ok(y-55>crop.y&&y<crop.y+crop.height);
   assert.ok(x-32>crop.x&&x+32<crop.x+crop.width);
  }
 }
});
test('generated papers retain their editable line spacing and margins',()=>{
 const a=P.spec({...base,paper:'lined',row:50}),b=P.spec({...base,paper:'lined',row:100,margin:40});
 assert.equal(a.rows,19);assert.equal(b.rows,9);assert.equal(b.baseline(1,100)-b.baseline(0,100),100);
 assert.ok(b.textWidth<a.textWidth);
});
test('three supplied photographs expose separate ruled and free-spacing layouts',()=>{
 assert.deepEqual(Object.keys(P.types),['photo-lined','photo-notebook','photo-dark-blank','photo-dark-lined','photo-memo','scan']);
 for(const paper of ['photo-notebook','photo-dark-blank','photo-dark-lined','photo-memo'])assert.ok(P.isPhoto(paper));
 assert.equal(P.isRuled('photo-dark-blank'),false);assert.equal(P.isRuled('photo-dark-lined'),true);assert.equal(P.isRuled('photo-notebook'),true);assert.equal(P.isRuled('photo-memo'),true);
 const free=P.spec({...base,paper:'photo-dark-blank',row:50}),spaced=P.spec({...base,paper:'photo-dark-blank',row:100});
 assert.ok(free.rows>spaced.rows);assert.ok(Math.abs(spaced.baseline(1)-spaced.baseline(0)-140)<1e-8);
});
test('dark lined photograph uses its 31 measured lines including their slope',()=>{
 const full=P.spec({...base,paper:'photo-dark-lined'}),alternate=P.spec({...base,paper:'photo-dark-lined',photoSpacing:2});
 assert.equal(full.width,1054);assert.equal(full.height,1492);assert.equal(full.rows,31);assert.equal(alternate.rows,16);
 assert.equal(full.baseline(0,100),124);assert.equal(full.baseline(0,950),119);
 for(let row=0;row<16;row++)assert.equal(alternate.baseline(row,500),full.baseline(row*2,500));
});
test('notebook writing follows right-page curvature and stays clear of the binding',()=>{
 const full=P.spec({...base,paper:'photo-notebook'}),alternate=P.spec({...base,paper:'photo-notebook',photoSpacing:2});
 assert.equal(full.width,1086);assert.equal(full.height,1448);assert.equal(full.rows,31);assert.equal(alternate.rows,16);
 assert.equal(full.left,391);assert.equal(full.textWidth,598);assert.equal(full.left+full.textWidth,989);
 assert.equal(full.baseline(0,430),325);assert.equal(full.baseline(0,700),308);assert.equal(full.baseline(0,950),306);
 assert.ok(Math.abs(full.angle(0,430))>.04);assert.ok(Math.abs(full.angle(0,950))<.04);
 for(let row=0;row<16;row++)assert.equal(alternate.baseline(row,700),full.baseline(row*2,700));
 const N=require('../handwriting.js'),item={index:0,x:0,advance:35},pos=N.position(item,[item],0,0,9,{size:38.4,messy:0},full);
 assert.equal(pos.angle,0);assert.equal(pos.paper.x,pos.x);assert.equal(pos.paper.project,full.surface);
});
test('cloth-bound memo follows its 19 measured lines and the photographed tilt',()=>{
 const full=P.spec({...base,paper:'photo-memo'}),alternate=P.spec({...base,paper:'photo-memo',photoSpacing:2});
 assert.equal(full.width,1280);assert.equal(full.height,1946);assert.equal(full.rows,19);assert.equal(alternate.rows,10);
 assert.equal(full.left,266);assert.equal(full.textWidth,858);assert.equal(full.left+full.textWidth,1124);
 assert.equal(full.baseline(0,260),382);assert.equal(full.baseline(0,1100),415);assert.equal(full.baseline(18,1100),1653);
 assert.ok(full.angle(0,260)<-.05);assert.ok(full.angle(0,1100)>.05);
 for(let row=0;row<10;row++)assert.equal(alternate.baseline(row,550),full.baseline(row*2,550));
 const N=require('../handwriting.js'),item={index:0,x:0,advance:35},pos=N.position(item,[item],0,0,9,{size:39.2,messy:0},full);
 assert.equal(pos.angle,full.angle(0,pos.x));assert.equal(pos.paper,null);
});
test('new papers paginate long source text and keep ink baselines within their writable region',()=>{
 const text='今天写下这一段，原文与次序都应保留。'.repeat(400);
 for(const paper of ['photo-notebook','photo-dark-blank','photo-dark-lined','photo-memo'])for(const margin of [0,90]){
  const sheet=P.spec({...base,paper,margin}),layout=E.layout(text,{contentWidth:sheet.textWidth,rows:sheet.rows},()=>35);
  assert.equal(layout.pages.flat(2).map(x=>x.ch).join(''),text);assert.ok(layout.pages.length>3);
  for(let row=0;row<sheet.rows;row++)for(const x of [sheet.left,sheet.left+sheet.textWidth]){
   const y=sheet.baseline(row,x);assert.ok(y-32>sheet.crop.y&&y<sheet.crop.y+sheet.crop.height);assert.ok(x>sheet.crop.x&&x<sheet.crop.x+sheet.crop.width);
  }
 }
});
test('notebook surface follows the steep photographed curl near the spine',()=>{
 const sheet=P.spec({...base,paper:'photo-notebook',margin:0}),near=sheet.surface(0,390,20,0),flat=sheet.surface(0,800,20,0);
 assert.equal(sheet.baseline(0,375),366);assert.equal(sheet.baseline(0,390),348);assert.equal(sheet.baseline(0,410),339);
 assert.deepEqual(sheet.surface(0,390,0,0),[0,0]);assert.ok(near[0]<flat[0]);assert.ok(Math.abs(near[1])>Math.abs(flat[1])+4);
 const a=sheet.surface(0,390,-22,0),b=sheet.surface(0,390,22,0),area=Math.abs(a[0]*b[1]-a[1]*b[0]);assert.ok(area>20,'stroke curvature must differ from a rigid rotation');
 for(const row of [0,8,16,30])for(const x of [375,390,430,700,995])for(const dy of [-45,0,10])assert.ok(sheet.surface(row,x,20,dy).every(Number.isFinite));
 for(const paper of ['photo-lined','photo-dark-lined','photo-dark-blank','photo-memo','scan'])assert.equal(P.spec({...base,paper}).surface,undefined);
});
test('ruled photographs support continuous tighter and wider line spacing',()=>{
 for(const paper of ['photo-lined','photo-notebook','photo-dark-lined','photo-memo']){
  const normal=P.spec({...base,paper,lineHeight:1}),tight=P.spec({...base,paper,lineHeight:.8}),wide=P.spec({...base,paper,lineHeight:1.4});
  assert.ok(tight.rows>normal.rows&&normal.rows>wide.rows);
  const gap=sheet=>sheet.baseline(1,600)-sheet.baseline(0,600);assert.ok(gap(tight)<gap(normal)&&gap(normal)<gap(wide));
  const skipped=P.spec({...base,paper,lineHeight:1.4,photoSpacing:2});assert.ok(skipped.rows<wide.rows);
  for(const sheet of [tight,wide])for(let row=0;row<sheet.rows;row++){assert.ok(Number.isFinite(sheet.baseline(row,400)));if(sheet.surface)assert.ok(sheet.surface(row,400,20,-20).every(Number.isFinite));}
 }
});
