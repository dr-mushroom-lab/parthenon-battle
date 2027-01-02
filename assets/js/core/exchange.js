/*
 * assets/js/core/exchange.js — 授与のカード抽選（プレイヤー/CPU共通）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/*
 * 授与：LP分の価値のカードをテーブルからランダムに（基本は大きいLPのカード優先。
 * テーブルは減らず、同じカードが複数枚出ることもある）。
 * planGrant は抽選だけを行い手札・LPを変えない（CPUがもらうカードを
 * 1枚ずつ表示しながら手札へ入れるため）。handLength は抽選時点の手札枚数で、
 * 手札上限20枚までの分だけ引く。
 */
function planGrant(budget, handLength){
  var remaining=budget, got=[];
  while(remaining>0 && handLength+got.length<20){
    var candidates=CARD_TABLE.filter(function(c){return c.lp<=remaining;});
    if(!candidates.length) break;
    var maxLp=Math.max.apply(null,candidates.map(function(c){return c.lp;}));
    var pool=candidates.filter(function(c){return c.lp>=Math.max(1,maxLp-1);});
    var pick=cloneCard(pool[Math.floor(Math.random()*pool.length)]);
    got.push(pick); remaining-=pick.lp;
  }
  return {cards:got, spent:budget-remaining};
}
function grantCards(side, budget){
  var got = planGrant(budget, side.hand.length);
  got.cards.forEach(function(c){ side.hand.push(c); });
  sortHand(side);
  side.lp -= got.spent;
  return got;
}
