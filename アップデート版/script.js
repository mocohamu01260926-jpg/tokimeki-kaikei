/* ============================================================
   会計ときめきメモリーズ  script.js
   小学6年生向け お金の使い方・えらぶ力 学習ノベルゲーム
   ------------------------------------------------------------
   ■ このファイルの構成
     1) 設定定数（キャラ名・スコア増減・エンディング条件）
     2) シナリオデータ（scenarios 配列）：ここを編集すれば内容が変わる
     3) ゲーム状態（state）
     4) DOM取得
     5) 描画・演出関数
     6) ゲーム進行ロジック
   ============================================================ */

/* ============================================================
   1) 設定定数  ※ここをまとめて編集すれば調整できます
   ============================================================ */
const TEACHER_NAME = "小田先生"; // 先生の名前（変更可）

// スコアの増減量（正解 / 惜しい / 不正解）
const SCORE_RULES = {
  correct: { affection: 20, understanding: 25, reaction: 20 },
  partial: { affection: 8,  understanding: 10, reaction: 8  },
  wrong:   { affection: -5, understanding: 3,  reaction: 0  },
};

// エンディング判定の条件（上から順に評価）
const ENDING_RULES = {
  perfect: { affection: 80, accounting: 80 }, // 両方この値以上で最高エンド
  good:    { affection: 50, accounting: 50 }, // どちらかこの値以上でふつうエンド
  // それ以外は再挑戦エンド
};

// タイプライターの速さ（ミリ秒/文字）
const TYPE_SPEED = 34;

/* ============================================================
   2) シナリオデータ
   ------------------------------------------------------------
   各章 = 1オブジェクト。
   lines    : 問題前の会話（先生のセリフ配列）
   question : 黒板や問いとして提示する一文
   choices  : 3択（type は "correct" / "partial" / "wrong"）
     - feedback : 選んだ後の先生のセリフ
     - term     : 用語ミニ解説（不要なら省略可）
     - expression : 選択後の先生の表情
   boardNote: 黒板に書く「今日わかること」メモ
   ============================================================ */
