// パルテノン・バトル — 描画：長押しツールチップ（LP＋効果）
"use strict";
var suppressClickUntil = 0;
function showTooltip(btn,card){
  var tip = document.getElementById("tooltip");
  var eff = effectText(card);
  tip.innerHTML = (card.lp>0 ? "<b>LP "+card.lp+"</b>" : "")+(eff ? (card.lp>0?"｜":"")+esc(eff) : "");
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
/* 攻／＋は上部、防は下部。effect はフィールドに置いたときの効果文1行 */
