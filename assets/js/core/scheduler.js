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
 * カードをフィールドに1枚ずつ見せる見せ方（God Field式）：
 * 1枚表示して間隔を空けてから次の1枚を表示し、全部出てから
 * 効果・ダメージの適用とターン進行（resolve）を行う。
 * steps は「カードを1枚表示する」処理の配列で、各stepが描画まで行う。
 * firstDelay を渡すと最初の1枚の前にその分だけ間を置く（省略時はすぐ1枚目）。
 * resolve は最後の1枚の表示間隔が過ぎてから呼ばれるので、表示が終わるまで
 * ターンは進まない。モーダル表示中と最初からのやり直しは later() が吸収する。
 * 間隔は通常 REVEAL_MS。step.waitMs を付けると、その1枚だけ間隔を変えられる
 * （授与でもらったカードのように、初めて見るカードを長く見せるときに使う）。
 */
var REVEAL_MS = 700; /* カード1枚を表示してから次の1枚（または効果適用）までの間隔 */
var GRANT_REVEAL_MS = 1300; /* 授与でもらったカード1枚を見せる間隔（名前・数字・効果を読む時間） */
function revealSteps(steps, resolve, firstDelay){
  var i = 0;
  function next(){
    if(i < steps.length){
      var step = steps[i++];
      step();
      later(next, step.waitMs || REVEAL_MS);
    } else if(resolve){
      resolve();
    }
  }
  if(firstDelay) later(next, firstDelay);
  else next();
}