const scenarios = [
  /* ---------- 導入（問題なし） ---------- */
  {
    id: "intro",
    title: "放課後の相談",
    boardNote: "お金は かぎりがある",
    teacherExpression: "smile",
    lines: [
      { speaker: TEACHER_NAME, text: "あら、あなた。こんな時間まで残っているなんて、感心ですわね。", voice: "" },
      { speaker: TEACHER_NAME, text: "ちょうどよかったですわ。あなたに相談したいことがありますの。", voice: "" },
      { speaker: TEACHER_NAME, text: "学校イベントで使うお金、どう選べばよいか悩んでおりますの……。", voice: "" },
      { speaker: TEACHER_NAME, text: "ふふっ、ただの買い物だと思ったら大間違いですわ。\nさあ、放課後の特訓を始めましょう。よろしくて？", voice: "" },
    ],
    // intro には question / choices を入れない（会話だけで次へ）
  },

  /* ---------- 第1章：選ぶ力と限られたお金 ---------- */
  {
    id: "choice_power",
    title: "第1章\nえらぶ力",
    concept: "選ぶ力",
    boardNote: "ぜんぶは 買えない。\n目的に合うものを えらぶ",
    teacherExpression: "thinking",
    lines: [
      { speaker: TEACHER_NAME, text: "クラスイベントのために、使えるお金は3,000円。\n候補はこちらですわ。", voice: "" },
      { speaker: TEACHER_NAME, text: "・<ruby>飾<rt>かざ</rt></ruby>りつけセット…2,000円\n・みんなで使うゲーム道具…2,500円", voice: "" },
      { speaker: TEACHER_NAME, text: "お金がもっとあれば、全部買えるのですけれど……現実はそう甘くありませんわ。\nこういうとき、何を考えるべきかしら？", voice: "" },
    ],
    question: "お金が かぎられているとき、何を考えるべき？",
    choices: [
      {
        text: "全部は買えないので、目的に合うものを選ぶのが大事です",
        type: "correct",
        expression: "blush",
        feedback: "その通りですわ！お金には限りがありますの。\nだからこそ、何のために使うのかを考えて選ぶ力が大切なのですわ。",
        term: { name: "えらぶ力", description: "かぎられたお金や時間の中で、自分にとって大事なものを選ぶ力のこと。" },
      },
      {
        text: "一番目立つものを買えばいいと思います",
        type: "partial",
        expression: "thinking",
        feedback: "目立つものを選ぶのも一つの考えですわ。\nでも、それが本当に目的に合っているかを考える必要がありますの。",
      },
      {
        text: "迷うなら、何も買わない方が安全です",
        type: "wrong",
        expression: "serious",
        feedback: "何も買わないという<ruby>選択<rt>せんたく</rt></ruby>もありますけれど……\n目的を達成するには、限られたお金をどう使うか考えることが大切ですわ。",
      },
    ],
  },

  /* ---------- 第2章：機会費用 ---------- */
  {
    id: "opportunity_cost",
    title: "第2章\n機会費用",
    concept: "機会費用",
    boardNote: "えらぶ = 何かを あきらめる",
    teacherExpression: "thinking",
    lines: [
      { speaker: TEACHER_NAME, text: "3,000円で、どちらかを選ぼうと思っておりますの。", voice: "" },
      { speaker: TEACHER_NAME, text: "・A案…クラス全員で遊べるボードゲーム\n・B案…教室をきれいに<ruby>飾<rt>かざ</rt></ruby>れる<ruby>飾<rt>かざ</rt></ruby>りつけセット", voice: "" },
      { speaker: TEACHER_NAME, text: "ボードゲームを選ぶと、<ruby>飾<rt>かざ</rt></ruby>りつけは買えません。逆もそうですわ。", voice: "" },
      { speaker: TEACHER_NAME, text: "ボードゲームを選ぶとき、ただボードゲームの値段だけ見ればよろしいのかしら？", voice: "" },
    ],
    question: "ボードゲームを選ぶとき、何を考える？",
    choices: [
      {
        text: "選ぶなら、あきらめる<ruby>飾<rt>かざ</rt></ruby>りつけのことも考えた方がいいです",
        type: "correct",
        expression: "surprised",
        feedback: "あら……すばらしいですわ！\n何かを選ぶということは、別の何かをあきらめるということ。\nそのあきらめた一番よいものが、機会費用ですの。",
        term: { name: "機会費用（きかいひよう）", description: "何かを選んだときに、あきらめた一番よいもののこと。" },
      },
      {
        text: "先生が好きな方を選べばいいと思います",
        type: "partial",
        expression: "smile",
        feedback: "先生が好きな方を選ぶのも悪くありませんわ。\nでも、選ばなかったものの価値も考えると、もっと<ruby>賢<rt>かしこ</rt></ruby>い<ruby>選択<rt>せんたく</rt></ruby>になりますの。",
      },
      {
        text: "買うものだけ見ればいいです。買わないものは関係ありません",
        type: "wrong",
        expression: "serious",
        feedback: "買わないものは関係ない、と思いがちですわね。\nでも実は、選ばなかったものにも意味がありますのよ。",
      },
    ],
  },

  /* ---------- 第3章：サンクコスト ---------- */
  {
    id: "sunk_cost",
    title: "第3章\nサンクコスト",
    concept: "サンクコスト",
    boardNote: "もう戻らないお金より\nこれから どうしたいか",
    teacherExpression: "serious",
    lines: [
      { speaker: TEACHER_NAME, text: "イベント用に、古い映像教材を1,000円で借りましたの。", voice: "" },
      { speaker: TEACHER_NAME, text: "でも見てみると、内容が古くて、子どもたちには少しつまらなそうですわ……。", voice: "" },
      { speaker: TEACHER_NAME, text: "別の新しい教材を借りるには、さらに800円かかりますの。", voice: "" },
      { speaker: TEACHER_NAME, text: "もう1,000円払ってしまいましたの。\nだから、つまらなくても最後まで使うべきかしら？", voice: "" },
    ],
    question: "もう払った1,000円、どう考える？",
    choices: [
      {
        text: "もう払った1,000円は戻らないので、これからどうするのがよいかで考えます",
        type: "correct",
        expression: "blush",
        feedback: "その通りですわ！すでに使って戻ってこないお金をサンクコストと言いますの。\n大切なのは“もったいない”だけでなく、“これからどうしたいか”ですわ。",
        term: { name: "サンクコスト", description: "もう使ってしまって、戻ってこないお金や時間のこと。" },
      },
      {
        text: "新しい方が楽しそうなので、理由は考えずに変えればいいです",
        type: "partial",
        expression: "thinking",
        feedback: "新しいものに変えるのは一つの<ruby>選択<rt>せんたく</rt></ruby>ですわ。\nでも、理由を考えずに選ぶのは少し危険ですの。",
      },
      {
        text: "1,000円払ったなら、どんなにつまらなくても最後まで使うべきです",
        type: "wrong",
        expression: "serious",
        feedback: "気持ちはわかりますわ。“払ったから最後まで”と思ってしまいますもの。\nでも、それに引っぱられすぎると、もっとよい<ruby>選択<rt>せんたく</rt></ruby>を<ruby>逃<rt>のが</rt></ruby>しますわ。",
      },
    ],
  },

  /* ---------- 第4章：物の価値は使う期間で変わる ---------- */
  {
    id: "value_over_time",
    title: "第4章\n価値と期間",
    concept: "1年あたりで考える",
    boardNote: "1年あたり・1回あたりで\nくらべてみる",
    teacherExpression: "thinking",
    lines: [
      { speaker: TEACHER_NAME, text: "イベントで使う道具を選んでおりますの。", voice: "" },
      { speaker: TEACHER_NAME, text: "・安い道具…1,500円。1年間使えそう\n・<ruby>丈夫<rt>じょうぶ</rt></ruby>な道具…3,000円。3年間使えそう", voice: "" },
      { speaker: TEACHER_NAME, text: "値段だけ見ると、安い道具の方がお得に見えますわね。", voice: "" },
      { speaker: TEACHER_NAME, text: "本当に安い道具の方がお得かしら？", voice: "" },
    ],
    question: "安い道具と<ruby>丈夫<rt>じょうぶ</rt></ruby>な道具、どう くらべる？",
    choices: [
      {
        text: "長く使えるなら、1年あたりいくらかで考えると比べやすいです",
        type: "correct",
        expression: "good",
        feedback: "まあ……なんて見事な考え方ですの！\n安い道具は1,500円で1年分。丈夫な道具は3,000円で3年分、つまり1年あたり1,000円。\n値段だけでなく、どれくらい使えるかでも変わりますわ。",
        term: { name: "1年あたりで考える", description: "値段を使える年数で割ると、本当のお得さが見えてくる。" },
      },
      {
        text: "高い方が立派そうなので、必ず高い方がいいです",
        type: "partial",
        expression: "smile",
        feedback: "高いものが良いとは限りませんわ。\nでも、長く使えるなら結果的にお得になることもありますの。",
      },
      {
        text: "安い方が必ずお得です。値段だけ見ればいいです",
        type: "wrong",
        expression: "serious",
        feedback: "値段だけ見るのも一つの考えですわ。\nでも、1年しか使えないなら、1年あたりの費用も考えてみてほしいですわ。",
      },
    ],
  },

  /* ---------- 最終問題：総まとめ ---------- */
  {
    id: "final",
    title: "最終問題\n総まとめ",
    concept: "全部を使って考える",
    boardNote: "えらぶ力・機会費用\nサンクコスト・1年あたり",
    teacherExpression: "thinking",
    isFinal: true, // 緊張演出を出すための目印
    lines: [
      { speaker: TEACHER_NAME, text: "さあ、最後の相談ですわ。", voice: "" },
      { speaker: TEACHER_NAME, text: "・去年買った道具があるけれど、使いにくい\n・新しい道具は数年間使えそう", voice: "" },
      { speaker: TEACHER_NAME, text: "ここまで学んだことを全部使って、考えてみてくださいな。", voice: "" },
    ],
    question: "新しい道具に買い替えるべきかどうか、どう考える？",
    choices: [
      {
        text: "去年のお金は戻らないので、これからの使いやすさや使える期間で考えます",
        type: "correct",
        expression: "good",
        feedback: "<ruby>完璧<rt>かんぺき</rt></ruby>ですわ……！先生、思わず胸が高鳴ってしまいましたの。\nあなたはもう、ただの買い物上手ではありませんわ。\n未来を見て選べる人ですわ！",
        term: { name: "まとめ", description: "かぎりあるお金で、あきらめるものと これからを考えて選ぶ。" },
      },
      {
        text: "新しいものはワクワクするので、使う期間は考えなくていいです",
        type: "partial",
        expression: "thinking",
        feedback: "ワクワクは大事ですわ。でも、それだけで決めてしまうと……\n学んだことが、もったいないですわよ？",
      },
      {
        text: "去年買ったのだから、使いにくくても最後まで使うべきです",
        type: "wrong",
        expression: "serious",
        feedback: "それはサンクコストに引っぱられていますわ。\n去年のお金は戻りませんの。これからどうしたいかで考えましょう？",
      },
    ],
  },
];

