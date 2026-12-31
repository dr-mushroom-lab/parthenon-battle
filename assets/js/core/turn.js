// パルテノン・バトル — ターン進行：ターンの開始・終了とカード付与
"use strict";
function turnStartEffects(side){
  var foe = other(side), cls = side===G.player?"you":"cpu";
  if(side.avatar){
    foe.hp -= 3;
    log("化身「"+esc(side.avatar.name)+"」が"+sideName(foe)+"に3ダメージ。","sys");
    side.avatar.turns--;
    if(side.avatar.turns<=0){ log("化身「"+esc(side.avatar.name)+"」は帰っていったよ。","sys"); side.avatar=null; }
    if(checkOver()) return false;
  }
  if(side.poison>0){
    side.hp -= 2; side.poison--;
    log(sideName(side)+"は毒で2ダメージを受けたよ。",cls);
    if(checkOver()) return false;
  }
  return true;
}
function clearFields(){ G.fieldYou=[]; G.fieldCpu=[]; G.fieldTotals={you:null,cpu:null}; }
function endPlayerTurn(){
  G.selectedId=null; G.attackMainId=null; G.attackPlusIds=[]; G.attackOrder=[]; G.phase="cpu"; render();
  later(cpuTurn, 1500); /* フィールドのカードと結果を見せてから相手のターンへ */
}
function startPlayerTurn(){
  clearFields(); /* 防御ターン終了時にフィールド表示を消去 */
  G.turn++;
  G.phase="player"; G.selectedId=null; G.attackMainId=null; G.attackPlusIds=[]; G.attackOrder=[];
  if(!turnStartEffects(G.player)){ render(); return; }
  setBanner("あなたのターン（"+G.turn+"ターン目）","good");
  render();
}
function grantCards(side, budget){
  var remaining=budget, got=[];
  while(remaining>0 && side.hand.length<20){
    var candidates=G.deck.filter(function(c){return c.lp<=remaining;});
    if(!candidates.length) break;
    var maxLp=Math.max.apply(null,candidates.map(function(c){return c.lp;}));
    var pool=candidates.filter(function(c){return c.lp>=Math.max(1,maxLp-1);});
    var pick=pool[Math.floor(Math.random()*pool.length)];
    G.deck.splice(G.deck.indexOf(pick),1);
    side.hand.push(pick); sortHand(side); got.push(pick); remaining-=pick.lp;
  }
  var spent=budget-remaining;
  side.lp-=spent;
  return {cards:got, spent:spent};
}

/* ============ 交換カード（プレイヤー用モーダル） ============ */
