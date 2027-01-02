/*
 * assets/js/ui/tooltip.js — 長押しで出す名前＋LP＋効果のツールチップ（手札では名前を出さないのでここで確認する）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

var suppressClickUntil = 0;
function showTooltip(btn,card){
  var tip = document.getElementById("tooltip");
  var eff = effectText(card);
  tip.innerHTML = "<b>"+esc(card.name)+"</b>（"+ATTR[card.attr].name+"・"+TYPE_NAME[card.type]+"）"+(card.lp>0 ? "｜LP "+card.lp : "")+(eff ? "｜"+esc(eff) : "");
  var r = btn.getBoundingClientRect();
  var x = Math.max(96, Math.min(window.innerWidth-96, r.left+r.width/2));
  tip.style.left = x+"px";
  if(r.top < 84){ tip.style.top = (r.bottom+8)+"px"; tip.style.transform = "translate(-50%,0)"; }
  else { tip.style.top = (r.top-8)+"px"; tip.style.transform = "translate(-50%,-100%)"; }
  tip.classList.add("show");
}
function hideTooltip(){ document.getElementById("tooltip").classList.remove("show"); }
function attachLongPress(btn,card){
  var timer = null, fired = false;
  function clear(){ if(timer){ clearTimeout(timer); timer=null; } }
  btn.addEventListener("pointerdown", function(e){
    if(e.button !== undefined && e.button > 0) return;
    fired = false; clear();
    timer = setTimeout(function(){ fired = true; showTooltip(btn,card); }, 380);
  });
  function end(){
    clear(); hideTooltip();
    if(fired) suppressClickUntil = Date.now()+600;
    fired = false;
  }
  btn.addEventListener("pointerup", end);
  btn.addEventListener("pointercancel", end);
  btn.addEventListener("pointerleave", end);
  btn.addEventListener("contextmenu", function(e){ e.preventDefault(); });
}