/* ============================================================
   3) ゲーム状態
   ============================================================ */
const state = {
  currentScenarioIndex: 0,
  currentLineIndex: 0,
  affectionScore: 0,
  accountingScore: 0,
  reactionScore: 0,
  currentExpression: "normal",
  isTyping: false,
  hasSelectedChoice: false,
  gameEnded: false,
  typeTimer: null,
  pendingFullHTML: "",
};

/* ============================================================
   4) DOM取得
   ============================================================ */
const $ = (id) => document.getElementById(id);
const stage = $("stage");
const titleScreen = $("titleScreen");
const gameScreen = $("gameScreen");
const endingScreen = $("endingScreen");
const characterEl = $("character");
const speakerNameEl = $("speakerName");
const dialogueTextEl = $("dialogueText");
const continueHintEl = $("continueHint");
const choicesArea = $("choicesArea");
const termBox = $("termBox");
const termNameEl = $("termName");
const termDescEl = $("termDesc");
const chapterBar = $("chapterBar");
const boardNote = $("boardNote");
const reactionBubble = $("reactionBubble");

/* ============================================================
   4.5) ビジュアル素材（提供画像）の対応づけ
   ------------------------------------------------------------
   ・背景／タイトルは提供素材の画像（CSSで表示）
   ・先生の表情は、ヒロイン素材から切り出した透過PNGを差し替え
   後から画像を増やす場合は FACE_IMAGES のパスを変えるだけ。
   ============================================================ */
