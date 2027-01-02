/*
 * assets/js/ui/hand.js — 手札の配置計算（大きさ固定・右が上になる重なり）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/*
 * カードの大きさは手札の枚数では変えない。
 * 横に収まらないときは少しずつ重ね、右側のカードが上・左側が下になる
 * （○／□は左側にあるので、重なっても数字は見える）。
 */
function layoutHand(){
  var handEl = document.getElementById("hand");
  var cards = handEl.children;
  var count = cards.length;
  if(!count) return;
  var W = handEl.clientWidth, H = handEl.clientHeight;
  if(W < 10 || H < 10) return;
  var ratio = 4/6; /* カードの横／縦＝4:6（全て同じ長方形。フィールド左側の画像も同じ比率） */
  var cardW = Math.min(150, W*0.34);
  var cardH = cardW/ratio;
  var maxH = H-14;
  if(cardH > maxH){ cardH = maxH; cardW = cardH*ratio; }
  handEl.style.setProperty("--cw", cardW+"px");
  var gap = 8;
  var step = cardW+gap;
  if(count > 1 && count*cardW+(count-1)*gap > W){
    step = (W-cardW)/(count-1); /* 収まるまで重なりを深くする（大きさはそのまま） */
  }
  var startX = (W-(cardW+step*(count-1)))/2;
  for(var i=0;i<count;i++){
    cards[i].style.width = cardW+"px";
    cards[i].style.height = cardH+"px";
    cards[i].style.left = (startX+i*step)+"px";
    cards[i].style.zIndex = i+1; /* 右側のカードが上 */
  }
}
