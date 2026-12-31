// パルテノン・バトル — ログ：対戦ログとHTMLエスケープ
"use strict";
var logEntries = [];
function log(html, cls){
  logEntries.unshift({html:html, cls:cls||""});
  if(logEntries.length>60) logEntries.length = 60;
}
function showLog(){
  openModal('<h2>対戦ログ</h2><div class="log">'+
    logEntries.map(function(e){ return '<p class="'+e.cls+'">'+e.html+"</p>"; }).join("")+
    '</div><div class="actions"><button class="btn primary" id="logCloseBtn" type="button">閉じる</button></div>');
  document.getElementById("logCloseBtn").onclick = closeModal;
}
/* カード以外の文字は最小限：通常の案内は出さず、使えない操作のときだけ短く出す */
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }

/* ============ 描画 ============ */
