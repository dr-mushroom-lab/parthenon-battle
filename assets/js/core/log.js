/*
 * assets/js/core/log.js — 対戦ログの記録
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ ログ・バナー ============ */
var logEntries = [];
function log(html, cls){
  logEntries.unshift({html:html, cls:cls||""});
  if(logEntries.length>60) logEntries.length = 60;
}
