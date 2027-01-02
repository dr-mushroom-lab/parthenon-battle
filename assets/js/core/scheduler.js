/*
 * assets/js/core/scheduler.js — モーダル表示中は進行を止めるタイマー
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";


/* モーダル（遊び方・ログ・交換）を開いている間は進行を止める。最初から後は古いタイマーを捨てる */
function later(fn,ms){
  var seq=G.seq;
  setTimeout(function tick(){
    if(G.seq!==seq) return;
    if(document.getElementById("overlay").classList.contains("open")){ setTimeout(tick,350); return; }
    fn();
  },ms);
}
