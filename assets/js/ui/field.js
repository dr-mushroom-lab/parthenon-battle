/*
 * assets/js/ui/field.js — フィールドのカード表示・配置・攻撃/防御の合計
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

function fieldEntry(card,opts){
  opts = opts||{};
  var side = opts.side || G.player;
  return {card:card,
    top: opts.top!==undefined ? opts.top : topLabel(side,card),
    bottom: opts.bottom!==undefined ? opts.bottom : bottomLabel(card),
    effect: opts.effect!==undefined ? opts.effect :
      (card.type==="medicine"||card.type==="exchange" ? effectText(card) : ""),
    totalKind: opts.totalKind||null, totalValue: opts.totalValue||0};
}
/* フィールドでも○と□の両方を表示する（攻撃で使っても□、防御で使っても○） */
function attackEntries(side,main,plusCards){
  var entries=[fieldEntry(main,{side:side,effect:"",
    top:String(weaponPower(side,main)),totalKind:"atk",totalValue:weaponPower(side,main)})];
  (plusCards||[]).forEach(function(c){
    entries.push(fieldEntry(c,{side:side,effect:"",top:'+'+c.atk,totalKind:"atk",totalValue:c.atk}));
  });
  return entries;
}
function defenseEntries(side,cards,buff){
  return cards.map(function(c,i){
    var b = i===0 ? (buff||0) : 0;
    return fieldEntry(c,{side:side,effect:"",
      bottom:String(c.def+b)+(b?'<span class="buffplus">+'+b+'</span>':""),
      totalKind:"def",totalValue:c.def+b});
  });
}
function handCard(side,id){
  for(var i=0;i<side.hand.length;i++) if(side.hand[i].id===id) return side.hand[i];
  return null;
}
function attackSelection(){
  var main = G.attackMainId ? handCard(G.player,G.attackMainId) : null;
  var plus = G.attackPlusIds.map(function(id){ return handCard(G.player,id); }).filter(Boolean);
  var ordered = G.attackOrder.map(function(id){ return handCard(G.player,id); }).filter(Boolean);
  return {main:main, plus:plus, ordered:ordered};
}
function currentFieldEntries(isYou){
  if(isYou){
    if(G.phase==="player"){
      var sel = attackSelection();
      if(sel.ordered.length){
        var entries = sel.ordered.map(function(c){
          return c.type==="plus"
            ? fieldEntry(c,{effect:"",top:'+'+c.atk,totalKind:"atk",totalValue:c.atk})
            : fieldEntry(c,{effect:"",top:String(weaponPower(G.player,c)),totalKind:"atk",totalValue:weaponPower(G.player,c)});
        });
        return {entries:entries, preview:true};
      }
      var single = selectedCard();
      if(single) return {entries:[fieldEntry(single)], preview:true};
    }
    if(G.phase==="defense" && G.defenseOrder.length){
      var chosen = G.defenseOrder.map(function(id){ return handCard(G.player,id); }).filter(Boolean);
      if(chosen.length) return {entries:defenseEntries(G.player,chosen,G.player.defBuff), preview:true};
    }
    return {entries:G.fieldYou, preview:false};
  }
  return {entries:G.fieldCpu, preview:false};
}
function renderFields(){
  renderField("cpuField",false);
  renderField("youField",true);
  updateFieldHint();
}
function renderField(id,isYou){
  var el = document.getElementById(id);
  var cardsEl = el.querySelector(".field-cards");
  var totalEl = el.querySelector(".field-total");
  var data = currentFieldEntries(isYou);
  cardsEl.innerHTML = "";
  data.entries.forEach(function(entry,i){
    var d = document.createElement("div");
    /* fresh は相手が今出した1枚だけに付く出現アニメーション用（描画したら消す） */
    d.className = "card field-card "+entry.card.type+(data.preview?" preview":"")+(entry.fresh?" reveal-in":"");
    entry.fresh = false;
    d.dataset.attr = entry.card.attr;
    d.style.setProperty("--attr", ATTR[entry.card.attr].color);
    d.style.zIndex = i+1; /* 最後に使った（クリックした）カードが一番上 */
    d.setAttribute("aria-label", entry.card.name+"（"+ATTR[entry.card.attr].name+"属性・"+TYPE_NAME[entry.card.type]+(entry.card.lp>0?"・LP"+entry.card.lp:"")+"）");
    fillCardEl(d, entry.card, entry.top, entry.bottom, entry.effect, "field");
    attachLongPress(d, entry.card);
    cardsEl.appendChild(d);
  });
  var kind = null, total = 0;
  data.entries.forEach(function(e){ if(e.totalKind){ kind = e.totalKind; total += e.totalValue; } });
  if(!kind && !data.preview){
    var ov = G.fieldTotals[isYou?"you":"cpu"];
    if(ov){ kind = ov.kind; total = ov.value; }
  }
  if(kind){ totalEl.innerHTML = (kind==="atk"?"攻撃":"防御")+"<b>"+total+"</b>"; totalEl.style.display = "block"; }
  else totalEl.style.display = "none";
  /* 銘板があるときはその幅ぶん右側を空けて並べ、銘板がカードの数字を隠さないようにする */
  var reserve = kind ? totalEl.offsetWidth + 20 : 0;
  layoutFieldEl(el, reserve);
}
/*
 * フィールドのカードは縦:横＝6:8の長方形で、上下幅はフィールドの上下幅の80%。
 * 左半分（幅4）が手札と同じ縦:横＝6:4の画像、右半分（幅4）が名称＋説明。
 * 複数枚は横に並べ、はみ出しそうなときは大きさを変えず少しずつ重ねる（右が上、枚数に上限なし）。
 */
