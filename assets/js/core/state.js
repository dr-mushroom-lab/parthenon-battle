// パルテノン・バトル — 状態：対戦の状態（HP/MP/LP・手札・山札）と基本操作
"use strict";
var G = null;
var gameSeq = 0;
function newSide(){ return {hp:40, mp:20, lp:10, hand:[], atkBuff:0, defBuff:0, poison:0, avatar:null}; }
function newGame(){
  G = { deck:shuffle(buildDeck()), discard:[], player:newSide(), cpu:newSide(),
        phase:"player", selectedId:null, attackMainId:null, attackPlusIds:[], attackOrder:[], defenseSel:{}, defenseOrder:[], pending:null, turn:1, over:false, notice:"", noticeUntil:0,
        fieldYou:[], fieldCpu:[], fieldTotals:{you:null,cpu:null}, justDrawn:[], seq:++gameSeq };
  prevStats={player:null,cpu:null};
  drawCards(G.player,7); drawCards(G.cpu,7);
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
  if(side===G.player && drawn.length){
    G.justDrawn = drawn.map(function(c){ return c.id; });
    var seq=G.seq;
    setTimeout(function(){
      if(G.seq!==seq) return;
      G.justDrawn=[];
      document.querySelectorAll(".card.just-drawn").forEach(function(el){ el.classList.remove("just-drawn"); });
    },1500);
  }
  return drawn;
}
function removeFromHand(side,card){
  var i = side.hand.indexOf(card); if(i>=0) side.hand.splice(i,1);
  sortHand(side);
}
function discard(card){ G.discard.push(card); }
function clampStats(s){ s.hp=Math.min(60,s.hp); s.mp=Math.max(0,Math.min(40,s.mp)); s.lp=Math.max(0,Math.min(99,s.lp)); }
function sideName(side){ return side===G.player ? "あなた" : "相手"; }
function other(side){ return side===G.player ? G.cpu : G.player; }

/* モーダル（遊び方・ログ・交換）を開いている間は進行を止める。最初から後は古いタイマーを捨てる */