// 新デザイン立ち絵（透過PNG）の表情対応づけ
const FACE_IMAGES = {
  normal:    "face_normal.png",    // 困惑・通常
  thinking:  "face_normal.png",
  smile:     "face_smile.png",     // 喜び・笑顔
  good:      "face_smile.png",
  blush:     "face_smile.png",
  proud:     "face_smile.png",
  surprised: "face_surprised.png", // 驚き
  serious:   "face_serious.png",   // 真剣・叱責
};
const ASSET_VER = "5";

function injectArt() {
  const img = $("charFace");
  if (img) {
    setFaceImage(img, state.currentExpression || "normal");
  }
}

function setFaceImage(imgEl, name) {
  if (!imgEl) return;
  const src = (FACE_IMAGES[name] || FACE_IMAGES.normal) + "?v=" + ASSET_VER;
  if (imgEl.getAttribute("src") !== src) imgEl.src = src;
  imgEl.dataset.expression = name;
}

/* ============================================================
   5) 演出・描画関数
   ============================================================ */

// 将来 音声を鳴らす場合のダミー関数（今は未使用）
function playVoice(voicePath) {
  // 現時点では未使用。将来的に音声ファイルを設定した場合に再生する。
  // if (voicePath) { new Audio(voicePath).play(); }
}

