/*
 * assets/js/ui/board.js — 盤面全体の再描画（状態・手札・フィールド）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* 相手の補充：裏面を補充される枚数ぶん、相手フィールドの右上に重ねて見せる */
function renderDrawBacks(){
  var tray = document.getElementById("cpuDrawBacks");
  if(!tray) return;
  var count = G.drawBacks.cpu;
  tray.innerHTML = "";
  tray.classList.toggle("show", count>0);
  tray.setAttribute("aria-label", count>0 ? "相手に補充されるカード"+count+"枚（裏面）" : "");
  var overlap = count<=3 ? 14 : count<=6 ? 26 : 36;
  for(var i=0;i<count;i++){
    var img = document.createElement("img");
    img.src = "assets/images/card-back.jpg";
    img.alt = "";
    if(i>0) img.style.marginLeft = "-"+overlap+"px";
    tray.appendChild(img);
  }
}
function render(){
  spawnDeltas("cpu",G.cpu,"cpuPanel");
  spawnDeltas("player",G.player,"youPanel");
  document.getElementById("cpuStats").innerHTML = statsHTML(G.cpu);
  document.getElementById("youStats").innerHTML = statsHTML(G.player);
  document.getElementById("cpuStatuses").innerHTML = statusesHTML(G.cpu);
  document.getElementById("youStatuses").innerHTML = statusesHTML(G.player);
  var youActive = (G.phase==="player" || G.phase==="defense" || G.phase==="deal");
  document.getElementById("cpuZone").className = "zone cpu-zone"+(G.phase==="cpu" ? " active" : (G.over ? "" : " inactive"));
  document.getElementById("youZone").className = "zone you-zone"+(youActive ? " active" : (G.over ? "" : " inactive"));

  hideTooltip();
  var handEl = document.getElementById("hand");
  handEl.className = "hand"+((G.phase==="cpu"||G.phase==="resolve"||G.over) ? " dim" : "");
  handEl.innerHTML = "";
  G.player.hand.forEach(function(card){
    var b = document.createElement("button");
    b.type="button"; b.dataset.id=card.id; b.dataset.attr=card.attr;
    b.style.setProperty("--attr", ATTR[card.attr].color);
    if(G.drawBacks.you.indexOf(card.id)>=0){
      /* 補充前：裏面で枚数だけ見せ、表になるまで選べない */
      b.className="card card-back";
      b.disabled=true;
      b.setAttribute("aria-label","補充されるカード（裏面）");
      b.innerHTML='<img src="assets/images/card-back.jpg" alt="">';
      handEl.appendChild(b);
      return;
    }
    b.className="card "+card.type;
    b.setAttribute("aria-label", card.name+"（"+ATTR[card.attr].name+"属性・"+TYPE_NAME[card.type]+"・LP"+card.lp+"）");
    if(G.phase==="defense" && G.pending){
      if(isCombat(card) && card.def>0 && canDefend(card.attr,G.pending.attr)) b.classList.add("eligible");
      else b.classList.add("ineligible");
      if(G.defenseSel[card.id]) b.classList.add("selected");
    } else if(G.selectedId===card.id || G.attackOrder.indexOf(card.id)>=0) b.classList.add("selected");
    /* めくりアニメーションは補充で裏から表になる1回だけ。手札は再描画のたびに
       作り直されるので、そのままではターン交代などの再描画で同じカードが
       もう一度最初からめくれてしまう。めくれた時刻からの経過分を負の
       animation-delay にして、再描画されても続きから表示する。 */
    var jd = null;
    for(var ji=0; ji<G.justDrawn.length; ji++){
      if(G.justDrawn[ji].id===card.id){ jd = G.justDrawn[ji]; break; }
    }
    if(jd){
      b.classList.add("just-drawn");
      b.style.animationDelay = (-Math.max(0, Date.now()-jd.at))+"ms";
    }
    fillCardEl(b, card, topLabel(G.player,card), bottomLabel(card), "", "hand");
    b.addEventListener("click", function(){ onCardClick(card); });
    attachLongPress(b,card);
    handEl.appendChild(b);
  });
  layoutHand();
  renderDrawBacks();
  renderFields();
}
window.addEventListener("resize", function(){ if(G){ layoutHand(); layoutFields(); } });
