// パルテノン・バトル — 描画：手札の表示と選択状態
"use strict";
function attackSelection(){
  var main = G.attackMainId ? handCard(G.player,G.attackMainId) : null;
  var plus = G.attackPlusIds.map(function(id){ return handCard(G.player,id); }).filter(Boolean);
  var ordered = G.attackOrder.map(function(id){ return handCard(G.player,id); }).filter(Boolean);
  return {main:main, plus:plus, ordered:ordered};
}
function layoutHand(){
  var handEl = document.getElementById("hand");
  var count = handEl.children.length;
  if(!count) return;
  var W = handEl.clientWidth, H = handEl.clientHeight - 12; /* 上下の余白ぶん。枠に被らないよう必ず収める */
  if(W < 10 || H < 10) return;
  var gap = W < 520 ? 5 : 6;
  var target = W >= 700 ? 165 : 140;
  var ratio = 1.38;
  var best = null;
  for(var cols = Math.min(3,count); cols <= count; cols++){
    var rows = Math.ceil(count/cols);
    var cardW = Math.min(target, (W-gap*(cols-1))/cols, (H-gap*(rows-1))/(rows*ratio));
    var fill = (cols*cardW+gap*(cols-1))/W;
    var score = cardW - rows*9 + fill*6; /* 段数を減らす配置を優先 */
    if(!best || score > best.score) best = {cols:cols, cardW:cardW, score:score};
  }
  if(!best) best = {cols:count, cardW:Math.min((W-gap*(count-1))/count, H/ratio)};
  handEl.style.gridTemplateColumns = "repeat("+best.cols+","+best.cardW+"px)";
  handEl.style.gridAutoRows = (best.cardW*ratio)+"px";
  handEl.style.gap = gap+"px";
  handEl.style.setProperty("--cw", best.cardW+"px");
}
function selectedCard(){
  for(var i=0;i<G.player.hand.length;i++) if(G.player.hand[i].id===G.selectedId) return G.player.hand[i];
  return null;
}
function defenseSum(){
  var sum = G.player.defBuff;
  G.player.hand.forEach(function(c){ if(G.defenseSel[c.id]) sum += c.def; });
  return sum;
}

/* ============ 入力 ============ */
