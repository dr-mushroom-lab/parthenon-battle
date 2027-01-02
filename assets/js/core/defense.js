/*
 * assets/js/core/defense.js — CPUとプレイヤーの防御解決
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ 防御 ============ */
function cpuDefend(weapon,power){
  var eligible = G.cpu.hand.filter(function(c){ return isCombat(c) && c.def>0 && canDefend(c.attr,weapon.attr); });
  /* 防具を優先し、武器は攻撃に残したいので後回し */
  eligible.sort(function(a,b){
    var rank = function(c){ return c.type==="armor"?0:1; };
    return (rank(a)-rank(b)) || (a.def-b.def);
  });
  var chosen=[], sum=G.cpu.defBuff;
  for(var i=0;i<eligible.length && sum<power;i++){ chosen.push(eligible[i]); sum+=eligible[i].def; }
  if(sum<power && power-sum>=power) chosen=[]; /* 全く防げないなら温存しない（sumはdefBuffのみのケース） */
  var usedBuff = G.cpu.defBuff; G.cpu.defBuff=0;
  chosen.forEach(function(c){ removeFromHand(G.cpu,c); discard(c); });
  if(chosen.length) drawCards(G.cpu,chosen.length);
  G.fieldCpu = defenseEntries(G.cpu,chosen,usedBuff);
  G.fieldTotals.cpu = chosen.length ? null : {kind:"def",value:sum};
  var dmg = Math.max(0,power-sum);
  G.cpu.hp -= dmg;
  var names = chosen.map(function(c){return "「"+esc(c.name)+"」";}).join("");
  log("相手は"+(chosen.length?names+"で防御（防御力"+sum+"）":"防御できず")+"、"+dmg+"ダメージを受けたよ。","cpu");
  if(dmg>0 && weapon.effect && weapon.effect.kind==="poison"){ G.cpu.poison=3; log("相手は毒になったよ（3ターン）。","you"); }
  setBanner(dmg>0 ? "相手に"+dmg+"ダメージ！（防御力"+sum+"で受け止めた）" : "相手に完全に防がれたよ…", dmg>0?"good":"");
}
function resolvePlayerDefense(){
  var atk = G.pending; if(!atk) return;
  var byId = {};
  G.player.hand.forEach(function(c){ byId[c.id]=c; });
  var chosen = G.defenseOrder.map(function(id){ return byId[id]; }).filter(Boolean);
  var sum = defenseSum();
  var usedBuff = G.player.defBuff;
  G.player.defBuff = 0;
  chosen.forEach(function(c){ removeFromHand(G.player,c); discard(c); });
  if(chosen.length) drawCards(G.player,chosen.length);
  drawCards(G.cpu, atk.usedCount||1); /* CPUの攻撃で使った枚数分を補充 */
  G.fieldYou = defenseEntries(G.player,chosen,usedBuff);
  var dmg = Math.max(0,atk.power-sum);
  G.player.hp -= dmg;
  log("<b>あなた</b>は"+(chosen.length?"防御力"+sum+"で防御":"防御せず")+"、"+dmg+"ダメージを受けたよ。","you");
  if(dmg>0 && atk.poison){ G.player.poison=3; log("あなたは毒になったよ（3ターン）。","cpu"); }
  G.pending=null; G.defenseSel={}; G.defenseOrder=[];
  if(!chosen.length) G.fieldTotals.you={kind:"def",value:sum};
  if(checkOver()){ render(); return; }
  G.phase="resolve"; render(); /* 防御の結果を見せてからフィールドを消す */
  later(startPlayerTurn, 1450);
}
