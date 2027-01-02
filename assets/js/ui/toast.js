/*
 * assets/js/ui/toast.js — 使えない操作のときだけ出す注意表示
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* カード以外の文字は最小限：通常の案内は出さず、使えない操作のときだけ短く出す */
var toastTimer = null;
function setBanner(text, cls){
  if(cls !== "danger") return;
  var t = document.getElementById("toast");
  t.textContent = text;
  t.classList.add("show");
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ t.classList.remove("show"); }, 2200);
}
