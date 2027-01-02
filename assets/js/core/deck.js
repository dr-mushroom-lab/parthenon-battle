/*
 * assets/js/core/deck.js — カードテーブル生成（引ける195枚＋化身5体＝全200枚）
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

var uid = 0;
/* カードは攻撃・防御・LPを別々のパラメータで持つ（＋カードは防御0） */
function mk(type, attr, name, atk, def, lp, desc, effect){
  return {id:++uid, type:type, attr:attr, name:name, atk:atk||0, def:def||0, lp:lp, desc:desc, effect:effect||null};
}
function lpOf(power){ return Math.max(1, Math.min(10, Math.round(power*0.72))); }

/* ============ カードテーブル（仮カード・全200枚） ============
   山札・捨て札はない。引けるカードは固定のテーブル195枚
   （武器52（属性30+無22）/ ＋20（属性10+無10）/ 防具52（属性35+無17）/ 薬35 / 交換24 / 魔法12）。
   属性カードは 15枚×5属性 = 75枚（武器6+＋2+防具7）。
   化身5体はテーブルに入れず、召喚の札でランダムに呼び出す（195+5=200枚）。
   引くたびにテーブルからランダムに1枚選び、新しいカードとして複製するので、
   テーブルは減らず、同じカードが複数枚出ることもある。 */
