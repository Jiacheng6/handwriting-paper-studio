const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),path=require('node:path');
const S=require('../presets.js');
test('five tuned presets across five local font families have local font files and independently tuned presets',()=>{
 assert.equal(Object.keys(S.items).length,5);assert.equal(Object.keys(S.fonts).length,5);
 for(const p of Object.values(S.items)){
  assert.ok(fs.statSync(path.join(__dirname,'../assets/fonts',S.fonts[p.font].file)).size>100000);
  assert.ok(+p.messyRatio<=100&&+p.strokeChaos<=100);assert.ok(+p.rewriteAfter>=85&&+p.smearRate>=90);assert.equal(+p.rewriteAfter + +p.rewriteAbove + +p.rewriteGap,100);assert.ok(+p.inkFlow>=70);
  assert.ok(!('name'in S.values(p))&&!('sample'in S.values(p)));
 }
});
test('reference note preset has compact spacing and its own live stroke style',()=>{
 const p=S.items.presetEveryday,clear=S.items.presetClear;
 assert.equal(p.style,'note');assert.ok(+p.letterSpacing<0);assert.equal(+p.lineHeight,1);assert.ok(+p.inkFlow>=95);
 assert.notEqual(p.style,clear.style);
 const N=require('../handwriting.js'),c={style:'note',size:40,strokeChaos:.36,intensity:.34},note=N.glyph(c,N.rng(33),{slant:0}),hand=N.glyph({...c,style:'hand'},N.rng(33),{slant:0});
 assert.ok(note.sy>hand.sy);assert.ok(note.sx<hand.sx);
 assert.notDeepEqual(N.glyph({...c,strokeChaos:0},N.rng(33),{slant:0}).map([15,65]),N.glyph({...c,strokeChaos:1},N.rng(33),{slant:0}).map([15,65]));
});
test('paper choices include the original, four added photographs and printable scan',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),choices=html.match(/<select id="paper">(.*?)<\/select>/s)[1];
 assert.deepEqual([...choices.matchAll(/value="([^"]+)"/g)].map(m=>m[1]),['photo-lined','photo-notebook','photo-dark-blank','photo-dark-lined','photo-memo','scan']);
 assert.ok(!html.includes('今天怎么写')&&!html.includes('先选一个状态'));
 for(const[id,p]of Object.entries(S.items)){assert.ok(html.includes(`id="${id}"`));assert.ok(html.includes(`id="${p.sample}"`));}
});
