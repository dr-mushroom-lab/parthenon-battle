/*
 * assets/js/main.js — 起動（新規対戦＋遊び方表示）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ 起動 ============ */
newGame();
showRules(true);