// 表情をセット（ゲーム画面の立ち絵SVGの表情グループを切り替える）
const EXPRESSIONS = ["normal","smile","surprised","thinking","serious","blush","proud","good"];
function setExpression(name) {
  if (!EXPRESSIONS.includes(name)) name = "normal";
  state.currentExpression = name;
  setFaceImage($("charFace"), name);
  // 表情に応じた軽いリアクション（はずむ等）
  characterEl.classList.remove("char-bounce");
  void characterEl.offsetWidth;
  characterEl.classList.add("char-bounce");
}

// スコアゲージを更新（0〜100でクランプ表示）
function clamp(v) { return Math.max(0, Math.min(100, v)); }
function updateGauges() {
  $("affectionGauge").style.width = clamp(state.affectionScore) + "%";
  $("accountingGauge").style.width = clamp(state.accountingScore) + "%";
  $("affectionValue").textContent = Math.max(0, state.affectionScore);
  $("accountingValue").textContent = Math.max(0, state.accountingScore);
}

// \n を <br> に変換（innerHTML 用）
function textToHTML(str) {
  return str.replace(/\n/g, "<br>");
}

// HTML文字列を1文字ずつ／<ruby>ブロックごとに分割
function parseTextUnits(html) {
  const units = [];
  let i = 0;
  while (i < html.length) {
    if (html.startsWith("<ruby>", i)) {
      const end = html.indexOf("</ruby>", i);
      if (end !== -1) {
        units.push(html.slice(i, end + 7));
        i = end + 7;
      } else {
        units.push(html[i++]);
      }
    } else if (html.startsWith("<br>", i)) {
      units.push("<br>");
      i += 4;
    } else {
      units.push(html[i++]);
    }
  }
  return units;
}

// タイプライター表示（HTML対応版）
function typeLine(text, onDone) {
  clearInterval(state.typeTimer);
  state.isTyping = true;
  const html = textToHTML(text);
  state.pendingFullHTML = html;
  state.pendingOnDone = onDone || null;
  dialogueTextEl.innerHTML = "";
  continueHintEl.classList.add("hidden");
  const units = parseTextUnits(html);
  let i = 0;
  let accumulated = "";
  state.typeTimer = setInterval(() => {
    accumulated += units[i];
    dialogueTextEl.innerHTML = accumulated;
    i++;
    if (i >= units.length) {
      clearInterval(state.typeTimer);
      state.isTyping = false;
      const cb = state.pendingOnDone;
      state.pendingOnDone = null;
      if (cb) cb();
    }
  }, TYPE_SPEED);
}

// タイプ中のスキップ（全文表示し、完了コールバックも呼ぶ）
function skipTyping() {
  if (!state.isTyping) return;
  clearInterval(state.typeTimer);
  dialogueTextEl.innerHTML = state.pendingFullHTML;
  state.isTyping = false;
  const cb = state.pendingOnDone;
  state.pendingOnDone = null;
  if (cb) cb();
}

/* ---- ハート演出 ---- */
function spawnHearts(count = 10) {
  const layer = $("heartLayer");
  const marks = ["💗","💕","💖","❤️","💞"];
  for (let n = 0; n < count; n++) {
    const h = document.createElement("div");
    h.className = "heart";
    h.textContent = marks[Math.floor(Math.random() * marks.length)];
    h.style.left = (8 + Math.random() * 40) + "%";
    h.style.animationDelay = (Math.random() * 0.5) + "s";
    h.style.fontSize = (22 + Math.random() * 20) + "px";
    layer.appendChild(h);
    setTimeout(() => h.remove(), 2600);
  }
}

/* ---- キラキラ演出 ---- */
function spawnSparkles(count = 12) {
  const layer = $("sparkleLayer");
  const marks = ["✨","⭐","🌟","💫"];
  for (let n = 0; n < count; n++) {
    const s = document.createElement("div");
    s.className = "sparkle";
    s.textContent = marks[Math.floor(Math.random() * marks.length)];
    s.style.left = (Math.random() * 70) + "%";
    s.style.top = (Math.random() * 70) + "%";
    s.style.animationDelay = (Math.random() * 0.4) + "s";
    layer.appendChild(s);
    setTimeout(() => s.remove(), 1400);
  }
}

