/* Coordinates measured from the supplied 1122 × 1402 paper photograph. */
(function(root){
'use strict';
const photoLines=[[111,113],[153,155],[195,197],[237,239],[279,281],[321,323],[363,365],[405,407],[447,449],[489,491],[531,533],[573,575],[615,616],[657,658],[698,700],[740,741],[781,782],[823,824],[865,865],[906,907],[948,948],[990,990],[1031,1032],[1074,1073],[1115,1115],[1157,1156],[1199,1198],[1241,1239],[1283,1280],[1326,1322]];
/* 19 ruled lines of the cloth-bound Memo notebook, sampled at memoX. */
const memoX=[260,400,540,680,820,960,1100];
const memoLines=[
 [386,374,377,389,402,409,419],
 [453,442,446,456,468,477,483],
 [521,512,514,523,534,541,546],
 [590,582,584,592,601,607,611],
 [660,652,654,661,668,673,676],
 [731,723,725,730,736,739,741],
 [802,795,795,799,804,806,807],
 [874,867,867,870,872,874,874],
 [946,940,939,940,942,942,941],
 [1018,1013,1012,1012,1011,1011,1009],
 [1092,1087,1085,1083,1082,1080,1077],
 [1166,1161,1158,1155,1153,1150,1146],
 [1240,1236,1232,1228,1224,1221,1216],
 [1316,1312,1307,1302,1297,1292,1287],
 [1392,1388,1383,1376,1370,1364,1359],
 [1468,1465,1459,1451,1444,1438,1432],
 [1546,1543,1536,1527,1519,1512,1506],
 [1624,1621,1614,1604,1595,1587,1581],
 [1703,1700,1692,1682,1671,1664,1657]
];
function memoLine(index,x){
 if(!Number.isInteger(index)){const low=Math.floor(index),high=Math.min(memoLines.length-1,low+1),t=index-low;return memoLine(low,x)*(1-t)+memoLine(high,x)*t;}
 const ys=memoLines[index],last=memoX.length-1;
 if(x<=memoX[0])return ys[0]+(x-memoX[0])*(ys[1]-ys[0])/(memoX[1]-memoX[0]);
 if(x>=memoX[last])return ys[last]+(x-memoX[last])*(ys[last]-ys[last-1])/(memoX[last]-memoX[last-1]);
 let i=0;while(x>memoX[i+1])i++;
 const t=(x-memoX[i])/(memoX[i+1]-memoX[i]);
 return ys[i]*(1-t)+ys[i+1]*t;
}
const types={
 'photo-lined':{name:'照片原图 · 横线纸',file:'paper-photo-lined.png',ruled:true,hint:'保留原图的纸纹、纸边、桌面和光线。'},
 'photo-notebook':{name:'暖灯笔记本 · 右页',file:'paper-notebook.png',ruled:true,hint:'写在完整右页，沿弯曲横线落字，保留书脊、左页和背景。'},
 'photo-dark-blank':{name:'暗光空白纸',file:'paper-dark-blank.png',ruled:false,hint:'保留暗光与阴影，不添加横线；可自由调整行距。'},
 'photo-dark-lined':{name:'暗光横线纸',file:'paper-dark-lined.png',ruled:true,hint:'按原图实测的 31 条横线排版，保留原有明暗与褶皱。'},
 'photo-memo':{name:'布面 Memo 便签本',file:'paper-memo.jpg',ruled:true,hint:'写在右侧布面便签页，按原图实测的 19 条横线落字，保留书脊、左页与桌面光影。'},
 scan:{name:'扫描打印 · A4 白底横线',ruled:false,hint:'白底横线、无桌面与阴影，导出 2480 × 3508 px，适合 A4 打印。'}
};
const isPhoto=paper=>!!types[paper]?.file;
const isRuled=paper=>!!types[paper]?.ruled;
const textScale=paper=>paper==='photo-notebook'?1.2:isPhoto(paper)?1.4:1;
const darkLeft=[128,171,213,255,297,339,381,424,466,509,551,593,636,678,720,763,806,848,890,933,976,1018,1061,1104,1146,1189,1232,1275,1317,1360,1403];
const darkRight=[123,165,207,249,291,333,375,418,460,502,544,587,629,672,714,756,799,842,884,927,970,1012,1055,1098,1141,1183,1226,1268,1311,1353,1396];
const bookLeft=[328,355,381,408,435,462,490,516,544,576,604,628,657,685,713,742,771,800,830,859,891,920,952,983,1014,1047,1079,1111,1147,1181,1216];
const bookMiddle=[311,338,364,391,419,447,475,503,531,559,588,617,646,675,704,733,762,792,822,852,882,913,944,975,1007,1040,1072,1106,1141,1176,1212];
const bookRight=[309,338,366,394,422,451,479,507,535,563,592,621,650,679,708,737,767,797,827,857,887,918,949,981,1013,1045,1078,1112,1146,1182,1221];
const bookSpine=[369,395,420,442,470,496,521,546,572,595,625,652,679,706,733,761,788,815,843,872,903,933,962,993,1024,1055,1087,1119,1154,1188,1222];
const book390=[351,379,402,431,454,482,509,533,563,590,616,643,669,696,726,752,781,810,839,868,898,927,958,989,1020,1052,1084,1116,1151,1185,1220];
const book410=[342,365,394,418,446,472,497,524,552,581,607,635,663,691,719,747,776,805,834,863,893,924,954,985,1017,1049,1081,1114,1149,1183,1217];
const book500=[313,340,367,394,422,449,477,505,534,562,590,619,648,676,705,734,763,793,823,853,883,914,945,976,1008,1041,1074,1107,1143,1177,1212];
const book600=[306,333,361,388,416,444,472,500,529,557,586,615,644,673,702,731,761,790,820,850,881,911,943,974,1006,1038,1071,1105,1140,1175,1211];
const bookX=[375,390,410,430,500,600,700,950],bookProfiles=[bookSpine,book390,book410,bookLeft,book500,book600,bookMiddle,bookRight];
function bookLine(index,x){
 if(!Number.isInteger(index)){const low=Math.floor(index),high=Math.min(30,low+1),t=index-low;return bookLine(low,x)*(1-t)+bookLine(high,x)*t;}
 const ys=bookProfiles.map(p=>p[index]),last=bookX.length-1;
 const slope=i=>(ys[i+1]-ys[i])/(bookX[i+1]-bookX[i]);
 if(x<=bookX[0])return ys[0]+(x-bookX[0])*slope(0);
 if(x>=bookX[last])return ys[last]+(x-bookX[last])*slope(last-1);
 let i=0;while(x>bookX[i+1])i++;
 const tangent=k=>{if(k===0)return slope(0);if(k===last)return slope(last-1);const a=slope(k-1),b=slope(k);return a*b<=0?0:2*a*b/(a+b);};
 const h=bookX[i+1]-bookX[i],t=(x-bookX[i])/h,t2=t*t,t3=t2*t;
 return(2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h*tangent(i)+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h*tangent(i+1);
}
function ruledPositions(count,c){const factor=Math.max(.6,Math.min(3,Number(c.lineHeight)||1)),step=(c.photoSpacing===2?2:1)*factor,rows=[];for(let i=0;i<=count-1+1e-8;i+=step)rows.push(Math.min(count-1,i));return rows;}
function interpolate(values,index){const low=Math.floor(index),high=Math.min(values.length-1,low+1),t=index-low;return values[low]*(1-t)+values[high]*t;}
function spec(c){
 const inset=Math.max(0,Math.min(90,c.margin||0));
 if(c.paper==='photo-dark-lined'){
  const indices=ruledPositions(darkLeft.length,c);
  return{width:1054,height:1492,left:65+inset,textWidth:924-inset*2,rows:indices.length,
   baseline:(row,x)=>{const i=indices[row],left=interpolate(darkLeft,i),right=interpolate(darkRight,i);return left+(right-left)*(x-100)/850-4;},crop:{x:27,y:28,width:1000,height:1424}};
 }
 if(c.paper==='photo-dark-blank'){
  const row=Math.max(30,(c.row||60.8)*1.4);
  return{width:1055,height:1491,left:75+inset,textWidth:905-inset*2,rows:Math.max(1,Math.floor(1290/row)),baseline:i=>90+row*(i+.78),crop:{x:32,y:32,width:990,height:1420}};
 }
 if(c.paper==='photo-notebook'){
  const indices=ruledPositions(bookMiddle.length,c),baseline=(row,x)=>bookLine(indices[row],x)-3;
  const angle=(row,x)=>Math.atan((baseline(row,x+1)-baseline(row,x-1))/2);
  const surface=(row,x,dx,dy)=>{const index=indices[row],slope=Math.tan(angle(row,x)),fx=Math.max(.62,1/Math.sqrt(1+slope*slope)),next=Math.min(30,index+1),prev=Math.max(0,index-1),gap=bookLine(next,x)-bookLine(prev,x),reference=bookLine(next,700)-bookLine(prev,700),fy=Math.max(.85,Math.min(1.15,gap/reference)),px=x+dx*fx;return[px-x,baseline(row,px)-baseline(row,x)+dy*fy];};
  return{width:1086,height:1448,left:375+inset,textWidth:630-inset*2,rows:indices.length,baseline,
   angle,surface,crop:{x:355,y:266,width:676,height:986}};
 }
 if(c.paper==='photo-memo'){
  const indices=ruledPositions(memoLines.length,c);
  const baseline=(row,x)=>memoLine(indices[row],x)-4;
  const angle=(row,x)=>Math.atan((baseline(row,x+1)-baseline(row,x-1))/2);
  return{width:1280,height:1946,left:250+inset,textWidth:890-inset*2,rows:indices.length,baseline,angle,
   crop:{x:190,y:130,width:990,height:1695}};
 }
 if(c.paper==='photo-lined'){
  const indices=ruledPositions(photoLines.length,c);
  return{width:1122,height:1402,left:100+inset,textWidth:922-inset*2,rows:indices.length,
   baseline:(row,x)=>{const i=indices[row],low=Math.floor(i),high=Math.min(photoLines.length-1,low+1),t=i-low,left=photoLines[low][0]*(1-t)+photoLines[high][0]*t,right=photoLines[low][1]*(1-t)+photoLines[high][1]*t;return left+(right-left)*(x-165)/790-4;},
   crop:{x:65,y:44,width:990,height:1318}};
 }
 const left=70+inset;
 return{width:794,height:1123,left,textWidth:794-left*2,rows:Math.max(1,Math.floor((1123-140)/c.row)),baseline:row=>70+c.row*(row+.76)};
}
const api={spec,types,isPhoto,isRuled,textScale};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PaperSurface=api;
})(typeof window!=='undefined'?window:globalThis);
