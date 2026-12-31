// パルテノン・バトル — 描画：交換カードのモーダル
"use strict";
function openExchangeModal(card){
  var kind=card.effect.kind;
  if(kind==="convert") return modalConvert(card);
  if(kind==="grant") return modalGrant(card);
  if(kind==="offer") return modalOffer(card);
  if(kind==="steal") return modalSteal(card);
  if(kind==="gift") return modalGift(card);
}
