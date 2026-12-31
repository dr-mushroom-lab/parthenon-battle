// パルテノン・バトル — 描画：カードの表示
"use strict";
function topLabel(side,card){
  if(card.type==="weapon") return '<small>攻</small>'+weaponPower(side,card);
  if(card.type==="plus") return '＋'+card.atk;
  return '';
}
function bottomLabel(card){
  if(card.type==="weapon"||card.type==="plus"||card.type==="armor") return '<small>防</small>'+card.def;
  if(card.type==="magic") return '<small>MP</small>'+card.effect.cost;
  return '';
}
function isCombat(card){ return card.type==="weapon"||card.type==="plus"||card.type==="armor"; }
/* 長押しで出す効果の一行（属性の説明は入れない。遊び方で説明する） */
function effectText(card){
  if(card.type==="weapon"){
    if(card.effect && card.effect.kind==="poison") return "当たると相手を毒にする";
    if(card.effect && card.effect.kind==="lpscale") return "攻撃力に自分のLP÷3を加える";
    return "";
  }
  if(card.type==="armor") return "";
  if(card.type==="plus") return "攻カードと一緒に使って攻撃力+"+card.atk+"。単体では攻撃できない。";
  var first = String(card.desc||"").split("。")[0];
  return first ? first+"。" : "";
}
function fillCardEl(el,card,top,bottom,effect){
  el.innerHTML =
    '<span class="attr-bg" aria-hidden="true">'+ATTR[card.attr].name+'</span>'+
    '<span class="power power-top'+(card.type==="plus"?" plus":"")+'">'+(top||"")+'</span>'+
    '<span class="meta"><span class="attr">'+ATTR[card.attr].name+'</span>'+
    '<span class="type">'+TYPE_NAME[card.type]+'</span></span>'+
    '<span class="cname">'+esc(card.name)+'</span>'+
    '<span class="card-effect">'+esc(effect||"")+'</span>'+
    '<span class="power power-bottom">'+(bottom||"")+'</span>';
}
/* フィールドに出すカード（使用時点の表示と値を固定する） */
function avatarCard(av){
  return {id:"avatar-"+av.attr, type:"avatar", attr:av.attr, name:av.name, atk:0, def:0, lp:0,
          desc:"毎ターン開始時に相手へ3ダメージ。同属性の攻撃+2。", effect:null};
}
/* 自分のフィールドは、選択中のカード（プレビュー）があればそれを、なければ使ったカードを出す */
function handCard(side,id){
  for(var i=0;i<side.hand.length;i++) if(side.hand[i].id===id) return side.hand[i];
  return null;
}
