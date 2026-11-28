/* LaTeX (small subset) to handwritten-line layout: fractions, scripts, symbols. No dependencies. */
(function(root){
'use strict';
const GREEK={alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',varepsilon:'ε',zeta:'ζ',eta:'η',theta:'θ',vartheta:'ϑ',iota:'ι',kappa:'κ',lambda:'λ',mu:'μ',nu:'ν',xi:'ξ',omicron:'ο',pi:'π',rho:'ρ',sigma:'σ',varsigma:'ς',tau:'τ',upsilon:'υ',phi:'φ',varphi:'φ',chi:'χ',psi:'ψ',omega:'ω',Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Xi:'Ξ',Pi:'Π',Sigma:'Σ',Upsilon:'Υ',Phi:'Φ',Psi:'Ψ',Omega:'Ω'};
const MAP={le:'≤',leq:'≤',leqslant:'≦',ge:'≥',geq:'≥',geqslant:'≧',ne:'≠',neq:'≠',approx:'≈',equiv:'≡',sim:'∼',simeq:'≃',cong:'≅',propto:'∝',cdot:'·',times:'×',div:'÷',pm:'±',mp:'∓',infty:'∞',sum:'∑',prod:'∏',int:'∫',iint:'∬',oint:'∮',partial:'∂',nabla:'∇',in:'∈',notin:'∉',subset:'⊂',subseteq:'⊆',supset:'⊃',supseteq:'⊇',cup:'∪',cap:'∩',emptyset:'∅',varnothing:'∅',to:'→',rightarrow:'→',leftarrow:'←',Rightarrow:'⇒',Leftarrow:'⇐',Leftrightarrow:'⇔',because:'∵',therefore:'∴',angle:'∠',perp:'⊥',parallel:'∥',triangle:'△',square:'□',cdots:'…',dots:'…',ldots:'…',prime:'′',degree:'°',deg:'°',langle:'〈',rangle:'〉',vert:'|',Vert:'‖'};
const REL=new Set('=≠≈≡≤≥≦≧∼≃≅⊂⊆∈∉⇒⇔⇐→←↦<>⊃⊇≌≒∝');
const BIN=new Set('+−-±∓×÷·⋅∗∪∩∠⊥∥');
function catOf(ch){if(REL.has(ch))return'rel';if(BIN.has(ch))return'bin';if(ch===','||ch===';')return'punct';return'ord';}
function readBrace(s,p){let i=p;if(s[i]!=='{')return{arg:s[i]||'',end:Math.min(s.length,i+1)};i++;let d=1,o='';while(i<s.length){const c=s[i];if(c==='{')d++;else if(c==='}'){d--;if(!d)break;}o+=c;i++;}return{arg:o,end:Math.min(s.length,i+1)};}
function detect(src){return /\\documentclass|\\begin\{document\}|\\frac|\\dfrac|\\tfrac|\\displaystyle|\$\$|\\\[/.test(src);}

function mathBox(src,s,opt){
 const mw=opt.mw,disp=!!opt.display;let i=0;
 const ws=c=>c===' '||c==='\n'||c==='\t';
 function readGroup(){
  if(src[i]!=='{'){const a=atomNode();return{t:'row',items:a?[a]:[]};}
  i++;const r=row('}');if(src[i]==='}')i++;return r;
 }
 function readRaw(){
  const g=readBrace(src,i);i=g.end;return g.arg;
 }
 function command(){
  i++;if(i>=src.length)return null;const c=src[i];
  if(/[A-Za-z]/.test(c)){
   let n='';while(i<src.length&&/[A-Za-z*]/.test(src[i]))n+=src[i++];
   if(n==='frac'||n==='dfrac'||n==='tfrac'){const a=readGroup(),b=readGroup();return{t:'frac',num:a,den:b};}
   if(n==='sqrt')return{t:'sqrt',arg:readGroup()};
   if(n==='text'||n==='mathrm'||n==='textrm'||n==='operatorname')return{t:'text',text:readRaw()};
   if(n==='textbf'||n==='mathbf'||n==='bm')return{t:'text',text:readRaw(),bold:true};
   if(n==='left'||n==='right'||/^[bB]igg?l?r?$/.test(n))return null;
   if(n==='quad'||n==='qquad')return{t:'space',w:(n==='quad'?.5:1)*s};
   if(n==='displaystyle'||n==='textstyle'||n==='limits'||n==='nolimits'||n==='strut')return null;
   if(n==='hspace'||n==='hspace*'){readRaw();return{t:'space',w:.5*s};}
   if(/^(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|ln|log|lg|exp|lim|max|min|sup|inf|det|gcd|deg|arg)$/.test(n))return{t:'text',text:n};
   if(GREEK[n])return{t:'a',ch:GREEK[n]};
   if(MAP[n])return{t:'a',ch:MAP[n]};
   if(src[i]==='{')readRaw();
   return null;
  }
  i++;
  if(c===','||c===':'||c===';'||c==='!')return{t:'space',w:c===','?.13*s:c===';'?.22*s:c===':'?.18*s:0};
  if(c===' ')return{t:'space',w:.3*s};
  if(c==='\\')return null;
  if(c==='%'||c==='&'||c==='#'||c==='_'||c==='$')return{t:'a',ch:c};
  if(c==='{'||c==='}')return{t:'a',ch:c};
  return{t:'a',ch:c};
 }
 function atomNode(){
  const c=src[i];
  if(c==='\\')return command();
  if(c==='{')return readGroup();
  if(c==='}')return null;
  i++;return{t:'a',ch:c};
 }
 function row(stop){
  const items=[];
  while(i<src.length){
   const c=src[i];
   if(stop&&c===stop)break;
   if(c==='}')break;
   if(ws(c)){i++;continue;}
   if(c==='_'||c==='^'){
    i++;let base=items.pop();const script=readGroup();
    if(!base)base={t:'row',items:[]};
    if(base.t!=='script')base={t:'script',base};
    if(c==='_')base.sub=script;else base.sup=script;
    items.push(base);continue;
   }
   if(c==='\\'){const n=command();if(n)items.push(n);continue;}
   if(c==='{'){items.push(readGroup());continue;}
   items.push({t:'a',ch:c});i++;
  }
  return{t:'row',items};
 }
 const tree=row(null);
 const box=layoutNode(tree,s,{mw,disp});
 return box||{w:0,top:0,bottom:0,glyphs:[]};
}

function layoutNode(n,s,opt){
 const mw=opt.mw,build=(gs,w,cat)=>{let top=0,bottom=0;for(const g of gs){if(g.bar){top=Math.min(top,g.y-s*.06);bottom=Math.max(bottom,g.y+s*.06);continue;}top=Math.min(top,g.y-g.s*.78);bottom=Math.max(bottom,g.y+g.s*.22);}return{w,top,bottom,glyphs:gs,cat:cat||'ord'};};
 if(!n)return null;
 if(n.t==='row'||n.t==='group'){
  const items=n.items||[];let x=0,prev=null;const gs=[];
  for(const it of items){
   if(it.t==='space'){x+=it.w;continue;}
   const b=layoutNode(it,s,opt);if(!b)continue;
   let pad=0;
   if(prev){const k=opt.tight?[.14,.10,.09]:[.24,.18,.15];if(REL.has(b.cat)||REL.has(prev))pad=k[0]*s;else if(BIN.has(b.cat)||BIN.has(prev))pad=k[1]*s;else if(prev==='punct')pad=k[2]*s;}
   x+=pad;
   for(const g of b.glyphs){const c={...g,x:g.x+x};if(it.bold&&!c.bar)c.bold=true;gs.push(c);}
   x+=b.w;prev=b.cat;
  }
  if(prev==='punct')x+=(opt.tight?.09:.15)*s;
  return build(gs,x);
 }
 if(n.t==='a'){
  const ch=n.ch;if(!ch)return null;
  const w=mw(ch,s)||s*.55;
  return build([{ch,x:0,w,y:0,s}],w,catOf(ch));
 }
 if(n.t==='text'){
  let x=0;const gs=[];
  for(const ch of Array.from(n.text)){
   if(ch===' '){x+=s*.28;continue;}
   const w=mw(ch,s)||s*.55;
   const g={ch,x,w,y:0,s};if(n.bold)g.bold=true;gs.push(g);x+=w;
  }
  return build(gs,x);
 }
 if(n.t==='frac'){
  const fs=s*((opt.disp?.86:.76)),sub=opt.disp?{...opt,disp:false}:opt;
  const num=layoutNode(n.num,fs,sub)||{w:0,top:0,bottom:0,glyphs:[]},den=layoutNode(n.den,fs,sub)||{w:0,top:0,bottom:0,glyphs:[]};
  const bar=Math.max(num.w,den.w)+(opt.tight?.10:.16)*s,axis=-.30*s;
  const ynum=(axis-.09*s)-num.bottom,yden=(axis+.09*s)-den.top;
  const gs=[];
  const nx=(bar-num.w)/2,dx=(bar-den.w)/2;
  for(const g of num.glyphs)gs.push({...g,x:g.x+nx,y:g.y+ynum});
  gs.push({bar:true,x:0,w:bar,y:axis,s});
  for(const g of den.glyphs)gs.push({...g,x:g.x+dx,y:g.y+yden});
  return build(gs,bar);
 }
 if(n.t==='script'){
  const b=layoutNode(n.base,s,opt)||build([],0);
  const s2=s*.80;const gs=b.glyphs.slice();let x=b.w,w=b.w;
  const sb=n.sub?layoutNode(n.sub,s2,opt):null,sp=n.sup?layoutNode(n.sup,s2,opt):null;
  if(sb||sp)x+=(opt.tight?.015:.03)*s;
  if(sb){for(const g of sb.glyphs)gs.push({...g,x:g.x+x,y:g.y+.15*s});w=Math.max(w,x+sb.w);}
  if(sp){for(const g of sp.glyphs)gs.push({...g,x:g.x+x,y:g.y-.40*s});w=Math.max(w,x+sp.w);}
  return build(gs,w,b.cat);
 }
 if(n.t==='sqrt'){
  const b=layoutNode(n.arg,s,opt)||{w:0,top:0,bottom:0,glyphs:[]},w0=mw('√',s)||s*.56;
  const gs=[{ch:'√',x:0,w:w0,y:0,s}];
  for(const g of b.glyphs)gs.push({...g,x:g.x+w0*.8});
  return build(gs,Math.max(w0,b.w+w0*.8));
 }
 return null;
}

const CMD={ldots:'…',dots:'…',cdots:'…',quad:' ',qquad:'  ',LaTeX:'',TeX:'',textbackslash:''};

function runs(text){
 const out=[];let buf='',i=0;
 const flush=()=>{if(buf){out.push({kind:'t',text:buf});buf='';}};
 while(i<text.length){
  const c=text[i];
  if(c==='\\'){
   if(text.startsWith('\\textbf{',i)){const g=readBrace(text,i+7);flush();out.push({kind:'t',text:g.arg,bold:true});i=g.end;continue;}
   if(text.startsWith('\\emph{',i)||text.startsWith('\\underline{',i)){const g=readBrace(text,i+6);flush();out.push({kind:'t',text:g.arg});i=g.end;continue;}
   if(text[i+1]==='('){const j=text.indexOf('\\)',i+2);flush();out.push({kind:'m',src:text.slice(i+2,j<0?text.length:j)});i=j<0?text.length:j+2;continue;}
   if(text[i+1]==='['){const j=text.indexOf('\\]',i+2);flush();out.push({kind:'m',src:text.slice(i+2,j<0?text.length:j)});i=j<0?text.length:j+2;continue;}
   if(text[i+1]==='\\'){flush();out.push({kind:'br'});i+=2;continue;}
   if('$%&#_{}'.includes(text[i+1])){buf+=text[i+1];i+=2;continue;}
   if(text[i+1]===' '||text[i+1]==='\n'){buf+=' ';i+=2;continue;}
   let j=i+1,name='';while(j<text.length&&/[A-Za-z*]/.test(text[j]))name+=text[j++];
   if(name==='vspace'||name==='vspace*'||name==='hspace'){if(text[j]==='{'){const g=readBrace(text,j);j=g.end;}i=j;continue;}
   if(CMD[name]!==undefined){buf+=CMD[name];i=j;continue;}
   if(text[j]==='{'){const g=readBrace(text,j);j=g.end;}
   i=j;continue;
  }
  if(c==='$'){const j=text.indexOf('$',i+1);flush();out.push({kind:'m',src:text.slice(i+1,j<0?text.length:j)});i=j<0?text.length:j+1;continue;}
  if(c==='\n'||c==='~'){i++;continue;}
  buf+=c;i++;
 }
 flush();return out;
}

function pages(src,opt){
 const size=opt.size,W=opt.textWidth,rows=opt.rows,row=opt.row,measure=opt.measure,mw=opt.mw;
 let body=src;
 const doc=src.match(/\\begin\{document\}([\s\S]*?)(\\end\{document\}|$)/);if(doc)body=doc[1];
 body=body.replace(/(^|[^\\])%[^\n]*/g,'$1');
 const lines=[];let line={items:[],used:0};let seq=0;
 const nl=()=>{lines.push(line.items);line={items:[],used:0};};
 const item=(ch,x,adv,scale,dy,extra)=>{line.items.push({ch,x,advance:adv,scale,dy,index:seq++,tex:true,...extra});};
 function pushText(ch,sizeF,bold){
  let w=measure(ch)*sizeF,closer=/[，。、；：？！）」》”’.,!?;:%)\]}]/;
  if(bold&&/[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/.test(ch))w=Math.max(w,size*sizeF);
  if(line.used+w>W&&line.items.length&&!(closer.test(ch)&&line.used+w<=W+size*.9))nl();
  if(ch===' '){line.items.push({ch:' ',x:line.used,advance:size*.12,scale:sizeF,dy:0,index:seq++,tex:true,bold});line.used+=size*.12;return;}
  const punc=/^[，。、；：？！]$/.test(ch)?1.32:1;
  item(ch,line.used,w,sizeF*punc,0,bold?{bold:true}:undefined);line.used+=w;
 }
 function pushBox(box,ox,oy,f){
  for(const g of box.glyphs){
   if(g.bar){line.items.push({kind:'rule',x:ox+g.x*f,width:g.w*f,dy:oy+g.y*f,index:seq++,tex:true});continue;}
   line.items.push({ch:g.ch,x:ox+g.x*f,advance:g.w*f,scale:g.s*f/size,dy:oy+g.y*f,index:seq++,tex:true,math:true,bold:!!g.bold});
  }
 }
 function flushLine(){if(line.items.length)nl();}
 const DISPLAY=/\\\[([\s\S]*?)\\\]|\$\$([\s\S]*?)\$\$|\\begin\{(?:equation|displaymath|gather|align)\*?\}([\s\S]*?)\\end\{(?:equation|displaymath|gather|align)\*?\}/;
 function displayMath(src){
  let box=mathBox(src,size,{mw,display:true});
  if(box.w>W*.96)box=mathBox(src,size,{mw,display:true,tight:true});
  flushLine();
  let f=1;if(box.w>W*.96)f=W*.96/box.w;if(f<.72&&box.w*.72<=W)f=.72;const bh=(box.bottom-box.top)*f;if(bh>row*.96)f*=row*.96/bh;
  const ox=(W-box.w*f)/2,oy=-row*.36-((box.top+box.bottom)/2)*f;
  pushBox(box,ox,oy,f);
  nl();
 }
 for(const raw of body.split(/\n[ \t]*\n/)){
  const t=raw.trim();if(!t)continue;
  const sec=t.match(/^\\section\*?\{([\s\S]*)\}$/);
  if(sec){flushLine();for(const ch of Array.from(sec[1].replace(/\\[A-Za-z]+\*?/g,'')))pushText(ch,1.1,true);flushLine();continue;}
  if(/^\\hrule/.test(t)){flushLine();line.items.push({kind:'rule',x:0,width:W,dy:size*.34,index:seq++,tex:true});nl();continue;}
  if(/^\\vspace/.test(t)){continue;}
  const parts=t.split(DISPLAY);
  for(let k=0;k<parts.length;k+=4){
   const text=parts[k];
   if(text&&text.trim()){
    const rr=runs(text.trim());
    for(const r of rr){
     if(r.kind==='br'){nl();continue;}
     if(r.kind==='t'){for(const ch of Array.from(r.text))pushText(ch,1,r.bold);continue;}
     if(r.kind==='m'){
      let box=mathBox(r.src,size,{mw,display:false});
      if(box.w>W*.94)box=mathBox(r.src,size,{mw,display:false,tight:true});
      let f=1;if(box.w>W*.94)f=W*.94/box.w;if(f<.72&&box.w*.72<=W)f=.72;
      if(line.used+box.w*f>W&&line.items.length)nl();
      pushBox(box,line.used,0,f);
      line.used+=box.w*f;
     }
    }
   }
   const dispSrc=parts[k+1]??parts[k+2]??parts[k+3];
   if(dispSrc!==undefined&&dispSrc!==null&&String(dispSrc).trim())displayMath(dispSrc);
  }
  flushLine();
 }
 flushLine();
 if(!lines.length)lines.push([]);
 const pgs=[];for(let i=0;i<lines.length;i+=rows)pgs.push(lines.slice(i,i+rows));
 return{pages:pgs,rows,characters:src.length};
}
const api={detect,pages};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.InkTex=api;
})(typeof window!=='undefined'?window:globalThis);