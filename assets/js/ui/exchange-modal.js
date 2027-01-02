/*
 * assets/js/ui/exchange-modal.js — 交換カード5種の選択モーダル（プレイヤー用）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ 交換カード（プレイヤー用モーダル） ============ */
function finishExchange(card, bannerText, extras, foeEntries){
  G.fieldYou = [fieldEntry(card,{side:G.player})].concat(extras||[]);
  if(foeEntries) G.fieldCpu = foeEntries;
  removeFromHand(G.player,card);
  drawCards(G.player,1); /* 交換カードを使った枚数分を補充 */
  closeModal();
  if(bannerText) setBanner(bannerText,"good");
  if(checkOver()){ render(); return; }
  endPlayerTurn();
}
function openExchangeModal(card){
  var kind=card.effect.kind;
  if(kind==="convert") return modalConvert(card);
  if(kind==="grant") return modalGrant(card);
  if(kind==="offer") return modalOffer(card);
  if(kind==="steal") return modalSteal(card);
  if(kind==="gift") return modalGift(card);
}
/*
 * 変換：今のHP・MP・LPを横一列に表示し、MP・LPの上下に+10・+1・-1・-10ボタン。
 * MP・LPの増減分はHPに減算・加算される（1:1で合計は不変）。
 * HPが1未満／MP・LPが0未満になる変更と、上限（clampStatsと同じ）を超える変更は
 * ボタンを無効化する。決定で適用、やめるで破棄（カードは消費しない）。
 */
