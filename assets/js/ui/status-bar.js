/*
 * assets/js/ui/status-bar.js — HP/MP/LPと状態の表示・増減フロート
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ 描画 ============ */
function statsHTML(s){
  return '<span class="stat hp">HP<b>'+s.hp+'</b></span>'+
         '<span class="stat mp">MP<b>'+s.mp+'</b></span>'+
         '<span class="stat lp">LP<b>'+s.lp+'</b></span>';
}
function statusesHTML(s){
  var out=[];
  if(s.avatar) out.push('<span class="status avatar" title="化身・'+ATTR[s.avatar.attr].name+' 残'+s.avatar.turns+'">化身・'+ATTR[s.avatar.attr].name+' 残'+s.avatar.turns+'</span>');
  if(s.poison>0) out.push('<span class="status poison" title="毒 残'+s.poison+'">毒 残'+s.poison+'</span>');
  if(s.atkBuff>0) out.push('<span class="status">攻+'+s.atkBuff+'</span>');
  if(s.defBuff>0) out.push('<span class="status">防+'+s.defBuff+'</span>');
  return out.join("");
}
var prevStats = {player:null, cpu:null};
function spawnDeltas(key,side,panelId){
  var prev = prevStats[key];
  if(prev){
    var panel=document.getElementById(panelId);
    [["hp","37%"],["mp","53%"],["lp","68%"]].forEach(function(pair){
      var diff = side[pair[0]]-prev[pair[0]];
      if(!diff) return;
      var d=document.createElement("span");
      d.className="delta "+pair[0]+" "+(diff<0?"down":"up");
      d.textContent=(diff>0?"+":"")+diff;
      d.style.left=pair[1];
      panel.appendChild(d);
      setTimeout(function(){ d.remove(); },2000);
    });
  }
  prevStats[key]={hp:side.hp,mp:side.mp,lp:side.lp};
}
