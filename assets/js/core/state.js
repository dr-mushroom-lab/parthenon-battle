/*
 * assets/js/core/state.js — ゲーム状態 G・新規対戦・手札の並び替えとドロー
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ 状態 ============ */
var G = null;
var gameSeq = 0;
function newSide(){ return {hp:40, mp:20, lp:10, hand:[], atkBuff:0, defBuff:0, poison:0, avatar:null}; }
function newGame(){
  G = { deck:shuffle(buildDeck()), discard:[], player:newSide(), cpu:newSide(),
        phase:"player", selectedId:null, attackMainId:null, attackPlusIds:[], attackOrder:[], defenseSel:{}, defenseOrder:[], pending:null, turn:1, over:false, notice:"", noticeUntil:0,
        fieldYou:[], fieldCpu:[], fieldTotals:{you:null,cpu:null}, justDrawn:[],
        drawBacks:{you:[],cpu:0}, dealing:false, seq:++gameSeq };
  prevStats={player:null,cpu:null};
  G.dealing=true; /* 初期手札は裏面表示なしで配る */
  drawCards(G.player,7); drawCards(G.cpu,7);
  G.dealing=false;
  G.justDrawn=[];
  logEntries = [];
  log("対戦開始。HP40 / MP20 / LP10、手札7枚。あなたのターンだよ。","sys");
  setBanner("あなたのターン","good");
  render();
}
/* 手札は増減のたびに必ず図鑑No順に自動で並び替える */
function sortHand(side){
  side.hand.sort(function(a,b){ return ((a.dex||999)-(b.dex||999)) || (a.id-b.id); });
}
function drawCards(side,n){
  var drawn=[];
  for(var i=0;i<n;i++){
    if(side.hand.length>=20) break;
    if(G.deck.length===0){
      if(G.discard.length===0) break;
      G.deck = shuffle(G.discard); G.discard=[];
      log("捨て札を混ぜて山札に戻したよ。","sys");
    }
    var c = G.deck.pop(); side.hand.push(c); drawn.push(c);
  }
  sortHand(side);
  /*
   * 補充の見せ方：使ったあとの補充では、まず裏面を補充される枚数ぶん表示し、
   * 少し置いてから表にする（自分の補充は手札の中に裏面が並び、相手の補充は
   * 相手フィールド右上に裏面が並ぶ）。枚数・順序などのルールは従来どおり。
   */
  if(drawn.length && !G.dealing){
    if(side===G.player){
      var ids = drawn.map(function(c){ return c.id; });
      ids.forEach(function(id){ if(G.drawBacks.you.indexOf(id)<0) G.drawBacks.you.push(id); });
      later(function(){
        G.drawBacks.you = G.drawBacks.you.filter(function(id){ return ids.indexOf(id)<0; });
        G.justDrawn = ids;
        render();
        var seq=G.seq;
        setTimeout(function(){
          if(G.seq!==seq) return;
          G.justDrawn=[];
          document.querySelectorAll(".card.just-drawn").forEach(function(el){ el.classList.remove("just-drawn"); });
        },1500);
      },850);
    } else {
      var count = drawn.length;
      G.drawBacks.cpu += count;
      later(function(){
        G.drawBacks.cpu = Math.max(0, G.drawBacks.cpu-count);
        render();
      },850);
    }
  }
  return drawn;
}
function removeFromHand(side,card){
  var i = side.hand.indexOf(card); if(i>=0) side.hand.splice(i,1);
  sortHand(side);
}
function discard(card){ G.discard.push(card); }
function clampStats(s){ s.hp=Math.min(60,s.hp); s.mp=Math.max(0,Math.min(40,s.mp)); s.lp=Math.max(0,Math.min(99,s.lp)); }
