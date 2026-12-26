/* 界面和 Canvas 从同一个根元素读取字体。无 DOM 的场景测试无需加载字体。 */
'use strict';
const GAME_FONT=typeof getComputedStyle==='function' && document.documentElement
  ? getComputedStyle(document.documentElement).fontFamily : 'sans-serif';
function gameFont(size,weight=650){
  return weight+' '+size+'px '+GAME_FONT;
}

// 字体与地形并行加载。招牌和车贴只生成一次，必须在烘焙前等到可变字体可用。
const gameFontReady=typeof document!=='undefined' && document.fonts?.load
  ? document.fonts.load(gameFont(18),'镜湖 120').catch(()=>console.warn('游戏字体加载失败，使用系统字体'))
  : Promise.resolve();

// 按模型上的实际宽高比校正画布比例。长文字整体缩小，避免 fillText 只压扁横向。
function gameLettering(ctx,text,x,y,width,height,aspect=width/height,weight=680){
  ctx.save();
  ctx.font=gameFont(100,weight);
  ctx.textAlign='center';
  ctx.textBaseline='alphabetic';
  const m=ctx.measureText(text);
  const above=m.actualBoundingBoxAscent??84, below=m.actualBoundingBoxDescent??10;
  const scale=Math.min(1/Math.max(1,above+below),aspect/Math.max(1,m.width));
  ctx.translate(x,y);
  ctx.scale(width*scale/aspect,height*scale);
  ctx.fillText(text,0,(above-below)/2);
  ctx.restore();
}
