/* Real fonts, each paired with a calibrated writing habit. */
(function(root){
'use strict';
const fonts={qingzhu:{family:'InkQing',name:'青杼手写',file:'QingZhuHand-Regular.ttf'},builtin:{family:'InkBase',name:'志莽行',file:'ZhiMangXing.ttf'},liu:{family:'InkLiu',name:'流江毛草',file:'LiuJianMaoCao-Regular.ttf'},longcang:{family:'InkLong',name:'龙藏体',file:'LongCang-Regular.ttf'},yozai:{family:'InkYozai',name:'悠哉手写',file:'Yozai-Regular.ttf'}};
const items={
 presetDoctor:{name:'医生速记',sample:'sampleDoctor',font:'liu',style:'doctor',size:'32',intensity:'100',messyRatio:'95',strokeChaos:'100',mistakeRate:'6',smearRate:'95',rewriteAfter:'85',rewriteAbove:'10',rewriteGap:'5',rewriteSize:'65',minGap:'10',inkFlow:'94',tilt:'12',photoAmount:'32'},
 presetEveryday:{name:'日常随笔',sample:'sampleEveryday',font:'qingzhu',style:'note',size:'28',letterSpacing:'-2',lineHeight:'1',intensity:'34',messyRatio:'42',strokeChaos:'36',mistakeRate:'2',smearRate:'92',rewriteAfter:'88',rewriteAbove:'8',rewriteGap:'4',rewriteSize:'67',minGap:'18',inkFlow:'98',tilt:'3',photoAmount:'28'},
 presetCursive:{name:'自然连写',sample:'sampleCursive',font:'longcang',style:'cursive',size:'31',intensity:'60',messyRatio:'42',strokeChaos:'46',mistakeRate:'3',smearRate:'90',rewriteAfter:'85',rewriteAbove:'10',rewriteGap:'5',rewriteSize:'65',minGap:'14',inkFlow:'80',tilt:'6',photoAmount:'30'},
 presetClear:{name:'清爽手写',sample:'sampleClear',font:'yozai',style:'hand',size:'29',intensity:'18',messyRatio:'48',strokeChaos:'44',mistakeRate:'2',smearRate:'90',rewriteAfter:'88',rewriteAbove:'8',rewriteGap:'4',rewriteSize:'70',minGap:'18',inkFlow:'78',tilt:'2',photoAmount:'24'},
 presetGrass:{name:'普通草书',sample:'sampleGrass',font:'builtin',style:'grass',size:'31',intensity:'82',messyRatio:'68',strokeChaos:'74',mistakeRate:'4',smearRate:'92',rewriteAfter:'85',rewriteAbove:'10',rewriteGap:'5',rewriteSize:'65',minGap:'12',inkFlow:'86',tilt:'8',photoAmount:'30'}
};
function values(item){return Object.fromEntries(Object.entries(item).filter(([key])=>!['name','sample'].includes(key)));}
const api={fonts,items,values};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WritingPresets=api;
})(typeof window!=='undefined'?window:globalThis);
