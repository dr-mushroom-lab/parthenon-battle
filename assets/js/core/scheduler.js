/*
 * assets/js/core/scheduler.js — モーダル表示中は進行を止めるタイマー・相手カードの1枚ずつ表示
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

/*
 * 相手（CPU）がカードを使うときの見せ方（God Field式）：
 * 使うカードをフィールドに1枚ずつ、間隔を空けて表示し、全部出てから
 * 効果・ダメージの適用とターン進行（resolve）を行う。
 * steps は「カードを1枚表示する」処理の配列で、各stepが描画まで行う。
 * firstDelay を渡すと最初の1枚の前にその分だけ間を置く（省略時はすぐ1枚目）。
 * resolve は最後の1枚から REVEAL_MS 後に呼ばれるので、表示が終わるまで
 * ターンは進まない。モーダル表示中と最初からのやり直しは later() が吸収する。
 */
var REVEAL_MS = 700; /* カード1枚を表示してから次の1枚（または効果適用）までの間隔 */
function revealSteps(steps, resolve, firstDelay){
  var i = 0;
  function next(){
    if(i < steps.length){
      steps[i++]();
      later(next, REVEAL_MS);
    } else if(resolve){
      resolve();
    }
  }
  if(firstDelay) later(next, firstDelay);
  else next();
}
