/*
 * assets/js/core/defense.js — CPUとプレイヤーの防御解決
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ 防御 ============ */
/*
 * CPUの防御：防御カードを相手フィールドに1枚ずつ表示し（防御の合計も
 * 1枚ごとに増えていく）、全部出てからダメージ・毒・補充を適用して
 * done（プレイヤーの補充・勝敗判定・ターン交代）を呼ぶ。
 * 表示中は phase="cpu" にして入力を受け付けない。
 */
function cpuDefend(weapon,power,done){
  var eligible = G.cpu.hand.filter(function(c){ return isCombat(c) && c.def>0 && canDefend(c.attr,weapon.attr); });
  /* 防具を優先し、武器は攻撃に残したいので後回し */
  eligible.sort(function(a,b){
    var rank = function(c){ return c.type==="armor"?0:1; };
    return (rank(a)-rank(b)) || (a.def-b.def);
  });
  var chosen=[], sum=G.cpu.defBuff;
  for(var i=0;i<eligible.length && sum<power;i++){ chosen.push(eligible[i]); sum+=eligible[i].def; }
  if(sum<power && power-sum>=power) chosen=[]; /* 全く防げないなら温存しない（sumはdefBuffのみのケース） */
  var usedBuff = G.cpu.defBuff;
  var entries = defenseEntries(G.cpu,chosen,usedBuff);
  G.phase = "cpu";
  G.fieldCpu = [];
  G.fieldTotals.cpu = null;
  render(); /* まず自分の攻撃カードだけを見せる */
  var steps = entries.map(function(entry,i){
    return function(){
      if(i===0) G.cpu.defBuff = 0; /* 防御バフは1枚目に含めて消費 */
      removeFromHand(G.cpu,chosen[i]);
      entry.fresh = true;
      G.fieldCpu = entries.slice(0,i+1);
      render();
    };
  });
  if(!steps.length){
    /* 防御カードなし：防御力（バフ分だけ／0）の銘板だけ先に見せる */
    steps.push(function(){
      G.cpu.defBuff = 0;
      G.fieldTotals.cpu = {kind:"def",value:sum};
      render();
    });
  }
  revealSteps(steps, function(){
    var dmg = Math.max(0,power-sum);
    G.cpu.hp -= dmg;
    var names = chosen.map(function(c){return "「"+esc(c.name)+"」";}).join("");
    log("相手は"+(chosen.length?names+"で防御（防御力"+sum+"）":"防御できず")+"、"+dmg+"ダメージを受けたよ。","cpu");
    if(dmg>0 && weapon.effect && weapon.effect.kind==="poison"){ G.cpu.poison=3; log("相手は毒になったよ（3ターン）。","you"); }
    setBanner(dmg>0 ? "相手に"+dmg+"ダメージ！（防御力"+sum+"で受け止めた）" : "相手に完全に防がれたよ…", dmg>0?"good":"");
    if(chosen.length) drawCards(G.cpu,chosen.length); /* 使った枚数分を補充（裏面表示） */
    if(done) done();
  }, 650); /* 自分の攻撃カードを見せてから防御の1枚目 */
}
function resolvePlayerDefense(){
  var atk = G.pending; if(!atk) return;
  var byId = {};
  G.player.hand.forEach(function(c){ byId[c.id]=c; });
  var chosen = G.defenseOrder.map(function(id){ return byId[id]; }).filter(Boolean);
  var sum = defenseSum();
  var usedBuff = G.player.defBuff;
  G.player.defBuff = 0;
  chosen.forEach(function(c){ removeFromHand(G.player,c); });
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