function layoutFieldEl(el, reserve){
  var cards = el.querySelectorAll(".field-card");
  var count = cards.length;
  if(!count) return;
  var W = el.clientWidth, H = el.clientHeight;
  if(W < 10 || H < 10) return;
  var cardH = H*0.8;
  var cardW = cardH*8/6; /* 縦:横＝6:8（左の画像が手札と同じ6:4になる） */
  el.style.setProperty("--cw", cardH+"px"); /* --cwは文字・バッジの基準寸法＝カードの高さ */
  var avail = Math.max(cardW, W-16-(reserve||0));
  var step = 0;
  if(count>1){
    var total = count*cardW+(count-1)*8;
    step = total<=avail ? cardW+8 : (avail-cardW)/(count-1);
  }
  var startX = 8+(avail-(cardW+step*(count-1)))/2; /* 銘板の幅を除いた範囲の中央に置く */
  cards.forEach(function(c,i){
    c.style.width = cardW+"px";
    c.style.height = cardH+"px";
    c.style.left = (startX+i*step)+"px";
  });
}
function layoutFields(){
  ["cpuField","youField"].forEach(function(id){
    var el=document.getElementById(id), totalEl=el.querySelector(".field-total");
    var reserve = totalEl.style.display==="block" ? totalEl.offsetWidth+20 : 0;
    layoutFieldEl(el,reserve);
  });
}
/* 自分のフィールドをクリックして確定できる状態か */
function fieldConfirmState(){
  if(G.over || G.phase==="cpu" || G.phase==="resolve" || G.phase==="over" || G.phase==="deal") return {ok:false, hint:""};
  if(G.phase==="defense"){
    return {ok:true, hint:Object.keys(G.defenseSel).length ? "フィールドをクリックで防御" : "フィールドをクリックで受ける"};
  }
  var sel = attackSelection();
  if(sel.main) return {ok:true, hint:"フィールドをクリックで攻撃（攻撃"+weaponPower(G.player,sel.main,sel.plus)+"）"};
  if(sel.plus.length) return {ok:false, hint:"＋カード単体では攻撃できないよ"};
  var card = selectedCard();
  if(!card) return {ok:true, hint:"フィールドをクリックで1枚ドロー"};
  if(card.type==="armor") return {ok:false, hint:"防具は相手の攻撃のときに使うよ"};
  if(card.type==="magic" && G.player.mp < card.effect.cost) return {ok:false, hint:"MPが足りないよ"};
  return {ok:true, hint:"フィールドをクリックで使用"};
}
function updateFieldHint(){
  var st = fieldConfirmState();
  var hasSel = G.phase==="defense" || G.attackOrder.length>0 || !!G.selectedId;
  document.getElementById("youField").classList.toggle("confirmable", st.ok && hasSel);
}
