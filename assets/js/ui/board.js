// パルテノン・バトル — 描画：盤面全体の再描画
"use strict";
function render(){
  spawnDeltas("cpu",G.cpu,"cpuPanel");
  spawnDeltas("player",G.player,"youPanel");
  document.getElementById("cpuStats").innerHTML = statsHTML(G.cpu);
  document.getElementById("youStats").innerHTML = statsHTML(G.player);
  document.getElementById("cpuStatuses").innerHTML = statusesHTML(G.cpu);
  document.getElementById("youStatuses").innerHTML = statusesHTML(G.player);
  var youActive = (G.phase==="player" || G.phase==="defense");
  document.getElementById("cpuZone").className = "zone cpu-zone"+(G.phase==="cpu" ? " active" : (G.over ? "" : " inactive"));
  document.getElementById("youZone").className = "zone you-zone"+(youActive ? " active" : (G.over ? "" : " inactive"));

  hideTooltip();
  var handEl = document.getElementById("hand");
  handEl.className = "hand"+((G.phase==="cpu"||G.phase==="resolve"||G.over) ? " dim" : "");
  handEl.innerHTML = "";
  G.player.hand.forEach(function(card){
    var b = document.createElement("button");
    b.type="button"; b.className="card "+card.type; b.dataset.id=card.id; b.dataset.attr=card.attr;
    b.style.setProperty("--attr", ATTR[card.attr].color);
    b.setAttribute("aria-label", card.name+"（"+ATTR[card.attr].name+"属性・"+TYPE_NAME[card.type]+"）");
    if(G.phase==="defense" && G.pending){
      if(isCombat(card) && card.def>0 && canDefend(card.attr,G.pending.attr)) b.classList.add("eligible");
      else b.classList.add("ineligible");
      if(G.defenseSel[card.id]) b.classList.add("selected");
    } else if(G.selectedId===card.id || G.attackOrder.indexOf(card.id)>=0) b.classList.add("selected");
    if(G.justDrawn.indexOf(card.id)>=0) b.classList.add("just-drawn");
    fillCardEl(b, card, topLabel(G.player,card), bottomLabel(card), "");
    b.addEventListener("click", function(){ onCardClick(card); });
    attachLongPress(b,card);
    handEl.appendChild(b);
  });
  layoutHand();
  renderFields();
}
window.addEventListener("resize", function(){ if(G){ layoutHand(); layoutFields(); } });
