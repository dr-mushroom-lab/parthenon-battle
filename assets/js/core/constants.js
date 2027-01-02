/*
 * assets/js/core/constants.js — 属性・分類・化身などの基本データ
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

/* ============ 基本データ ============ */
var ATTR = {
  fire:{name:"火",color:"#e4572e"}, water:{name:"水",color:"#3d8bfd"},
  wood:{name:"木",color:"#4caf6d"}, light:{name:"光",color:"#f2c94c"},
  dark:{name:"闇",color:"#9b6dd6"}, none:{name:"無",color:"#9a93ad"}
};
/* 攻撃属性 -> 防御できる防具属性 */
var DEFENSE_FOR = {fire:"water", water:"wood", wood:"fire", light:"dark", dark:"light", none:null};
var TYPE_NAME = {weapon:"武器", plus:"＋", armor:"防具", medicine:"薬", magic:"魔法", exchange:"交換", avatar:"化身"};
var AVATARS = [
  {attr:"fire", name:"火の化身・炎獅子"},
  {attr:"water", name:"水の化身・蒼龍"},
  {attr:"wood", name:"木の化身・大樹神"},
  {attr:"light", name:"光の化身・日輪鳥"},
  {attr:"dark", name:"闇の化身・月影狐"}
];
