// パルテノン・バトル — 描画：短い注意表示（トースト／バナー）
"use strict";
var toastTimer = null;
function setBanner(text, cls){
  if(cls !== "danger") return;
  var t = document.getElementById("toast");
  t.textContent = text;
  t.classList.add("show");
  if(toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ t.classList.remove("show"); }, 2200);
}
