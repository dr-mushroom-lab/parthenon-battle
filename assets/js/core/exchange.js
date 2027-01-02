/*
 * assets/js/core/exchange.js — 授与のカード抽選（プレイヤー/CPU共通）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* 授与：LP分の価値のカードを山札からランダムに（基本は大きいLPのカード優先） */
function grantCards(side, budget){
  var remaining=budget, got=[];
  while(remaining>0 && side.hand.length<20){
    var candidates=G.deck.filter(function(c){return c.lp<=remaining;});
    if(!candidates.length) break;
    var maxLp=Math.max.apply(null,candidates.map(function(c){return c.lp;}));
    var pool=candidates.filter(function(c){return c.lp>=Math.max(1,maxLp-1);});
    var pick=pool[Math.floor(Math.random()*pool.length)];
    G.deck.splice(G.deck.indexOf(pick),1);
    side.hand.push(pick); sortHand(side); got.push(pick); remaining-=pick.lp;
  }
  var spent=budget-remaining;
  side.lp-=spent;
  return {cards:got, spent:spent};
}
