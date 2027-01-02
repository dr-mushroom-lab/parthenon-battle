/*
 * assets/js/input/input.js — カード選択とフィールド確定の入力・ボタン配線
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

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
function onCardClick(card){
  if(Date.now() < suppressClickUntil) return;
  if(G.over) return;
  if(G.phase==="defense" && G.pending){
    if(!isCombat(card)){ setBanner("防御に使えないよ","danger"); render(); return; }
    if(!canDefend(card.attr,G.pending.attr)){
      setBanner("そのカードでは防げないよ","danger"); render();
      return;
    }
    if(G.defenseSel[card.id]){
      delete G.defenseSel[card.id];
      G.defenseOrder = G.defenseOrder.filter(function(id){ return id!==card.id; });
    } else {
      G.defenseSel[card.id]=true;
      G.defenseOrder.push(card.id);
    }
    render(); return;
  }
  if(G.phase!=="player") return;
  if(card.type==="weapon"){
    G.selectedId = null;
    if(G.attackMainId===card.id){
      G.attackMainId = null;
      G.attackOrder = G.attackOrder.filter(function(id){ return id!==card.id; });
    } else {
      if(G.attackMainId) G.attackOrder = G.attackOrder.filter(function(id){ return id!==G.attackMainId; });
      G.attackMainId = card.id;
      G.attackOrder.push(card.id);
    }
  } else if(card.type==="plus"){
    G.selectedId = null;
    var pi = G.attackPlusIds.indexOf(card.id);
    if(pi>=0){
      G.attackPlusIds.splice(pi,1);
      G.attackOrder = G.attackOrder.filter(function(id){ return id!==card.id; });
    } else {
      G.attackPlusIds.push(card.id);
      G.attackOrder.push(card.id);
    }
  } else {
    G.attackMainId = null; G.attackPlusIds = []; G.attackOrder = [];
    G.selectedId = (G.selectedId===card.id ? null : card.id);
  }
  render();
}
/* 基本操作：カードをクリックして選び、自分のフィールドをクリックで確定（使用） */
function confirmField(){
  if(Date.now() < suppressClickUntil) return;
  if(G.over) return;
  if(G.phase==="defense"){ resolvePlayerDefense(); return; }
  if(G.phase!=="player") return;
  var sel = attackSelection();
  if(sel.main){ playAttack(G.player, sel.main, sel.plus); return; }
  if(sel.plus.length){ setBanner("＋単体では攻撃できないよ","danger"); render(); return; }
  var card = selectedCard();
  if(!card){
    /* 自分のフィールドにカードを置かない状態でタップすると1枚ドロー */
    var drawn = drawCards(G.player,1);
    if(!drawn.length){ setBanner("手札がいっぱいだよ","danger"); render(); return; }
    G.fieldYou = [];
    log("<b>あなた</b>はドローして1枚引いたよ。","you");
    endPlayerTurn();
    return;
  }
  if(card.type==="armor"){ setBanner("防具は防御のときに使うよ","danger"); render(); return; }
  if(card.type==="magic" && G.player.mp < card.effect.cost){
    setBanner("MPが足りないよ（必要"+card.effect.cost+"）","danger"); return;
  }
  if(card.type==="exchange"){ openExchangeModal(card); return; }
  playCard(G.player, card);
}
document.getElementById("youField").addEventListener("click", confirmField);
document.getElementById("youField").addEventListener("keydown", function(e){
  if(e.key==="Enter" || e.key===" "){ e.preventDefault(); confirmField(); }
});
document.getElementById("cpuField").addEventListener("click", function(){
  if(Date.now() < suppressClickUntil || G.over) return;
  if(G.phase==="player" && (selectedCard()||G.attackOrder.length)) setBanner("自分のフィールドをタップ","danger");
  else if(G.phase==="defense") setBanner("自分のフィールドをタップ","danger");
});
document.getElementById("restartBtn").addEventListener("click", function(){ closeModal(); newGame(); });
document.getElementById("rulesBtn").addEventListener("click", function(){ showRules(false); });
document.getElementById("logBtn").addEventListener("click", function(){ showLog(); });
