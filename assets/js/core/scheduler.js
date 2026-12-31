// パルテノン・バトル — 進行補助：遅延実行
"use strict";
function later(fn,ms){
  var seq=G.seq;
  setTimeout(function tick(){
    if(G.seq!==seq) return;
    if(document.getElementById("overlay").classList.contains("open")){ setTimeout(tick,350); return; }
    fn();
  },ms);
}
/* ============ ログ・バナー ============ */
