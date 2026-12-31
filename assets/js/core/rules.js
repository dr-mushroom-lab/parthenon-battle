// パルテノン・バトル — ルール：攻撃力・防御可否の判定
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
