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
  removeFromHand(G.player,card); discard(card);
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
function modalConvert(card){
  var from="lp", to="hp", amount=5;
  function maxAmt(){ var v=G.player[from]; return from==="hp"?Math.max(0,v-1):v; }
  function draw(){
    amount=Math.max(1,Math.min(amount,Math.max(1,maxAmt())));
    function seg(id,val,opts){
      return '<div class="seg" id="'+id+'">'+opts.map(function(o){
        return '<button type="button" data-v="'+o[0]+'" class="'+(val===o[0]?"chosen":"")+'">'+o[1]+"（"+G.player[o[0]]+"）</button>";
      }).join("")+"</div>";
    }
    openModal('<h2>変換の札</h2><p class="lead">HP・MP・LPを1:1で変換するよ。</p>'+
      '<p class="sum">何を出す？</p>'+seg("fromSeg",from,[["hp","HP"],["mp","MP"],["lp","LP"]])+
      '<p class="sum">何に変える？</p>'+seg("toSeg",to,[["hp","HP"],["mp","MP"],["lp","LP"]])+
      '<div class="stepper"><button type="button" id="minus">−</button><div class="num">'+amount+'</div><button type="button" id="plus">＋</button></div>'+
      '<p class="sum" id="convMsg"></p>'+
      '<div class="actions"><button class="btn" id="cancelBtn" type="button">やめる</button>'+
      '<button class="btn primary" id="okBtn" type="button">変換する</button></div>');
    document.querySelectorAll("#fromSeg button").forEach(function(b){ b.onclick=function(){ from=b.dataset.v; if(to===from) to=(from==="hp"?"lp":"hp"); draw(); }; });
    document.querySelectorAll("#toSeg button").forEach(function(b){ b.onclick=function(){ to=b.dataset.v; draw(); }; });
    document.getElementById("minus").onclick=function(){ amount--; draw(); };
    document.getElementById("plus").onclick=function(){ amount++; draw(); };
    document.getElementById("cancelBtn").onclick=closeModal;
    document.getElementById("okBtn").onclick=function(){
      if(from===to){ document.getElementById("convMsg").textContent="同じもの同士は変換できないよ。"; return; }
      if(amount>maxAmt()){ document.getElementById("convMsg").textContent="足りないよ。"; return; }
      G.player[from]-=amount; G.player[to]+=amount; clampStats(G.player);
      log("<b>あなた</b>は「変換の札」で"+from.toUpperCase()+" "+amount+"を"+to.toUpperCase()+"に変換したよ。","you");
      finishExchange(card, from.toUpperCase()+" "+amount+"を"+to.toUpperCase()+"に変換したよ。相手のターン。");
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
      var got=grantCards(G.player,amount);
      if(!got.cards.length){ closeModal(); setBanner("もらえるカードがなかったよ","danger"); render(); return; }
      var names=got.cards.map(function(c){return "「"+esc(c.name)+"」(LP"+c.lp+")";}).join("、");
      log("<b>あなた</b>は「授与の札」でLP"+got.spent+"を使い、"+names+" をもらったよ。","you");
      finishExchange(card,"授与でカード"+got.cards.length+"枚をもらったよ！ 相手のターン。",got.cards.map(function(c){return fieldEntry(c,{side:G.player});}));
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
      offered.forEach(function(c){ removeFromHand(G.player,c); discard(c); gain+=c.lp; });
      G.player.lp+=gain; clampStats(G.player);
      log("<b>あなた</b>は「奉納の札」でカード"+offered.length+"枚を奉納し、LP"+gain+"を得たよ。","you");
      finishExchange(card,"奉納でLP"+gain+"を得たよ。相手のターン。",offered.map(function(c){return fieldEntry(c,{side:G.player});}));
    };
  }
  draw();
}
function modalSteal(card){
  var chosenId=null;
  function draw(){
    openModal('<h2>盗むの札</h2><p class="lead">相手の手札を1枚選んで、そのLP分を相手に払って奪うよ。（今のLP：'+G.player.lp+'）</p>'+
      '<div class="picklist">'+G.cpu.hand.map(function(c){
        return pickRow(c,"LP "+c.lp+" 払う",chosenId===c.id,G.player.lp<c.lp||G.player.hand.length>=20);
      }).join("")+"</div>"+
      '<div class="actions"><button class="btn" id="cancelBtn" type="button">やめる</button>'+
      '<button class="btn primary" id="okBtn" type="button" '+(chosenId?"":"disabled")+'>盗む</button></div>');
    document.querySelectorAll(".pick").forEach(function(b){ b.onclick=function(){ chosenId=+b.dataset.id; draw(); }; });
    document.getElementById("cancelBtn").onclick=closeModal;
    document.getElementById("okBtn").onclick=function(){
      var target=null;
      G.cpu.hand.forEach(function(c){ if(c.id===chosenId) target=c; });
      if(!target || G.player.hand.length>=20) return;
      G.player.lp-=target.lp; G.cpu.lp+=target.lp; clampStats(G.cpu);
      removeFromHand(G.cpu,target); G.player.hand.push(target); sortHand(G.player);
      log("<b>あなた</b>は「盗むの札」で相手の「"+esc(target.name)+"」を奪ったよ（LP"+target.lp+"払った）。","you");
      finishExchange(card,"「"+target.name+"」を盗んだよ！ 相手のターン。",[fieldEntry(target,{side:G.player})]);
    };
  }
  draw();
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
      if(G.cpu.hand.length<20){ G.cpu.hand.push(target); sortHand(G.cpu); } else discard(target);
      log("<b>あなた</b>は「贈るの札」で「"+esc(target.name)+"」を相手に贈り、LP"+pay+"をもらったよ。","you");
      finishExchange(card,"「"+target.name+"」を贈ってLP"+pay+"をもらったよ。相手のターン。",null,[fieldEntry(target,{side:G.player})]);
    };
  }
  draw();
}
