const assert=require('node:assert/strict');
const {test}=require('node:test');
const fs=require('node:fs');
const E=require('../engine.js');
const config={width:100,height:100,margin:10,row:20};
test('long text is paginated without losing or reordering characters',()=>{
 const text='第一段：今天写字，明天读书。ABC 123（）'.repeat(200);
 const result=E.layout(text,config,()=>10);
 assert.ok(result.pages.length>1);
 assert.equal(result.pages.flat(2).map(x=>x.ch).join(''),text);
 assert.ok(result.pages.every(p=>p.length<=4));
 assert.ok(result.pages.flat(2).every(x=>x.x>=0&&x.x+x.advance<=80));
});
test('blank lines, indentation, and explicit page boundaries preserve content',()=>{
 const result=E.layout('  甲\n\n乙\n',config,()=>10);
 assert.equal(result.pages[0].length,4);
 assert.deepEqual(result.pages[0].map(line=>line.map(x=>x.ch).join('')),['  甲','','乙','']);
 assert.equal(E.layout('',config,()=>10).pages.length,1);
});
test('closing punctuation moves with preceding character',()=>{
 const result=E.layout('甲乙丙丁戊己庚辛，后文',config,()=>10);
 assert.equal(result.pages[0][1][0].ch,'辛');
 assert.equal(result.pages[0][1][1].ch,'，');
 assert.equal(result.pages.flat(2).map(x=>x.ch).join(''),'甲乙丙丁戊己庚辛，后文');
});
test('surrogate pair characters are not split',()=>{
 const result=E.layout('甲𠮷乙😀',config,()=>10);
 assert.equal(result.characters,4);assert.equal(result.pages.flat(2).length,4);
});
test('randomness is reproducible and advances per repeated glyph',()=>{
 const a=E.rng(42),b=E.rng(42),c=E.rng(43),ar=Array.from({length:20},a);
 assert.deepEqual(ar,Array.from({length:20},b));assert.notDeepEqual(ar,Array.from({length:20},c));assert.ok(new Set(ar).size>1);
});
test('centerline thinning reduces a thick cross but keeps graph paths',()=>{
 const n=25,input=new Uint8Array(n*n);for(let y=2;y<23;y++)for(let x=2;x<23;x++)if(Math.abs(x-12)<3||Math.abs(y-12)<3)input[y*n+x]=1;
 const skeleton=E.thin(input,n,n),paths=E.trace(skeleton,n,n);
 assert.ok(skeleton.reduce((s,v)=>s+v,0)<input.reduce((s,v)=>s+v,0)/2);
 assert.ok(paths.length>=4);assert.ok(paths.flat().every(([x,y])=>x>=0&&y>=0&&x<n&&y<n));
});
test('closed-loop skeleton traces terminate and retain a loop',()=>{
 const n=20,a=new Uint8Array(n*n);for(let i=5;i<=14;i++)a[5*n+i]=a[14*n+i]=a[i*n+5]=a[i*n+14]=1;
 const paths=E.trace(a,n,n);assert.ok(paths.length>0);assert.ok(paths.flat().length>=30);
});
test('isolated ink dots remain available to the renderer',()=>{
 const a=new Uint8Array(25);a[12]=1;assert.deepEqual(E.trace(a,5,5),[[[2,2]]]);
});
test('simplification keeps endpoints without changing the input',()=>{
 const p=[[0,0],[1,.01],[2,0],[3,.01],[4,0]],copy=JSON.stringify(p),result=E.simplify(p,.1);
 assert.deepEqual(result,[[0,0],[4,0]]);assert.equal(JSON.stringify(p),copy);
});
test('CRC32 matches standard test vector',()=>assert.equal(E.crc32(new TextEncoder().encode('123456789')),0xcbf43926));
test('ZIP produces a UTF-8 multi-file archive for external validation',async()=>{
 const blob=E.zip([{name:'笔记-001.jpg',data:new Uint8Array([1,2,3])},{name:'笔记-002.jpg',data:new Uint8Array([4,5])}]);
 fs.mkdirSync(require('node:path').join(__dirname,'../.research'),{recursive:true});
 fs.writeFileSync(require('node:path').join(__dirname,'../.research/test-export.zip'),Buffer.from(await blob.arrayBuffer()));
 assert.equal(blob.type,'application/zip');
});
