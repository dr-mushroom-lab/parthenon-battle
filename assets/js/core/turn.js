/*
 * assets/js/core/turn.js — ターン開始効果・ターン交代
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ ターン進行 ============ */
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
function cpuTurn(){
  if(G.over) return;
  clearFields(); /* 攻撃ターン終了時にフィールド表示を消去 */
  if(!turnStartEffects(G.cpu)){ render(); return; }
  render();
  later(cpuAct, 550);
}