function modalConvert(card){
  var base={hp:G.player.hp, mp:G.player.mp, lp:G.player.lp};
  var draft={hp:base.hp, mp:base.mp, lp:base.lp};
  var CAP={hp:60, mp:40, lp:99};
  function can(stat,delta){
    var v=draft[stat]+delta, hp=draft.hp-delta;
    return v>=0 && v<=CAP[stat] && hp>=1 && hp<=CAP.hp;
  }
  function btn(stat,delta){
    return '<button type="button" class="conv-btn" data-stat="'+stat+'" data-delta="'+delta+'"'+
      (can(stat,delta)?"":" disabled")+">"+(delta>0?"+":"-")+Math.abs(delta)+"</button>";
  }
  function statCell(stat,label){
    var d=draft[stat]-base[stat];
    return '<div class="conv-stat"><span class="conv-label">'+label+'</span>'+
      '<span class="conv-value">'+draft[stat]+"</span>"+
      '<span class="conv-diff'+(d>0?" up":d<0?" down":"")+'">'+(d?(d>0?"+":"-")+Math.abs(d):"")+"</span></div>";
  }
  function draw(){
    var changed = draft.hp!==base.hp || draft.mp!==base.mp || draft.lp!==base.lp;
    openModal('<h2>変換の札</h2><p class="lead">MP・LPを増やすとHPが減り、減らすとHPが増えるよ。</p>'+
      '<div class="convert-grid">'+
        "<span></span>"+btn("mp",10)+btn("lp",10)+
        "<span></span>"+btn("mp",1)+btn("lp",1)+
        statCell("hp","HP")+statCell("mp","MP")+statCell("lp","LP")+
        "<span></span>"+btn("mp",-1)+btn("lp",-1)+
        "<span></span>"+btn("mp",-10)+btn("lp",-10)+
      "</div>"+
      '<div class="actions"><button class="btn" id="cancelBtn" type="button">やめる</button>'+
      '<button class="btn primary" id="okBtn" type="button"'+(changed?"":" disabled")+">決定</button></div>");
    document.querySelectorAll(".conv-btn").forEach(function(b){ b.onclick=function(){
      var stat=b.dataset.stat, delta=+b.dataset.delta;
      if(!can(stat,delta)) return;
      draft[stat]+=delta; draft.hp-=delta; draw();
    };});
    document.getElementById("cancelBtn").onclick=closeModal;
    document.getElementById("okBtn").onclick=function(){
      var parts=[];
      ["mp","lp"].forEach(function(s){
        var d=draft[s]-base[s];
        if(d) parts.push(s.toUpperCase()+(d>0?"+":"-")+Math.abs(d));
      });
      G.player.hp=draft.hp; G.player.mp=draft.mp; G.player.lp=draft.lp; clampStats(G.player);
      log("<b>あなた</b>は「変換の札」で"+parts.join("、")+"に調整したよ（HP "+base.hp+"→"+draft.hp+"）。","you");
      finishExchange(card, parts.join("、")+"（HP "+draft.hp+"）。相手のターン。");
    };
  }
  draw();
}
function modalGrant(card){
  var max=G.player.hand.length>=20 ? 0 : Math.min(G.player.lp,20), amount=Math.min(10,Math.max(1,max));
  function draw(){
    amount=Math.max(1,Math.min(amount,Math.max(1,max)));
    openModal('<h2>授与の札</h2><p class="lead">LPを消費して、そのLP分までの価値のカードをランダムにもらうよ。<br>基本はLPの大きい（強い）カードが来るよ。余ったLPは戻るよ。</p>'+
      '<div class="stepper"><button type="button" id="minus">−</button><div class="num">'+amount+'</div><button type="button" id="plus">＋</button></div>'+
      '<p class="sum">LP '+amount+' 分のカードをもらう（今のLP：'+G.player.lp+'）</p>'+
      '<div class="actions"><button class="btn" id="cancelBtn" type="button">やめる</button>'+
      '<button class="btn primary" id="okBtn" type="button" '+(max<1?"disabled":"")+'>授与を受ける</button></div>');
    document.getElementById("minus").onclick=function(){ amount--; draw(); };
    document.getElementById("plus").onclick=function(){ amount++; draw(); };
    document.getElementById("cancelBtn").onclick=closeModal;
    document.getElementById("okBtn").onclick=function(){
      /*
       * 抽選だけ先に行い、授与の札→もらったカードの順にフィールドへ
       * 1枚ずつ表示する（もらったカードは長く見せてから次へ）。
       * 手札への追加とLPの支払いは、そのカードが表示されるタイミングで
       * 1枚分ずつ適用する。抽選時の手札枚数は従来どおり授与の札を
       * 含めた枚数で数えるので、もらえる枚数とLPの支払いは変わらない。
       * 表示中は phase="resolve" で入力を受け付けず、全部見せてから
       * 補充して相手のターンへ進む。
       */
      var got=planGrant(amount, G.player.hand.length);
      if(!got.cards.length){ closeModal(); setBanner("もらえるカードがなかったよ","danger"); render(); return; }
      closeModal();
      G.phase="resolve";
      G.selectedId=null; G.attackMainId=null; G.attackPlusIds=[]; G.attackOrder=[];
      var grantEntries=[];
      var grantSteps=[function(){
        removeFromHand(G.player,card);
        var entry = fieldEntry(card,{side:G.player});
        entry.fresh = true;
        grantEntries.push(entry);
        G.fieldYou = grantEntries.slice();
        G.fieldTotals.you = null;
        render();
      }].concat(got.cards.map(function(c){
        var step = function(){
          G.player.hand.push(c); sortHand(G.player);
          G.player.lp -= c.lp; /* もらったカードのLP分ずつ減っていく */
          var entry = fieldEntry(c,{side:G.player});
          entry.fresh = true;
          grantEntries.push(entry);
          G.fieldYou = grantEntries.slice();
          render();
        };
        step.waitMs = GRANT_REVEAL_MS;
        return step;
      }));
      revealSteps(grantSteps, function(){
        drawCards(G.player,1); /* 交換カードを使った枚数分を補充 */
        var names=got.cards.map(function(c){return "「"+esc(c.name)+"」(LP"+c.lp+")";}).join("、");
        log("<b>あなた</b>は「授与の札」でLP"+got.spent+"を使い、"+names+" をもらったよ。","you");
        setBanner("授与でカード"+got.cards.length+"枚をもらったよ！ 相手のターン。","good");
        if(checkOver()){ render(); return; }
        endPlayerTurn(); /* フィールドのカードを見せてから相手のターンへ */
      });
    };
  }
  draw();
}
function pickRow(card, right, chosen, disabled){
  var eff = effectText(card);
  return '<button type="button" class="pick'+(chosen?" chosen":"")+'" data-id="'+card.id+'" '+(disabled?"disabled":"")+'>'+
    '<span><b>'+esc(card.name)+'</b>（'+TYPE_NAME[card.type]+"・"+ATTR[card.attr].name+
    (card.type==="weapon"?"・攻"+card.atk+"・防"+card.def:card.type==="plus"?"・＋"+card.atk+"・防0":card.type==="armor"?"・防"+card.def:card.type==="magic"?"・MP"+card.effect.cost:"")+"）"+
    (eff?'<small>'+esc(eff)+'</small>':"")+'</span><span class="right">'+right+"</span></button>";
}
function modalOffer(card){
  var chosen={}, chosenOrder=[];
  function draw(){
    var others=G.player.hand.filter(function(c){return c!==card;});
    var sum=0; others.forEach(function(c){ if(chosen[c.id]) sum+=c.lp; });
    openModal('<h2>奉納の札</h2><p class="lead">手札のカードを奉納すると、そのLP分だけLPが戻るよ。複数選べるよ。</p>'+
      '<div class="picklist">'+others.map(function(c){ return pickRow(c,"LP +"+c.lp,!!chosen[c.id],false); }).join("")+"</div>"+
      '<p class="sum">奉納でLP +'+sum+'</p>'+
      '<div class="actions"><button class="btn" id="cancelBtn" type="button">やめる</button>'+
      '<button class="btn primary" id="okBtn" type="button" '+(sum<1?"disabled":"")+'>奉納する</button></div>');
    document.querySelectorAll(".pick").forEach(function(b){ b.onclick=function(){
      var id=+b.dataset.id;
      if(chosen[id]){ delete chosen[id]; chosenOrder=chosenOrder.filter(function(x){return x!==id;}); }
      else { chosen[id]=true; chosenOrder.push(id); }
      draw();
    };});
    document.getElementById("cancelBtn").onclick=closeModal;
    document.getElementById("okBtn").onclick=function(){
      var byId={}; G.player.hand.forEach(function(c){ byId[c.id]=c; });
      var offered=chosenOrder.map(function(id){ return byId[id]; }).filter(Boolean);
      var gain=0;
      offered.forEach(function(c){ removeFromHand(G.player,c); gain+=c.lp; });
      G.player.lp+=gain; clampStats(G.player);
      log("<b>あなた</b>は「奉納の札」でカード"+offered.length+"枚を奉納し、LP"+gain+"を得たよ。","you");
      finishExchange(card,"奉納でLP"+gain+"を得たよ。相手のターン。",offered.map(function(c){return fieldEntry(c,{side:G.player});}));
    };
  }
  draw();
}
/*
 * 盗む：相手の手札からランダムで1枚を提案し、相手フィールドに表示する。
 * 候補は自分のLPで払えるカード（カードのLP≦自分のLP）で、手札に空きがある場合のみ。
 * 「盗む」でそのLP分を相手に払って自分の手札へ、「盗まない」でキャンセル
 * （盗むの札は消費せず、相手フィールドの表示も元に戻す）。
 * 払えるカードがなければ、その旨を表示してカードは消費しない。
 */