/* ---- 紙吹雪演出（最高エンド用） ---- */
function spawnConfetti(count = 60) {
  const layer = $("confettiLayer");
  const colors = ["#ff7fb6","#ffcf4a","#8fd0ff","#9be29b","#c79aff","#fff"];
  for (let n = 0; n < count; n++) {
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "%";
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.animationDuration = (2 + Math.random() * 2) + "s";
    c.style.animationDelay = (Math.random() * 1.2) + "s";
    layer.appendChild(c);
    setTimeout(() => c.remove(), 4500);
  }
}

/* ---- ポップ文字（ドキッ等） ---- */
function popText(text) {
  const layer = $("popLayer");
  const el = document.createElement("div");
  el.className = "pop-text";
  el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

/* ---- ピンク発光 ---- */
function flashPink() {
  const f = $("flashLayer");
  f.classList.remove("flash-on");
  void f.offsetWidth; // リフロー
  f.classList.add("flash-on");
}

/* ---- 画面揺れ ---- */
function shakeScreen() {
  stage.classList.remove("shake");
  void stage.offsetWidth;
  stage.classList.add("shake");
}

/* ---- 先生に光の輪 ---- */
function glowCharacter(on) {
  characterEl.classList.toggle("glow-on", on);
}

/* ---- お嬢様リアクション（ゲージに応じた吹き出し） ---- */
function showReactionBubble() {
  const r = clamp(state.reactionScore);
  let msg = "";
  if (r >= 100) msg = "パーフェクトですわ！黒板に特大花丸ですわ！";
  else if (r >= 80) msg = "これは……ときめき不可避ですわ！";
  else if (r >= 60) msg = "先生、少し見直しましたわ。";
  else if (r >= 40) msg = "まあ、なかなかやりますわね。";
  else if (r >= 20) msg = "あら？";
  if (!msg) return;
  reactionBubble.textContent = msg;
  reactionBubble.classList.remove("hidden");
  void reactionBubble.offsetWidth;
  reactionBubble.style.animation = "none";
  void reactionBubble.offsetWidth;
  reactionBubble.style.animation = "bubblePop 0.4s ease";
  setTimeout(() => reactionBubble.classList.add("hidden"), 2200);
}

/* ============================================================
   6) ゲーム進行ロジック
   ============================================================ */

// ゲーム開始
function startGame() {
  // 状態リセット
  state.currentScenarioIndex = 0;
  state.currentLineIndex = 0;
  state.affectionScore = 0;
  state.accountingScore = 0;
  state.reactionScore = 0;
  state.hasSelectedChoice = false;
  state.gameEnded = false;

  titleScreen.classList.add("hidden");
  endingScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  gameScreen.classList.add("fade-in");

  updateGauges();
  loadScenario();
}

// 章をロード
function loadScenario() {
  const sc = scenarios[state.currentScenarioIndex];
  state.currentLineIndex = 0;
  state.hasSelectedChoice = false;

  // 章タイトル・黒板
  chapterBar.textContent = sc.title;
  boardNote.textContent = sc.boardNote || "";

  // フェード演出
  gameScreen.classList.remove("fade-in");
  void gameScreen.offsetWidth;
  gameScreen.classList.add("fade-in");

  // 最終問題なら緊張演出
  if (sc.isFinal) {
    stage.classList.add("tension");
    setTimeout(() => stage.classList.remove("tension"), 1600);
  }

  // 表情・UIリセット
  setExpression(sc.teacherExpression || "normal");
  choicesArea.classList.add("hidden");
  choicesArea.innerHTML = "";
  termBox.classList.add("hidden");
  speakerNameEl.textContent = sc.lines[0] ? sc.lines[0].speaker : TEACHER_NAME;

  showCurrentLine();
}

// 現在のセリフを表示
function showCurrentLine() {
  const sc = scenarios[state.currentScenarioIndex];
  const line = sc.lines[state.currentLineIndex];
  speakerNameEl.textContent = line.speaker;
  playVoice(line.voice);
  typeLine(line.text, () => {
    continueHintEl.classList.remove("hidden");
  });
}

// クリック進行（セリフ送り）
function advance() {
  if (state.gameEnded) return;
  // 選択肢表示中・タイプ中の扱い
  if (state.isTyping) { skipTyping(); return; } // 完了コールバックがヒント/選択肢を出す
  if (state.hasSelectedChoice) return; // 選択待ち or フィードバック中は専用ボタンで進む

  const sc = scenarios[state.currentScenarioIndex];

  // まだセリフが残っている
  if (state.currentLineIndex < sc.lines.length - 1) {
    state.currentLineIndex++;
    showCurrentLine();
    return;
  }

  // セリフが終わった → 問題があれば選択肢、なければ次の章へ
  if (sc.choices && sc.question) {
    showQuestion();
  } else {
    goNextScenario();
  }
}

// 問題＆選択肢を表示
function showQuestion() {
  const sc = scenarios[state.currentScenarioIndex];
  continueHintEl.classList.add("hidden");
  // 問いをセリフ欄に表示
  speakerNameEl.textContent = TEACHER_NAME;
  typeLine(sc.question, () => {
    renderChoices(sc);
  });
}

// 選択肢ボタンを描画
function renderChoices(sc) {
  choicesArea.innerHTML = "";
  // 選択肢の並びをシャッフルして、正解の位置が固定にならないように
  const shuffled = shuffle(sc.choices.slice());
  shuffled.forEach((choice) => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.innerHTML = choice.text;
    btn.addEventListener("click", () => onChoice(choice, btn));
    choicesArea.appendChild(btn);
  });
  choicesArea.classList.remove("hidden");
}