function buildCardTable(){
  var table = [];
  var attrs = ["fire","water","wood","light","dark"];
  var wPre = {fire:["炎","灼熱","火焔","紅蓮"], water:["水流","蒼波","清流","氷結"],
              wood:["若木","大樹","蔓","森羅"], light:["日輪","聖光","暁","天照"],
              dark:["月影","宵闇","冥府","影縫い"]};
  var wSuf = ["の太刀","の弓","の槍","の剣","の槌","の爪","の矢","の刃"];
  var wPow = [4,5,6,7,8,9];
  var wDef = [1,1,2,2,3,3];
  attrs.forEach(function(a){
    for(var i=0;i<6;i++){
      /* descはカード固有の効果だけ。属性の防御ルール等は遊び方で説明するので入れない */
      var p = wPow[i], tag = null, desc = "";
      if(i===4){ tag="poison"; desc = "当たると相手を毒にする。"; }
      if(i===5){ tag="lpscale"; desc = "攻撃力に自分のLP÷3（切り捨て）を加える。"; }
      table.push(mk("weapon", a, wPre[a][i%4]+wSuf[i], p, wDef[i], lpOf(p), desc, tag?{kind:tag}:null));
    }
    [4,6].forEach(function(v,i){
      table.push(mk("plus", a, wPre[a][i]+(i?"の追撃":"の加護"), v, 0, lpOf(v+1), "", null));
    });
  });
  var nwName = ["破魔の弓","神楽の剣","注連縄の槍","御幣の刃","鈴の槌","木刀","竹槍","石斧","鉄扇","薙刀","小太刀","長巻","手裏剣","鎖鎌","棍棒","投石"];
  var nwPow = [3,4,5,5,6,6,7,7,8,8,9,9,10,10,11,12];
  var nwCount = 0;
  for(var r=0;r<2 && nwCount<22;r++) for(var j=0;j<16 && nwCount<22;j++){
    var p2 = nwPow[j], tag2 = null, d2 = "";
    if(r===0 && j===10){ tag2="poison"; d2 = "当たると相手を毒にする。"; }
    if(r===1 && j===5){ tag2="lpscale"; d2 = "攻撃力に自分のLP÷3（切り捨て）を加える。"; }
    table.push(mk("weapon","none", nwName[j]+(r?"・改":""), p2, Math.max(0,Math.round(p2/4)), lpOf(p2), d2, tag2?{kind:tag2}:null));
    nwCount++;
  }
  var npName = ["神楽の追撃","御幣の加護","鈴の追撃","注連縄の加護","破魔の追撃","神棚の加護","御守りの追撃","結界の加護","清めの追撃","運気の加護"];
  [2,3,3,4,4,5,5,6,3,4].forEach(function(v,i){
    table.push(mk("plus","none", npName[i], v, 0, lpOf(v+1), "", null));
  });
  var aPre = {fire:["炎壁","火除け","灼熱"], water:["水壁","清流","蒼波"],
              wood:["木壁","若葉","大樹"], light:["光壁","聖光","日輪"],
              dark:["闇壁","月影","宵闇"]};
  var aSuf = ["の盾","の結界","の鎧","の守り","の札","の大盾","の羽衣"];
  var aPow = [3,4,5,6,7,9,11];
  attrs.forEach(function(a){
    for(var i=0;i<7;i++){
      var p = aPow[i];
      table.push(mk("armor", a, aPre[a][i%3]+aSuf[i], 0, p, lpOf(p), "", null));
    }
  });
  var naName = ["木の盾","革の鎧","鉄の盾","竹の笠","藁の蓑","銅の鏡","石の盾","布の羽織","鉄の鎧","大盾","結界札","守り鈴","注連縄","御守り","板の盾","鎖帷子","神棚の扉"];
  var naPow = [2,3,3,4,4,5,5,5,6,6,7,7,8,8,9,10,11];
  for(var k=0;k<17;k++){
    table.push(mk("armor","none", naName[k], 0, naPow[k], lpOf(naPow[k]), "", null));
  }
  /* 薬 35枚 */
  var meds = [];
  [8,8,10,10,12,12,14,16].forEach(function(v,i){ meds.push(["神水・"+["小","小","中","中","大","大","特","極"][i], {kind:"heal",amount:v}, "HPを"+v+"回復する。", lpOf(v-2)]); });
  [6,6,8,8,10,12].forEach(function(v,i){ meds.push(["霊気の香・"+["小","小","中","中","大","極"][i], {kind:"mp",amount:v}, "MPを"+v+"回復する。", lpOf(v)]); });
  [3,3,4,5,6].forEach(function(v,i){ meds.push(["運気の御守り・"+["小","小","中","大","極"][i], {kind:"lp",amount:v}, "LPが"+v+"増える。", v]); });
  for(var c=0;c<4;c++) meds.push(["清めの塩", {kind:"cure",amount:5}, "毒を治し、HPを5回復する。", 4]);
  [3,4,5,6].forEach(function(v){ meds.push(["力の札・"+v, {kind:"atkBuff",amount:v}, "次の攻撃の攻撃力+"+v+"。", lpOf(v+2)]); });
  [4,5,7].forEach(function(v){ meds.push(["守りの札・"+v, {kind:"defBuff",amount:v}, "次の防御の防御力+"+v+"。", lpOf(v+1)]); });
  meds.push(["運命の札", {kind:"fate"}, "LPを最大5消費し、消費したLP×2だけ次の攻撃力アップ。", 5]);
  for(var s=0;s<4;s++) meds.push(["召喚の札", {kind:"summon"}, "化身をランダムに1体召喚する（3ターン持続）。", 8]);
  meds.forEach(function(m){ table.push(mk("medicine","none",m[0],0,0,m[3],m[2],m[1])); });
  /* 魔法 12枚（使っても手札に残る） */
  var magics = [
    ["神雷",5,{kind:"dmg",amount:7},"相手に7ダメージ（防げない）。"],
    ["神雷・改",7,{kind:"dmg",amount:10},"相手に10ダメージ（防げない）。"],
    ["浄化の光",4,{kind:"heal",amount:10},"HPを10回復する。"],
    ["大浄化",7,{kind:"heal",amount:16},"HPを16回復する。"],
    ["運気吸収",4,{kind:"stealLp",amount:4},"相手のLPを最大4奪う。"],
    ["霊気吸収",3,{kind:"drainMp",amount:5},"相手のMPを5減らし、自分のMP+3。"],
    ["毒霧",4,{kind:"poison"},"相手を毒にする（3ターン、毎ターン2ダメージ）。"],
    ["力の祈祷",3,{kind:"atkBuff",amount:6},"次の攻撃の攻撃力+6。"],
    ["守りの祈祷",3,{kind:"defBuff",amount:8},"次の防御の防御力+8。"],
    ["招福",5,{kind:"lp",amount:6},"LPが6増える。"],
    ["神託",3,{kind:"draw",amount:2},"カードを2枚引く。"],
    ["天罰",9,{kind:"dmg",amount:13},"相手に13ダメージ（防げない）。"]
  ];
  /* MP消費は□に表示するのでdescには入れない */
  magics.forEach(function(m){ table.push(mk("magic","none",m[0],0,0,7,m[3]+" 使っても手札に残る。",{kind:m[2].kind,amount:m[2].amount,cost:m[1]})); });
  /* 交換 24枚 */
  var ex = [
    ["変換",5,{kind:"convert"},"MP・LPを増減し、増減分はHPと相殺する。"],
    ["授与",5,{kind:"grant"},"LPを消費し、そのLP分までの価値のカードをランダムにもらう。"],
    ["奉納",5,{kind:"offer"},"手札のカードを奉納し、そのLP分だけLPが戻る。"],
    ["盗む",4,{kind:"steal"},"相手の手札からランダムに1枚提示され、LPを払って盗むか選べる。"],
    ["贈る",5,{kind:"gift"},"自分のカード1枚を相手に贈り、そのLP分を相手からもらう（拒否不可）。"]
  ];
  ex.forEach(function(e){ for(var i=0;i<e[1];i++) table.push(mk("exchange","none",e[0]+"の札",0,0,3,e[3],e[2])); });
  /* 図鑑No：分類（武器→＋→防具→薬→魔法→交換）→属性（火→水→木→光→闇→無）→数値の小さい順 */
  var typeOrder = {weapon:0, plus:1, armor:2, medicine:3, magic:4, exchange:5};
  var attrOrder = {fire:0, water:1, wood:2, light:3, dark:4, none:5};
  table.slice().sort(function(a,b){
    return (typeOrder[a.type]-typeOrder[b.type]) || (attrOrder[a.attr]-attrOrder[b.attr]) ||
           ((a.atk+a.def)-(b.atk+b.def)) || (a.lp-b.lp) || (a.id-b.id);
  }).forEach(function(c,i){ c.dex = i+1; });
  return table;
}
/* 引けるカードの固定テーブル。対戦をまたいで不変で、引いても減らない */
var CARD_TABLE = buildCardTable();
/* テーブルの1枚を新しいカードとして複製する。同じ種類でも1枚ごとに固有のidを持ち、
   図鑑No（dex）は同じ種類なら同じ。effectも複製して元のテーブルを書き換えない */
function cloneCard(template){
  var card = {};
  Object.keys(template).forEach(function(k){ card[k] = template[k]; });
  card.id = ++uid;
  if(template.effect){
    card.effect = {};
    Object.keys(template.effect).forEach(function(k){ card.effect[k] = template.effect[k]; });
  }
  return card;
}
/* テーブルからランダムに1枚選んで新しいカードとして引く（重複あり） */
function drawFromTable(){
  return cloneCard(CARD_TABLE[Math.floor(Math.random()*CARD_TABLE.length)]);
}
