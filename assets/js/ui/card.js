/*
 * assets/js/ui/card.js — カード1枚の描画（手札の長方形／フィールドの6:8カード・○攻撃／□防御／◇LP）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
/* 左上の○に入る値：武器は攻撃力、＋は＋値。防具・薬・交換は○なし */
function topLabel(side,card){
  if(card.type==="weapon") return String(weaponPower(side,card));
  if(card.type==="plus") return '+'+card.atk; /* 横一列「+4」。全角＋だと○の中で縦に折れる */
  return '';
}
/* 左下の□に入る値：防御力。魔法はMP消費。薬・交換は□なし */
function bottomLabel(card){
  if(card.type==="weapon"||card.type==="plus"||card.type==="armor") return String(card.def);
  if(card.type==="magic") return '<small>MP</small>'+card.effect.cost;
  return '';
}
/*
 * カード固有の効果だけ（descは生成時点で効果文のみ。属性の防御ルールや
 * ＋カードの使い方などの汎用ルールは遊び方で説明するので出さない。
 * 固有効果がなければ空文字＝何も表示しない）。
 */
function effectText(card){
  return card.desc || "";
}
/* カード画像（今はSAMPLE）と○／□。手札とフィールド左側で同じものを使う。属性・分類の小札は出さない */
function cardArtHTML(card,top,bottom){
  var atkCls = "badge badge-atk"+(card.type==="plus" ? " badge-plus" : "");
  var defCls = "badge badge-def"+(String(bottom).indexOf("buffplus")>=0 ? " badge-wide" : "");
  return '<span class="card-art" aria-hidden="true">'+
    '<span class="art-temple"></span>'+
    '<span class="art-sample">SAMPLE</span>'+
    '</span>'+
    (top ? '<span class="'+atkCls+'">'+top+'</span>' : '')+
    (bottom ? '<span class="'+defCls+'">'+bottom+'</span>' : '');
}
/*
 * mode="hand"：長方形。名前は出さず、画像と○／□だけ（名前・効果は長押し）。
 * mode="field"：縦:横＝6:8。左半分に手札と同じ6:4の画像（○／□つき）、右半分に名称＋説明、右下の◇がLP。
 */
function fillCardEl(el,card,top,bottom,effect,mode){
  if(mode==="field"){
    var desc = effectText(card); /* 固有効果だけ。なければ説明文自体を出さない */
    el.innerHTML =
      '<span class="field-art">'+cardArtHTML(card,top,bottom)+'</span>'+
      '<span class="field-info">'+
        '<span class="cname">'+esc(card.name)+'</span>'+
        (desc ? '<span class="card-desc">'+esc(desc)+'</span>' : '')+
        (card.lp>0 ? '<span class="lp-diamond" title="LP '+card.lp+'"><span>'+card.lp+'</span></span>' : '')+
      '</span>';
  } else {
    el.innerHTML = cardArtHTML(card,top,bottom);
  }
}
/* フィールドに出すカード（使用時点の表示と値を固定する） */
function avatarCard(av){
  return {id:"avatar-"+av.attr, type:"avatar", attr:av.attr, name:av.name, atk:0, def:0, lp:0,
          desc:"毎ターン開始時に相手へ3ダメージ。同属性の攻撃+2。", effect:null};
}
/* 自分のフィールドは、選択中のカード（プレビュー）があればそれを、なければ使ったカードを出す */