// 配列シャッフル（Fisher–Yates）
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 選択肢が選ばれたとき
function onChoice(choice, btn) {
  if (state.hasSelectedChoice) return;
  state.hasSelectedChoice = true;

  // ボタンを無効化＆選択演出（クリック感はボタンのアニメで表現）
  Array.from(choicesArea.children).forEach((b) => (b.disabled = true));
  btn.classList.add("picked");

  // スコア加算
  const rule = SCORE_RULES[choice.type];
  state.affectionScore += rule.affection;
  state.accountingScore += rule.understanding;
  state.reactionScore = clamp(state.reactionScore + rule.reaction);

  // タイプ別演出
  setExpression(choice.expression || "normal");
  if (choice.type === "correct") {
    flashPink();
    spawnHearts(12);
    spawnSparkles(14);
    glowCharacter(true);
    popText("♡ときめきアップ！");
  } else if (choice.type === "partial") {
    spawnSparkles(5);
    popText("？");
  } else {
    shakeScreen();
    popText("しゅん……");
  }

  updateGauges();
  setTimeout(showReactionBubble, 500);

  // 少し待ってフィードバック表示
  setTimeout(() => {
    choicesArea.classList.add("hidden");
    showFeedback(choice);
  }, 900);
}

// フィードバック＆用語解説
function showFeedback(choice) {
  speakerNameEl.textContent = TEACHER_NAME;
  typeLine(choice.feedback, () => {
    // 用語解説
    if (choice.term) {
      termNameEl.textContent = choice.term.name + "：";
      termDescEl.textContent = choice.term.description;
      termBox.classList.remove("hidden");
    }
    // 次へ進むボタンを作る
    showNextButton();
  });
}

// 「次へ」ボタン（フィードバック後）
function showNextButton() {
  choicesArea.innerHTML = "";
  const isLast = state.currentScenarioIndex >= scenarios.length - 1;
  const btn = document.createElement("button");
  btn.className = "choice-btn next-btn";
  btn.textContent = isLast ? "▶ 結果を見る" : "▶ 次の相談へ";
  btn.addEventListener("click", () => {
    glowCharacter(false);
    goNextScenario();
  });
  choicesArea.appendChild(btn);
  choicesArea.classList.remove("hidden");
}