function modalSteal(card){
  var handFull = G.player.hand.length>=20;
  var candidates = handFull ? [] :
    G.cpu.hand.filter(function(c){ return c.lp<=G.player.lp; });
  if(!candidates.length){
    openModal('<h2>盗むの札</h2><p class="lead">'+
      (handFull ? "手札が20枚で、盗めるカードがないよ。"
                : "今のLP（"+G.player.lp+"）で払えるカードが相手の手札になくて、盗めるカードがないよ。")+
      '</p><div class="actions"><button class="btn primary" id="cancelBtn" type="button">やめる</button></div>');
    document.getElementById("cancelBtn").onclick=closeModal;
    return;
  }
  var target=candidates[Math.floor(Math.random()*candidates.length)];
  var prevField=G.fieldCpu, prevTotal=G.fieldTotals.cpu;
  G.fieldCpu=[fieldEntry(target,{side:G.cpu})];
  G.fieldTotals.cpu=null;
  render();
  openModal('<div class="actions"><button class="btn" id="noBtn" type="button">盗まない</button>'+
    '<button class="btn primary" id="yesBtn" type="button">盗む</button></div>');
  document.getElementById("overlay").classList.add("field-choice");
  document.getElementById("modal").classList.add("compact");
  document.getElementById("noBtn").onclick=function(){
    G.fieldCpu=prevField; G.fieldTotals.cpu=prevTotal;
    closeModal(); render();
  };
  document.getElementById("yesBtn").onclick=function(){
    G.player.lp-=target.lp; G.cpu.lp+=target.lp; clampStats(G.cpu);
    removeFromHand(G.cpu,target); G.player.hand.push(target); sortHand(G.player);
    log("<b>あなた</b>は「盗むの札」で相手の「"+esc(target.name)+"」を奪ったよ（LP"+target.lp+"払った）。","you");
    finishExchange(card,"「"+target.name+"」を盗んだよ！ 相手のターン。",[fieldEntry(target,{side:G.player})],[]);
  };
}
function modalGift(card){
  var chosenId=null;
  function draw(){
    var others=G.player.hand.filter(function(c){return c!==card;});
    openModal('<h2>贈るの札</h2><p class="lead">自分のカード1枚を相手に贈って、そのLP分を相手からもらうよ。相手は拒否できないよ。（相手のLP：'+G.cpu.lp+'）</p>'+
      '<div class="picklist">'+others.map(function(c){
        return pickRow(c,"LP +"+Math.min(c.lp,G.cpu.lp),chosenId===c.id,false);
      }).join("")+"</div>"+
      '<div class="actions"><button class="btn" id="cancelBtn" type="button">やめる</button>'+
      '<button class="btn primary" id="okBtn" type="button" '+(chosenId?"":"disabled")+'>贈る</button></div>');
    document.querySelectorAll(".pick").forEach(function(b){ b.onclick=function(){ chosenId=+b.dataset.id; draw(); }; });
    document.getElementById("cancelBtn").onclick=closeModal;
    document.getElementById("okBtn").onclick=function(){
      var target=null;
      G.player.hand.forEach(function(c){ if(c.id===chosenId) target=c; });
      if(!target) return;
      var pay=Math.min(target.lp,G.cpu.lp);
      G.cpu.lp-=pay; G.player.lp+=pay; clampStats(G.player);
      removeFromHand(G.player,target);
      if(G.cpu.hand.length<20){ G.cpu.hand.push(target); sortHand(G.cpu); } /* 相手の手札が20枚なら贈ったカードは消える */
      log("<b>あなた</b>は「贈るの札」で「"+esc(target.name)+"」を相手に贈り、LP"+pay+"をもらったよ。","you");
      finishExchange(card,"「"+target.name+"」を贈ってLP"+pay+"をもらったよ。相手のターン。",null,[fieldEntry(target,{side:G.player})]);
    };
  }
  draw();
}
