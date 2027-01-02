/*
 * assets/js/core/state.js — ゲーム状態 G・新規対戦・手札の並び替えとテーブルからのドロー
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ 状態 ============ */
var G = null;
var gameSeq = 0;
function newSide(){ return {hp:40, mp:20, lp:10, hand:[], atkBuff:0, defBuff:0, poison:0, avatar:null}; }
function newGame(){
  G = { player:newSide(), cpu:newSide(),
        phase:"deal", selectedId:null, attackMainId:null, attackPlusIds:[], attackOrder:[], defenseSel:{}, defenseOrder:[], pending:null, turn:1, over:false, notice:"", noticeUntil:0,
        fieldYou:[], fieldCpu:[], fieldTotals:{you:null,cpu:null}, justDrawn:[],
        drawBacks:{you:[],cpu:0}, flipQueue:{you:[],cpu:0}, flipBusy:{you:false,cpu:false},
        dealing:false, seq:++gameSeq };
  prevStats={player:null,cpu:null};
  /* 初期手札はプレイヤーもCPUも7枚ともテーブルからランダムに引く（固定配置なし） */
  G.dealing=true; /* CPUの初期手札は見えないので裏面表示なし */
  drawCards(G.cpu,7);
  G.dealing=false;
  /* 自分の初期手札7枚は裏面で配られ、1枚ずつ表にめくれる（終わるまで phase="deal"） */
  drawCards(G.player,7);
  logEntries = [];
  log("対戦開始。HP40 / MP20 / LP10、手札7枚。あなたのターンだよ。","sys");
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
    /* 山札はない。毎回同じテーブル195枚からランダムに1枚引く（重複あり、テーブルは減らない） */
    var c = drawFromTable(); side.hand.push(c); drawn.push(c);
  }
  sortHand(side);
  /*
   * 補充と初期手札の見せ方：まず裏面を引いた枚数ぶん表示し、1枚ずつ
   * 間隔を空けて表にめくる（自分の分は手札の中で左から順に表になり、
   * 相手の補充は相手フィールド右上の裏面が1枚ずつ減っていく）。
   * 裏面の間はそのカードを選べない。枚数などのルールは従来どおり。
   */
  if(drawn.length && !G.dealing) queueFlips(side, drawn);
  return drawn;
}
var FLIP_FIRST_MS = 420; /* 裏面が並んでから1枚目が表になるまでの間隔 */
var FLIP_MS = 330;       /* 1枚表になってから次の1枚までの間隔 */
function queueFlips(side, drawn){
  if(side===G.player){
    /* 手札での並び（左から）の順にめくる */
    var ids = drawn.slice().sort(function(a,b){
      return side.hand.indexOf(a)-side.hand.indexOf(b);
    }).map(function(c){ return c.id; });
    ids.forEach(function(id){
      if(G.drawBacks.you.indexOf(id)<0) G.drawBacks.you.push(id);
      G.flipQueue.you.push(id);
    });
    startFlipChain("you");
  } else {
    G.drawBacks.cpu += drawn.length;
    G.flipQueue.cpu += drawn.length;
    startFlipChain("cpu");
  }
}
/* 裏面を1枚ずつ表にする。途中で追加の補充が来ても同じ列に並んで順にめくれる */
function startFlipChain(key){
  if(G.flipBusy[key]) return;
  G.flipBusy[key] = true;
  function flipNext(){
    if(key==="you"){
      var id = G.flipQueue.you.shift();
      if(id!==undefined){
        G.drawBacks.you = G.drawBacks.you.filter(function(x){ return x!==id; });
        /* めくれた時刻を残す。再描画時はこの時刻からの経過分だけ
           アニメーションを進めた状態で表示し、最初から再生しない（board.js） */
        if(!G.justDrawn.some(function(x){ return x.id===id; })){
          G.justDrawn.push({id:id, at:Date.now()});
        }
        render();
        var seq=G.seq;
        setTimeout(function(){
          if(G.seq!==seq) return;
          G.justDrawn = G.justDrawn.filter(function(x){ return x.id!==id; });
          var el = document.querySelector('.hand .card[data-id="'+id+'"]');
          if(el){ el.classList.remove("just-drawn"); el.style.animationDelay=""; }
        },1500);
      }
    } else if(G.flipQueue.cpu>0){
      G.flipQueue.cpu--;
      G.drawBacks.cpu = Math.max(0, G.drawBacks.cpu-1);
      render();
    }
    var remains = key==="you" ? G.flipQueue.you.length : G.flipQueue.cpu;
    if(remains>0){ later(flipNext, FLIP_MS); return; }
    G.flipBusy[key] = false;
    if(key==="you" && G.phase==="deal"){
      /* 初期手札が全部表になったら自分のターン開始 */
      G.phase = "player";
      setBanner("あなたのターン","good");
      render();
    }
  }
  later(flipNext, FLIP_FIRST_MS);
}
function removeFromHand(side,card){
  var i = side.hand.indexOf(card); if(i>=0) side.hand.splice(i,1);
  sortHand(side);
}
function clampStats(s){ s.hp=Math.min(60,s.hp); s.mp=Math.max(0,Math.min(40,s.mp)); s.lp=Math.max(0,Math.min(99,s.lp)); }