// 次の章へ
function goNextScenario() {
  termBox.classList.add("hidden");
  choicesArea.classList.add("hidden");
  choicesArea.innerHTML = "";
  state.hasSelectedChoice = false;

  if (state.currentScenarioIndex >= scenarios.length - 1) {
    showEnding();
    return;
  }
  state.currentScenarioIndex++;
  loadScenario();
}

/* ============================================================
   エンディング
   ============================================================ */
function decideEnding() {
  const a = state.affectionScore;
  const ac = state.accountingScore;
  if (a >= ENDING_RULES.perfect.affection && ac >= ENDING_RULES.perfect.accounting) {
    return "perfect";
  }
  if (a >= ENDING_RULES.good.affection || ac >= ENDING_RULES.good.accounting) {
    return "good";
  }
  return "retry";
}

const ENDINGS = {
  perfect: {
    badge: "PERFECT END",
    title: "放課後の会計プリンス／プリンセス",
    expression: "good",
    text:
      "<ruby>完璧<rt>かんぺき</rt></ruby>ですわ……！\n" +
      "先生、正直ここまで見事に答えられるとは思っていませんでしたの。\n" +
      "あなたはもう、ただの小学生ではありませんわ。\n" +
      "限られたお金の中で、未来を見て選べる人ですわ。\n" +
      "先生の心の黒板に、特大の花丸ですわ！",
  },
  good: {
    badge: "GOOD END",
    title: "なかなかやりますわエンド",
    expression: "smile",
    text:
      "ふふっ、なかなかやりますわね。\n" +
      "まだ少し迷うところはありますけれど、考え方はつかめていますわ。\n" +
      "次はもっと上手に選べそうですわね。",
  },
  retry: {
    badge: "TRY AGAIN",
    title: "まだまだ修行中ですわエンド",
    expression: "smile",
    text:
      "まだまだですわね。\n" +
      "でも、落ち込む必要はありませんの。\n" +
      "お金の選び方は、一度で身につくものではありませんわ。\n" +
      "もう一度、先生と放課後の特訓をいたしましょう？",
  },
};

function showEnding() {
  state.gameEnded = true;
  const key = decideEnding();
  const e = ENDINGS[key];

  gameScreen.classList.add("hidden");
  endingScreen.classList.remove("hidden");
  endingScreen.classList.add("fade-in");

  $("endingBadge").textContent = e.badge;
  $("endingTitle").textContent = e.title;
  $("endingText").innerHTML = textToHTML(e.text);
  $("endAffection").textContent = Math.max(0, state.affectionScore);
  $("endAccounting").textContent = Math.max(0, state.accountingScore);

  // 黒板に花丸（最高エンド）
  if (key === "perfect") {
    boardNote.textContent = "💮 特大 花丸 💮";
    spawnConfetti(80);
    spawnHearts(20);
    spawnSparkles(20);
    flashPink();
    popText("じゃじゃーん！");
  } else if (key === "good") {
    spawnHearts(8);
    spawnSparkles(8);
  } else {
    boardNote.textContent = "もう一度 チャレンジ！";
  }
}

/* ============================================================
   イベント登録・初期化
   ============================================================ */
injectArt(); // ← 背景・立ち絵のSVGを描画

$("startBtn").addEventListener("click", startGame);
$("restartBtn").addEventListener("click", startGame);

// 画面クリックでセリフ送り（選択肢ボタン上は除く）
gameScreen.addEventListener("click", (ev) => {
  if (ev.target.closest(".choice-btn")) return; // ボタンは個別処理
  if (ev.target.closest(".choices-area")) return;
  advance();
});

// キーボードでも送れる（Space / Enter）
document.addEventListener("keydown", (ev) => {
  if (gameScreen.classList.contains("hidden")) return;
  if (ev.code === "Space" || ev.code === "Enter") {
    ev.preventDefault();
    advance();
  }
});


