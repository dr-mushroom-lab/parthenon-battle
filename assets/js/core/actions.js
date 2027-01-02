/*
 * assets/js/core/actions.js — 攻撃・薬・魔法などカード使用の処理
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ カード使用 ============ */
/* 攻撃は攻カード1枚＋＋カード任意枚。＋単体では攻撃できない */
function playAttack(side, main, plusCards){
  var cls = side===G.player?"you":"cpu";
  plusCards = plusCards||[];
  var power = weaponPower(side,main,plusCards);
  var used = [main].concat(plusCards);
  used.forEach(function(c){ removeFromHand(side,c); discard(c); });
  side.atkBuff = 0;
  var names = used.map(function(c){ return "「"+esc(c.name)+"」"; }).join("");
  log("<b>"+sideName(side)+"</b>の攻撃！"+names+"（"+ATTR[main.attr].name+"属性・攻撃"+power+"）",cls);
  if(side===G.player){
    G.attackMainId=null; G.attackPlusIds=[]; G.attackOrder=[];
    G.fieldYou = attackEntries(side,main,plusCards); G.fieldTotals.you=null;
    cpuDefend(main,power);
    drawCards(side,used.length); /* 使った枚数分を補充 */
    if(checkOver()) return;
    endPlayerTurn();
  } else {
    G.fieldCpu = attackEntries(side,main,plusCards); G.fieldTotals.cpu=null;
    G.fieldYou = []; G.fieldTotals.you=null;
    G.pending = {name:main.name, attr:main.attr, power:power, usedCount:used.length,
                 poison: main.effect && main.effect.kind==="poison"};
    G.defenseSel = {}; G.defenseOrder = []; G.phase="defense";
    setBanner("相手の攻撃！ 攻撃"+power,"");
    render();
  }
}
function playCard(side, card){
  var foe = other(side), cls = side===G.player?"you":"cpu";
  if(card.type==="weapon"){ playAttack(side,card,[]); return; }
  if(card.type==="plus") return; /* ＋単体では使えない */
  if(card.type==="medicine"){
    removeFromHand(side,card); discard(card);
    applyMedicine(side,card);
    var medEntries = [fieldEntry(card,{side:side})];
    if(card.effect.kind==="summon" && side.avatar) medEntries.push(fieldEntry(avatarCard(side.avatar),{side:side,effect:effectText(avatarCard(side.avatar))}));
    if(side===G.player) G.fieldYou = medEntries; else G.fieldCpu = medEntries;
    drawCards(side,1);
    if(checkOver()) return;
    afterAction(side);
    return;
  }
  if(card.type==="magic"){
    if(side.mp < card.effect.cost) return;
    side.mp -= card.effect.cost;
    log("<b>"+sideName(side)+"</b>は魔法「"+esc(card.name)+"」を使ったよ（MP-"+card.effect.cost+"、カードは手札に残る）。",cls);
    applyMagic(side,card);
    if(side===G.player) G.fieldYou = [fieldEntry(card,{side:side})]; else G.fieldCpu = [fieldEntry(card,{side:side})];
    clampStats(side); clampStats(foe);
    if(checkOver()) return;
    afterAction(side);
    return;
  }
}
function afterAction(side){
  G.selectedId = null; G.attackMainId=null; G.attackPlusIds=[]; G.attackOrder=[];
  if(side===G.player) endPlayerTurn();
  else cpuFinishTurn();
}
/* 相手のフィールドに出たカードを見せてから、自分のターンに移る */
function cpuFinishTurn(){
  render();
  later(function(){ if(!G.over) startPlayerTurn(); }, 1500);
}
function applyMedicine(side,card){
  var e = card.effect, cls = side===G.player?"you":"cpu";
  log("<b>"+sideName(side)+"</b>は「"+esc(card.name)+"」を使ったよ。",cls);
  if(e.kind==="heal"){ side.hp+=e.amount; log(sideName(side)+"のHPが"+e.amount+"回復したよ。",cls); }
  else if(e.kind==="mp"){ side.mp+=e.amount; log(sideName(side)+"のMPが"+e.amount+"回復したよ。",cls); }
  else if(e.kind==="lp"){ side.lp+=e.amount; log(sideName(side)+"のLPが"+e.amount+"増えたよ。",cls); }
  else if(e.kind==="cure"){ side.poison=0; side.hp+=e.amount; log(sideName(side)+"の毒が治ってHPが"+e.amount+"回復したよ。",cls); }
  else if(e.kind==="atkBuff"){ side.atkBuff+=e.amount; log(sideName(side)+"の次の攻撃力+"+e.amount+"。",cls); }
  else if(e.kind==="defBuff"){ side.defBuff+=e.amount; log(sideName(side)+"の次の防御力+"+e.amount+"。",cls); }
  else if(e.kind==="fate"){
    var spend = Math.min(5,side.lp); side.lp-=spend; side.atkBuff+=spend*2;
    log(sideName(side)+"はLPを"+spend+"消費して、次の攻撃力+"+(spend*2)+"。",cls);
  }
  else if(e.kind==="summon"){
    var av = AVATARS[Math.floor(Math.random()*AVATARS.length)];
    side.avatar = {attr:av.attr, name:av.name, turns:3};
    log("<b>"+sideName(side)+"</b>は「"+esc(av.name)+"」を召喚したよ！ 毎ターン開始時に相手へ3ダメージ、同属性の攻撃+2（3ターン）。","sys");
    setBanner(sideName(side)+"が「"+av.name+"」を召喚したよ！","good");
  }
  clampStats(side);
}
function applyMagic(side,card){
  var e = card.effect, foe = other(side), cls = side===G.player?"you":"cpu";
  if(e.kind==="dmg"){ foe.hp-=e.amount; log(sideName(foe)+"に"+e.amount+"ダメージ（防げない）。",cls); }
  else if(e.kind==="heal"){ side.hp+=e.amount; log(sideName(side)+"のHPが"+e.amount+"回復したよ。",cls); }
  else if(e.kind==="stealLp"){ var t=Math.min(e.amount,foe.lp); foe.lp-=t; side.lp+=t; log(sideName(side)+"はLPを"+t+"奪ったよ。",cls); }
  else if(e.kind==="drainMp"){ foe.mp=Math.max(0,foe.mp-e.amount); side.mp+=3; log(sideName(foe)+"のMPが"+e.amount+"減って、"+sideName(side)+"のMP+3。",cls); }
  else if(e.kind==="poison"){ foe.poison=3; log(sideName(foe)+"は毒になったよ（3ターン）。",cls); }
  else if(e.kind==="atkBuff"){ side.atkBuff+=e.amount; log(sideName(side)+"の次の攻撃力+"+e.amount+"。",cls); }
  else if(e.kind==="defBuff"){ side.defBuff+=e.amount; log(sideName(side)+"の次の防御力+"+e.amount+"。",cls); }
  else if(e.kind==="lp"){ side.lp+=e.amount; log(sideName(side)+"のLPが"+e.amount+"増えたよ。",cls); }
  else if(e.kind==="draw"){ var d=drawCards(side,e.amount); log(sideName(side)+"はカードを"+d.length+"枚引いたよ。",cls); }
}
