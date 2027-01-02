/*
 * assets/js/core/game-over.js — 勝敗判定と結果モーダル
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

function checkOver(){
  if(G.over) return true;
  if(G.cpu.hp<=0 || G.player.hp<=0){
    G.over=true; G.phase="over";
    var win = G.cpu.hp<=0;
    log(win?"<b>あなたの勝ち！</b>":"<b>相手の勝ち…</b>","sys");
    setBanner(win?"勝ち！":"負け…","");
    render();
    var seq=G.seq;
    setTimeout(function(){
      if(G.seq!==seq) return;
      openModal('<div class="result-big">'+(win?"勝ち！":"負け…")+'</div>'+
        '<p class="lead">'+G.turn+'ターンで決着。あなたのHP '+Math.max(0,G.player.hp)+' ／ 相手のHP '+Math.max(0,G.cpu.hp)+'</p>'+
        '<div class="actions"><button class="btn primary" id="againBtn" type="button">もう一戦</button>'+
        '<button class="btn" id="closeBtn" type="button">盤面を見る</button></div>');
      document.getElementById("againBtn").onclick=function(){ closeModal(); newGame(); };
      document.getElementById("closeBtn").onclick=closeModal;
    },700);
    return true;
  }
  return false;
}
