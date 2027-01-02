/*
 * assets/js/core/cpu.js — CPUの行動選択（攻撃・回復・交換など）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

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
/*
 * CPUの交換：まず交換カード自体を1枚表示し、得た・渡したカードも
 * 1枚ずつ続けて表示してから、補充とターン交代を行う。
 * LPや手札の移動は、そのカードが表示されるタイミング（盗む・贈るは
 * 対象カードを見せたあとの確定時）に合わせて適用する。
 */
function cpuUseExchange(exchanges){
  var cpu=G.cpu, you=G.player;
  /* 交換カード自体を表示するstep（entries の先頭に入る） */
  function exchangeStep(card, entries){
    return function(){
      removeFromHand(cpu,card);
      var entry = fieldEntry(card,{side:cpu});
      entry.fresh = true;
      entries.push(entry);
      G.fieldCpu = entries.slice();
      render();
    };
  }
  /* 表示が全部終わったあとの共通処理：補充→ログ・バナー→ターン交代 */
  function finish(logHtml, bannerText, bannerCls){
    return function(){
      drawCards(cpu,1); /* 交換カードを使った分を補充 */
      log(logHtml,"cpu");
      setBanner(bannerText,bannerCls||"");
      cpuFinishTurn();
    };
  }
  for(var i=0;i<exchanges.length;i++){
    var card=exchanges[i], kind=card.effect.kind;
    if(kind==="grant" && cpu.lp>=8){
      var spend=Math.min(10,cpu.lp);
      /* 交換カードを手札から出したあとの枚数で抽選し、表示しながら手札へ入れる */
      var got=planGrant(spend, cpu.hand.length-1);
      var grantEntries=[];
      /* 授与の札自体は通常間隔、もらったカードは1枚ずつ長く見せてから次へ */
      var grantSteps=[exchangeStep(card,grantEntries)].concat(got.cards.map(function(c){
        var step = function(){
          cpu.hand.push(c); sortHand(cpu);
          cpu.lp -= c.lp; /* もらったカードのLP分ずつ減っていく */
          var entry = fieldEntry(c,{side:cpu});
          entry.fresh = true;
          grantEntries.push(entry);
          G.fieldCpu = grantEntries.slice();
          render();
        };
        step.waitMs = GRANT_REVEAL_MS;
        return step;
      }));
      revealSteps(grantSteps, finish(
        "<b>相手</b>は「授与の札」でLP"+got.spent+"をカード"+got.cards.length+"枚に交換したよ。",
        "相手は授与でカードを"+got.cards.length+"枚手に入れたよ。"));
      return true;
    }
    if(kind==="convert" && cpu.hp<=16 && cpu.lp>=5){
      var amt=Math.min(8,cpu.lp);
      var convertEntries=[];
      revealSteps([exchangeStep(card,convertEntries)], function(){
        cpu.lp-=amt; cpu.hp+=amt; clampStats(cpu);
        finish("<b>相手</b>は「変換の札」でLP"+amt+"をHPに変換したよ。",
               "相手はLPをHPに変換したよ。")();
      });
      return true;
    }
    if(kind==="steal" && you.hand.length){
      var target=you.hand.slice().sort(function(a,b){return b.lp-a.lp;})[0];
      if(target && cpu.lp>=target.lp && cpu.hand.length<20){
        var stealEntries=[];
        revealSteps([exchangeStep(card,stealEntries), function(){
          /* 盗む対象のカードを相手フィールドに表示（この時点ではまだ自分の手札にある） */
          var entry = fieldEntry(target,{side:cpu});
          entry.fresh = true;
          stealEntries.push(entry);
          G.fieldCpu = stealEntries.slice();
          render();
        }], function(){
          cpu.lp-=target.lp; you.lp+=target.lp; clampStats(you);
          removeFromHand(you,target); cpu.hand.push(target); sortHand(cpu);
          finish("<b>相手</b>は「盗むの札」であなたの「"+esc(target.name)+"」を奪ったよ（LP"+target.lp+"もらった）。",
                 "相手に「"+target.name+"」を盗まれたよ！","danger")();
        });
        return true;
      }
    }
    if(kind==="gift" && you.lp>=4 && cpu.hand.length>3){
      var give=cpu.hand.filter(function(c){return c!==card;}).sort(function(a,b){return a.lp-b.lp;})[0];
      if(give){
        var pay=Math.min(give.lp,you.lp);
        var giftEntries=[];
        revealSteps([exchangeStep(card,giftEntries), function(){
          /* 贈られるカードを自分のフィールドに表示（この時点ではまだ相手の手札にある） */
          var entry = fieldEntry(give,{side:you});
          entry.fresh = true;
          G.fieldYou = [entry];
          render();
        }], function(){
          you.lp-=pay; cpu.lp+=pay; clampStats(cpu);
          removeFromHand(cpu,give);
          if(you.hand.length<20){ you.hand.push(give); sortHand(you); } /* 自分の手札が20枚なら贈ったカードは消える */
          finish("<b>相手</b>は「贈るの札」で「"+esc(give.name)+"」をあなたに贈り、LP"+pay+"を持っていったよ。",
                 "相手から「"+give.name+"」を贈られてLP"+pay+"取られたよ。","danger")();
        });
        return true;
      }
    }
    if(kind==="offer" && cpu.hand.length>=6){
      var weak=cpu.hand.filter(function(c){return c!==card;}).sort(function(a,b){return a.lp-b.lp;}).slice(0,2);
      if(weak.length){
        var gain=0;
        weak.forEach(function(c){ gain+=c.lp; });
        var offerEntries=[];
        var offerSteps=[exchangeStep(card,offerEntries)].concat(weak.map(function(c){
          return function(){
            removeFromHand(cpu,c);
            cpu.lp += c.lp; clampStats(cpu); /* 奉納したカードのLP分ずつ増えていく */
            var entry = fieldEntry(c,{side:cpu});
            entry.fresh = true;
            offerEntries.push(entry);
            G.fieldCpu = offerEntries.slice();
            render();
          };
        }));
        revealSteps(offerSteps, finish(
          "<b>相手</b>は「奉納の札」でカード"+weak.length+"枚を奉納し、LP"+gain+"を得たよ。",
          "相手は奉納でLP"+gain+"を得たよ。"));
        return true;
      }
    }
  }
  return false;
}
