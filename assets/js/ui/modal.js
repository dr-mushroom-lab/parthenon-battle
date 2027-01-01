/*
 * assets/js/ui/modal.js — モーダルの開閉・対戦ログ・遊び方
 * classic script として index.html の順に読み込まれ、全ファイルでグローバルを共有する
 * （ES module ではないので GitHub Pages でもそのまま動く）。
 */
"use strict";

function openModal(html){ document.getElementById("modal").innerHTML=html; document.getElementById("overlay").classList.add("open"); }
function closeModal(){ document.getElementById("overlay").classList.remove("open"); }
function showLog(){
  openModal('<h2>対戦ログ</h2><div class="log">'+
    logEntries.map(function(e){ return '<p class="'+e.cls+'">'+e.html+"</p>"; }).join("")+
    '</div><div class="actions"><button class="btn primary" id="logCloseBtn" type="button">閉じる</button></div>');
  document.getElementById("logCloseBtn").onclick = closeModal;
}
function showRules(isStart){
  openModal(
    '<h2>パルテノン・バトル</h2>'+
    '<p class="lead">CPU戦のみ、カード200枚のプロトタイプだよ。</p>'+
    '<ul class="rules">'+
    '<li>初期値は <b>HP40 / MP20 / LP10</b>、手札7枚（最大20枚）。相手のHPを0にしたら勝ち。</li>'+
    '<li>操作は<b>カードをクリックして選び、自分のフィールドをクリックで使用</b>だよ。選んだカードは自分のフィールドに出て、相手の使ったカードは相手のフィールドに出るよ。防御も武器・＋・防具を選んで自分のフィールドをクリックだよ。使える枚数に上限はなく、複数枚は横に並んで、多いときは少しずつ重なるよ。</li>'+
    '<li>自分のターンに1回行動：<b>攻撃</b>／<b>薬・魔法・交換カードを使う</b>／<b>ドロー</b>（自分のフィールドにカードを置かない状態でフィールドをタップすると1枚引く）。攻撃は<b>攻カード1枚＋＋カード任意枚</b>で、<b>＋カード単体では攻撃できない</b>よ（＋の防御は0）。使ったカードは攻撃・防御・交換も含めて<b>使った枚数だけ補充</b>するよ。手札は増減のたびに<b>図鑑No順に自動で並び替わる</b>よ。</li>'+
    '<li>属性は <b>水→火→木→水</b> の3すくみと <b>光⇔闇</b>。属性攻撃は<b>効果抜群の属性のカードでしか防御できない</b>（火の攻撃は水のカードのみ）。無属性の攻撃はどのカードでも防げる。防御は武器・＋・防具を複数枚使えるよ。攻撃側の<b>攻撃</b>と防御側の<b>防御</b>はフィールドに表示されるよ。</li>'+
    '<li>カードは<b>攻撃・防御・LP</b>を別々に持つよ。<b>枠の色が属性</b>（火＝赤・水＝青・木＝緑・光＝黄・闇＝紫・無＝白）、<b>枠の形が分類</b>（武器＝斜めの角、＋＝逆の斜め角、防具＝下が丸い、薬＝丸い、魔法＝二重枠、交換＝破線）。<b>攻／＋はカード上部、防は下部</b>に出るよ。手札のカードは名前が出ず<b>攻と防の数字だけ</b>だよ（薬・交換は数字なし）。名前と効果は<b>長押し</b>で表示されるよ。</li>'+
    '<li><b>魔法</b>はMPを使って、使っても手札に残るよ。MPの自動回復はないよ。<b>LP（Luck Point）</b>は運の良さで、交換カードでカードとやりとりできるよ。LP連動の武器もあるよ。</li>'+
    '<li>交換カードは5種：<b>変換</b>（HP/MP/LPを1:1変換）／<b>授与</b>（LP分のカードをもらう）／<b>奉納</b>（カードをLPに戻す）／<b>盗む</b>（相手のカードをLPで奪う）／<b>贈る</b>（自分のカードを相手のLPと交換、拒否不可）。</li>'+
    '<li>薬の<b>召喚の札</b>で化身をランダム召喚（火・水・木・光・闇の5体）。毎ターン開始時に相手へ3ダメージ、同属性の攻撃+2、3ターン持続。</li>'+
    '</ul>'+
    '<p class="deckinfo">武器52・＋20・防具52・薬35・交換24・魔法12＝山札195枚＋化身5体＝200枚。属性カードは各15枚×5＝75枚。</p>'+
    '<div class="actions"><button class="btn primary" id="startBtn" type="button">'+(isStart?"対戦スタート":"閉じる")+'</button></div>'
  );
  document.getElementById("startBtn").onclick=function(){
    closeModal();
    if(isStart) newGame();
  };
}
