/*
 * assets/js/core/rules.js — 攻撃力の計算・防御可否などのルール判定
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

function weaponPower(side,card,plusCards){
  var p = card.atk + side.atkBuff;
  (plusCards||[]).forEach(function(c){ p += c.atk; });
  if(card.effect && card.effect.kind==="lpscale") p += Math.floor(side.lp/3);
  if(side.avatar && side.avatar.attr===card.attr) p += 2;
  return p;
}
function canDefend(armorAttr, atkAttr){
  if(atkAttr==="none") return true;
  return armorAttr === DEFENSE_FOR[atkAttr];
}
function sideName(side){ return side===G.player ? "あなた" : "相手"; }
function other(side){ return side===G.player ? G.cpu : G.player; }
function isCombat(card){ return card.type==="weapon"||card.type==="plus"||card.type==="armor"; }
