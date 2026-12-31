// パルテノン・バトル — CPU：CPUのターンと行動
"use strict";
function cpuTurn(){
  if(G.over) return;
  clearFields(); /* 攻撃ターン終了時にフィールド表示を消去 */
  if(!turnStartEffects(G.cpu)){ render(); return; }
  render();
  later(cpuAct, 550);
}
function cpuAct(){
  if(G.over) return;
  var cpu=G.cpu, you=G.player;
  var weapons = cpu.hand.filter(function(c){return c.type==="weapon";});
  var heals = cpu.hand.filter(function(c){return c.type==="medicine"&&c.effect.kind==="heal";});
  var cures = cpu.hand.filter(function(c){return c.type==="medicine"&&c.effect.kind==="cure";});
  var summons = cpu.hand.filter(function(c){return c.type==="medicine"&&c.effect.kind==="summon";});
  var magics = cpu.hand.filter(function(c){return c.type==="magic"&&cpu.mp>=c.effect.cost;});
  var exchanges = cpu.hand.filter(function(c){return c.type==="exchange";});

  if(cpu.poison>0 && cures.length){ playCard(cpu,cures[0]); return; }
  if(cpu.hp<=14 && heals.length){
    heals.sort(function(a,b){return b.effect.amount-a.effect.amount;});
    playCard(cpu,heals[0]); return;
  }
  var dmgMagic = magics.filter(function(c){return c.effect.kind==="dmg";});
  if(dmgMagic.length && you.hp<=10){ playCard(cpu,dmgMagic[0]); return; }
  if(summons.length && !cpu.avatar && Math.random()<0.7){ playCard(cpu,summons[0]); return; }
  if(weapons.length){
    /* あなたの防御可能量を見て、実ダメージが最大の攻カードを選ぶ。＋は必要な分だけ添える */
    var plusCards = cpu.hand.filter(function(c){return c.type==="plus";})
      .sort(function(a,b){ return a.atk-b.atk; });
    var best=null,bestPlus=[],bestScore=-1;
    weapons.forEach(function(w){
      var def=you.defBuff;
      you.hand.forEach(function(c){ if(isCombat(c)&&canDefend(c.attr,w.attr)) def+=c.def; });
      var chosenPlus=[], p=weaponPower(cpu,w);
      for(var i=0;i<plusCards.length && p<=def && p<you.hp;i++){
        chosenPlus.push(plusCards[i]); p+=plusCards[i].atk;
      }
      var score=Math.max(0,p-def)+p*0.15+(w.effect&&w.effect.kind==="poison"?1.5:0);
      if(score>bestScore){bestScore=score;best=w;bestPlus=chosenPlus;}
    });
    playAttack(cpu,best,bestPlus); return;
  }
  if(dmgMagic.length){ playCard(cpu,dmgMagic[0]); return; }
  if(exchanges.length && cpuUseExchange(exchanges)) return;
  var drawn=drawCards(cpu,1);
  G.fieldCpu = [];
  log("<b>相手</b>はドローして "+drawn.length+" 枚引いたよ。","cpu");
  setBanner("相手はドローしたよ。","");
  cpuFinishTurn();
}
function cpuUseExchange(exchanges){
  var cpu=G.cpu, you=G.player;
  for(var i=0;i<exchanges.length;i++){
    var card=exchanges[i], kind=card.effect.kind;
    if(kind==="grant" && cpu.lp>=8){
      removeFromHand(cpu,card); discard(card);
      var spend=Math.min(10,cpu.lp);
      var got=grantCards(cpu,spend);
      G.fieldCpu=[fieldEntry(card,{side:cpu})].concat(got.cards.map(function(c){return fieldEntry(c,{side:cpu});}));
      drawCards(cpu,1);
      log("<b>相手</b>は「授与の札」でLP"+got.spent+"をカード"+got.cards.length+"枚に交換したよ。","cpu");
      setBanner("相手は授与でカードを"+got.cards.length+"枚手に入れたよ。","");
      cpuFinishTurn(); return true;
    }
    if(kind==="convert" && cpu.hp<=16 && cpu.lp>=5){
      removeFromHand(cpu,card); discard(card);
      var amt=Math.min(8,cpu.lp); cpu.lp-=amt; cpu.hp+=amt; clampStats(cpu);
      G.fieldCpu=[fieldEntry(card,{side:cpu})];
      drawCards(cpu,1);
      log("<b>相手</b>は「変換の札」でLP"+amt+"をHPに変換したよ。","cpu");
      setBanner("相手はLPをHPに変換したよ。","");
      cpuFinishTurn(); return true;
    }
    if(kind==="steal" && you.hand.length){
      var target=you.hand.slice().sort(function(a,b){return b.lp-a.lp;})[0];
      if(target && cpu.lp>=target.lp && cpu.hand.length<20){
        removeFromHand(cpu,card); discard(card);
        cpu.lp-=target.lp; you.lp+=target.lp; clampStats(you);
        removeFromHand(you,target); cpu.hand.push(target); sortHand(cpu);
        G.fieldCpu=[fieldEntry(card,{side:cpu}),fieldEntry(target,{side:cpu})];
        drawCards(cpu,1);
        log("<b>相手</b>は「盗むの札」であなたの「"+esc(target.name)+"」を奪ったよ（LP"+target.lp+"もらった）。","cpu");
        setBanner("相手に「"+target.name+"」を盗まれたよ！","danger");
        cpuFinishTurn(); return true;
      }
    }
    if(kind==="gift" && you.lp>=4 && cpu.hand.length>3){
      var give=cpu.hand.filter(function(c){return c!==card;}).sort(function(a,b){return a.lp-b.lp;})[0];
      if(give){
        removeFromHand(cpu,card); discard(card);
        var pay=Math.min(give.lp,you.lp); you.lp-=pay; cpu.lp+=pay; clampStats(cpu);
        removeFromHand(cpu,give);
        if(you.hand.length<20){ you.hand.push(give); sortHand(you); } else discard(give);
        G.fieldCpu=[fieldEntry(card,{side:cpu})]; G.fieldYou=[fieldEntry(give,{side:you})];
        drawCards(cpu,1);
        log("<b>相手</b>は「贈るの札」で「"+esc(give.name)+"」をあなたに贈り、LP"+pay+"を持っていったよ。","cpu");
        setBanner("相手から「"+give.name+"」を贈られてLP"+pay+"取られたよ。","danger");
        cpuFinishTurn(); return true;
      }
    }
    if(kind==="offer" && cpu.hand.length>=6){
      var weak=cpu.hand.filter(function(c){return c!==card;}).sort(function(a,b){return a.lp-b.lp;}).slice(0,2);
      if(weak.length){
        removeFromHand(cpu,card); discard(card);
        var gain=0;
        weak.forEach(function(c){ removeFromHand(cpu,c); discard(c); gain+=c.lp; });
        cpu.lp+=gain; clampStats(cpu);
        G.fieldCpu=[fieldEntry(card,{side:cpu})].concat(weak.map(function(c){return fieldEntry(c,{side:cpu});}));
        drawCards(cpu,1);
        log("<b>相手</b>は「奉納の札」でカード"+weak.length+"枚を奉納し、LP"+gain+"を得たよ。","cpu");
        setBanner("相手は奉納でLP"+gain+"を得たよ。","");
        cpuFinishTurn(); return true;
      }
    }
  }
  return false;
}
/* 授与：LP分の価値のカードを山札からランダムに（基本は大きいLPのカード優先） */
