// Synergy Checker のデータを作る部分(2026-12-09 に index.html の <script> から写した物。DB を作る道具が使う)。
// ここから先のデータの作り方の直しは、このファイルで行う(ページは DB を読んで表示するだけにする)。
// 写した元: index.html sha256=1c30cdc3e80573c8
// 変えた所: brotli の部品の読み込み(import)を、Node の zlib を使う __importBrotli に置き換えた。
//   詳細を読む所(loadDetailsPoe1・loadDetailsPoe2)が返す物に、DB を作る時に使う物(gemOf・calcUnits・byGe・dt)を足した。
//   2026-12-12(POE2 1.0 に合わせた): PoB の対応表の種類の番号を、PoB の Global.lua で読む(pobSkillTypes)。
//   スキルの種類の Hit・TriggeredByTrap も見る(skillCfg。ページの skillCfg も、Synergy Checker のセッションが同じに直した)。
//   サポートを付けられるかの判定を、ページと同じ形にした(partsWith の by・byMinion と fitsIn。POE2 1.0 の刃噴出のため。ページから写した)。
"use strict";
// 開いた時に、利用者のブラウザが公開データを取ってくる(データはこのファイルに入れない)
const DAT = "https://raw.githubusercontent.com/repoe-fork/dat-export/develop/current/";
// PoB(Path of Building Community)のデータを、RePoE が毎日書き出して公開している物
const POB_DATA = "https://repoe-fork.github.io/pob-data/";
const SOURCES = {
  poe1: {
    gems: "https://repoe-fork.github.io/gems_minimal.json",
    gemsJa: "https://repoe-fork.github.io/Japanese/gems_minimal.json",
    gemsFullJa: "https://repoe-fork.github.io/Japanese/gems.json",   // レベルごとの効果の文(大きいので、詳細を出す時に読む)
    tagsJa: "https://repoe-fork.github.io/Japanese/gem_tags.json",
    tree: "https://raw.githubusercontent.com/grindinggear/skilltree-export/master/data.json",
    grantedEffects: DAT + "poe/heuristics/csv/GrantedEffects.csv",
    activeSkills: DAT + "poe/heuristics/csv/ActiveSkills.csv",
    skillTypes: DAT + "poe/heuristics/csv/ActiveSkillType.csv",
    ascendancy: DAT + "poe/heuristics/csv/Ascendancy.csv",
    descendancy: DAT + "poe/heuristics/csv/Descendancy.csv",
    // ジェムでないスキルの効果の数値の文(数値と文の型は go-pob-data、数値の変換は RePoE)
    valueHandlers: "https://repoe-fork.github.io/stat_value_handlers.json",
    // 数値の欄の名前と書き方(コスト・装備条件など。ゲーム画面の文の表)と、コストの種類の書き方(詳細を出す時に読む)
    clientStrings: DAT + "poe/heuristics/csv/ClientStrings.csv",
    costTypes: DAT + "poe/heuristics/csv/CostTypes.csv",
    // グラフトのスキルの装備条件(詳細を出す時に読む)。グラフトの表と、それが指すジェムの経験値の種類と、スキルレベルごとの必要なレベル
    grafts: DAT + "poe/heuristics/csv/BrequelGrafts.csv",
    skillGems: DAT + "poe/heuristics/csv/SkillGems.csv",
    expTypes: DAT + "poe/heuristics/csv/ItemExperienceTypes.csv",
    graftLevels: DAT + "poe/heuristics/csv/BrequelGraftGrantedSkillLevels.csv",
    // サポートを付けた時の数値の変化: PoB の対応表(どの効果がどの数値を変えるか。メインスキルを選んだ時に読む)
    pobMap: POB_DATA + "poe1/SkillStatMap.json",
    pobSkills: ["sup_str", "sup_dex", "sup_int", "other"].map(n => POB_DATA + "poe1/Skills/" + n + ".json"),
    // 対応表の「スキルの種類の条件」は、PoB が決めた種類の番号。番号の名前は、対応表を書き出した PoB の Version の Global.lua で読む
    // (Version は、PoB のデータの公開ページのタイトルにある)
    pobIndex: POB_DATA + "poe1/index.html",
    pobRepo: "https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding/",
    // サポートが変える数値の行の名前(キャラクター画面の数値の表。例: 投射物スピードモッド)
    panelStats: DAT + "poe/heuristics/csv/CharacterPanelStats.csv",
  },
  poe2: {
    gems: "https://repoe-fork.github.io/poe2/skill_gems.json",
    skills: "https://repoe-fork.github.io/poe2/skills.json",
    // 効果の文の日本語(同じ作りの skills.json の日本語の物)。go-pob-data の日本語の文の型が無い効果に使う(詳細を出す時に読む)。
    // 取得元に無い時は、知らせずに英語の文で補う(loadDetailsPoe2)
    skillsJa: "https://repoe-fork.github.io/poe2/Japanese/skills.json",
    baseItems: DAT + "poe2/heuristics/csv/BaseItemTypes.csv",
    gemTags: DAT + "poe2/heuristics/csv/GemTags.csv",
    passiveSkills: DAT + "poe2/heuristics/csv/PassiveSkills.csv",   // アセンダンシーの点がくれるスキル
    skillGems: DAT + "poe2/heuristics/csv/SkillGems.csv",
    ascendancy: DAT + "poe2/heuristics/csv/Ascendancy.csv",
    activeSkills: DAT + "poe2/heuristics/csv/ActiveSkills.csv",     // スキルの説明の文(詳細を出す時に読む)
    grantedEffects: DAT + "poe2/heuristics/csv/GrantedEffects.csv",
    gemEffects: DAT + "poe2/heuristics/csv/GemEffects.csv",         // サポートの説明の文(詳細を出す時に読む)
    // 効果の数値の文: 日本語の文の型は go-pob-data、数値の変換は RePoE、効果のまとまりの名前はゲームの表
    effectLabels: DAT + "poe2/heuristics/csv/GrantedEffectLabels.csv",
    valueHandlers: "https://repoe-fork.github.io/poe2/stat_value_handlers.json",
    // 数値の欄の名前と書き方、コストの種類の書き方(詳細を出す時に読む)
    clientStrings: DAT + "poe2/heuristics/csv/ClientStrings.csv",
    costTypes: DAT + "poe2/heuristics/csv/CostTypes.csv",
    // 装備条件: ジェムのレベルごとのレベル、スキルの武器(詳細を出す時に読む)
    itemExperience: DAT + "poe2/heuristics/csv/ItemExperiencePerLevel.csv",
    weaponReq: DAT + "poe2/heuristics/csv/ActiveSkillWeaponRequirement.csv",
    wieldable: DAT + "poe2/heuristics/csv/WieldableClasses.csv",
    itemClasses: DAT + "poe2/heuristics/csv/ItemClasses.csv",
    itemClassCategories: DAT + "poe2/heuristics/csv/ItemClassCategories.csv",
    // サポートのカテゴリー(同じカテゴリーのサポートは、1つのスキルに1つだけ付けられる)
    supportGems: DAT + "poe2/heuristics/csv/SupportGems.csv",
    supportFamily: DAT + "poe2/heuristics/csv/SupportGemFamily.csv",
    // 今のゲームで手に入るサポートのうち、エクスペディションのレシピで作る物(ルーンのサポートなど。ティアもリネージュの印も無い)
    expedition: DAT + "poe2/heuristics/csv/Expedition2Recipes.csv",
    // サポートの装備条件のレベルの補い: スキルの一番低いレベルの ActorLevel(詳細を出す時に読む)
    effectsPerLevel: DAT + "poe2/heuristics/csv/GrantedEffectsPerLevel.csv",
    // サポートを付けた時の数値の変化: PoB の対応表(どの効果がどの数値を変えるか。メインスキルを選んだ時に読む)。
    // 対応表の「スキルの種類の条件」は、PoB が決めた種類の番号。番号の名前は、対応表を書き出した PoB の Version の Global.lua で読む
    // (Version は、PoB のデータの公開ページのタイトルにある。POE2 1.0 で、ゲームの表の行の並びと、PoB の番号が合わなくなった。2026-12-12)
    pobMap: POB_DATA + "poe2/SkillStatMap.json",
    pobSkills: ["sup_str", "sup_dex", "sup_int", "other"].map(n => POB_DATA + "poe2/Skills/" + n + ".json"),
    pobIndex: POB_DATA + "poe2/index.html",
    pobRepo: "https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/",
    // サポートが変える数値の行の名前(キャラクター画面の数値の表。例: 投射物スピードモッド)
    panelStats: DAT + "poe2/heuristics/csv/CharacterPanelStats.csv",
  },
  // go-pob-data: 両方のゲームの効果の文の型と、ゲームの表。Version の番号で、どちらのゲームの物かを見分ける
  pob: {
    meta: ["https://data.pob.gg/data/", "https://raw.githubusercontent.com/Vilsol/go-pob-data/main/data/"],     // Version の一覧と、ファイルの一覧
    files: ["https://data.pob.gg/data/", "https://media.githubusercontent.com/media/Vilsol/go-pob-data/main/data/"], // 訳のファイルとゲームの表
    brotli: "https://cdn.jsdelivr.net/gh/google/brotli@v1.2.1/js/decode.min.js",
    // ゲームの Version(RePoE の記録)。go-pob-data の Version の一覧(meta.json)に、まだ載っていないフォルダを使うかを決めるのに読む(下の pobVersion)
    gameVersion: {
      poe1: "https://raw.githubusercontent.com/repoe-fork/repoe-fork.github.io/master/version.txt",
      poe2: "https://raw.githubusercontent.com/repoe-fork/poe2/master/version.txt",
    },
  },
};
// go-pob-data の訳のファイルの並び方の印。並び方が変わると名前も変わるので、その時は読めない形として知らせる
const TR_LAYOUT = "t-c976d1d7";
// スキルの種類 → タグ(POE1 のアセンダンシーのスキルは、ジェムのタグが無いので、種類から決める)。
// 種類の名前とタグの名前が同じ物(例: Projectile → projectile)は、データから自動で結び付ける。ここには名前が違う物だけを書く
const TYPE_TO_TAG = {
  CreatesMinion: "minion", Chains: "chaining", SummonsTotem: "totem", Trapped: "trap", RemoteMined: "mine",
  Triggered: "trigger", Channel: "channelling", AppliesCurse: "curse", RandomElement: "random_element",
};
// フィルターの段(属性・タグの段に入らないタグは、全部「種類」に入れる)
const ELEMENT_TAGS = ["fire", "cold", "lightning", "chaos", "physical"];
const TAG_ROW_TAGS = ["projectile", "area", "melee", "chaining", "duration", "nova", "slam", "strike", "orb", "bow", "crossbow", "critical", "repeatable", "stages", "sustained", "payoff", "conditional"];
const COLOR_NAMES = { r: "赤(力)", g: "緑(器用)", b: "青(知性)", w: "白(その他)" };
// 通常のゲームでは使わない物(PoE Royale 用のジェム、内部の名前に Playtest が付いたプレイテスト用のジェム、名前に DNT・UNUSED が付いた開発用のジェム)
const isUnused = (id, name) => /Royale$/i.test(id) || /Playtest/i.test(id) || /\bDNT\b|UNUSED/i.test(name || "");
// 開発用の印が、名前ではなく説明の文に付いている物(例: 「[DNT] Supports bla」「[DNT-UNUSED] Supports …」)
const isDevText = t => /\[(?:DNT|UNUSED)\b[^\]]*\]/i.test(t || "");
// 見出しにしないタグ(能力値・内部用)
const HIDDEN_TAGS = new Set(["strength", "dexterity", "intelligence", "grants_active_skill", "support", "low_max_level", "awakened", "exceptional", "lineage"]);
const OTHER = "その他";
const ASC_NOTE = "このスキルはアセンダンシーから直接もらうため、ゲームではサポートジェムを付けられません。右の列は、同じタグの効果を持つサポートジェムです(シナジーを探す参考)。タグは、このスキルの種類から決めています。";
const CANNOT_NOTE = "このスキルには、ゲームではサポートジェムを付けられません。";
// 1つのスキルに付けられるサポートの数(ゲームと同じ。POE2 は宝飾職人のオーブで増やせる最大が 5 個、POE1 は 6 リンク = スキル1つとサポート5つ)
const MAX_SUPPORTS = 5;
const SUP_EMPTY_NOTE = "右の列のサポートジェムをクリックすると、ここに入ります(" + MAX_SUPPORTS + "個まで)。";
const SUP_MAX_NOTE = "サポートジェムは" + MAX_SUPPORTS + "個まで付けられます(ゲームと同じ)。";
// 同じカテゴリーのサポート: ゲームの文(ClientStrings の ItemErrorSupportGemFamilyLimitReached)を使う。読めない時だけ、この文
const SUP_FAMILY_NOTE = "このカテゴリーのサポートジェムを{0}個、このスキルにすでにソケットしています。";
const SUP_TYPE_NOTE = "付けたサポート「{0}」でスキルの種類が変わるため、このサポートは付けられません。";
const SUP_BREAK_NOTE = "付けると、スキルの種類が変わり、付けたサポート「{0}」が付けられなくなります。";
const NO_SUPPORT_NUM_NOTE = "ゲームではサポートを付けられないため、数値は変わりません。";
const AST_NOTE = "＊ 数値に入らない効果があります(マウスを乗せると表示します)。";
const AST_HEAD = "数値に入らない効果";
// フィルターの段の数値の下に、数値に入らない効果の文を並べる時の見出し
const AST_NUM_HEAD = "＊ " + AST_HEAD;
const CALC_WAIT = "数値の変化を計算するデータを読み込んでいます…";
const CALC_ERROR = "数値の変化を計算するデータを読み込めませんでした({0})";
const CALC_PART_ERROR = "数値の変化を計算するデータの一部を読み込めませんでした({0})。一部のサポートの効果が、数値に入らないことがあります。";
const CALC_FAIL = "数値を計算できませんでした({0})";
// PoB の種類の番号の名前を読めなかった時の理由(CALC_PART_ERROR の中に、読んだアドレスと一緒に入る)
const POB_VERSION_NONE = "PoB の Version が書かれていません";
const POB_TYPES_NONE = "スキルの種類の一覧がありません";
const NONE_VALUE = "なし";
// サポート内容の検索(サポートジェムの列を、説明・効果の文で絞る)の履歴: 新しい順に 20 件まで。このブラウザに保存する(POE1・POE2 で同じ履歴)
const SUP_HISTORY_KEY = "sgf.supHistory", SUP_HISTORY_MAX = 20;
// サポート内容の検索とサポートの段で、当てはまるサポートが1つも無い時の列の見出し
const SUP_NONE_TITLE = "サポートジェム";
// サポートジェムの右クリックのメニュー: そのジェムのページ(日本語)を、新しいタブで開く。
// アドレスは、英語の名前からアポストロフィを外し、空白を「_」にした物(poe2db・poedb の決まり。例: Zarokh's Revolt → Zarokhs_Revolt)
const DB_SITES = { poe1: { name: "poedb", url: "https://poedb.tw/jp/" }, poe2: { name: "poe2db", url: "https://poe2db.tw/jp/" } };
const DB_OPEN = "{0} で開く";
// フィルターのサポートジェムの段の、リネージュの名前(ゲームのタグの表で読めなかった時だけ使う)
const LINEAGE_LABEL = "リネージュ";
// フィルターのサポートジェムの段の、ティアもリネージュも無いサポートの名前(2026-12-09 ユーザー「「無印」というジャンルにして」。ゲームのデータに、これを表す名前は無い)
const NO_MARK_LABEL = "無印";

const $ = id => document.getElementById(id);
const cache = {};
// sups: メインスキルに付けたサポート(付けた順)
let state = { game: localStorage.getItem("sgf.game") || "poe1", data: null, main: null, sups: [], filters: {} };

async function getJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " (" + r.status + ")");
  return r.json();
}
async function getText(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " (" + r.status + ")");
  return r.text();
}
function parseCsv(t) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
// 表を「列の名前 → 値」の形で読む
function csvObjects(t) {
  const rows = parseCsv(t), h = rows[0] || [];
  return rows.slice(1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
const numList = s => String(s || "").replace(/[\[\]\s]/g, "").split(",").filter(Boolean).map(Number);
// ゲームの文の、括弧が欠けた書き方の印も外して、言葉だけを残す(2026-12-25 ユーザー「進めて」)。
// 例: 「[Return|回帰または[Chain|連鎖]する」(閉じる括弧の欠け)→「回帰または連鎖する」、
//     「]MartialWeapon|マーシャル武器]」(開く括弧の向きの誤り)→「マーシャル武器」。正しい形の印を外した後に使う
const brokenMarkup = s => s.replace(/\]?\b([A-Za-z][A-Za-z0-9]*)\|([^\][|]*)\]/g, "$2").replace(/\[[A-Za-z][A-Za-z0-9]*\|/g, "");
// 「[Fire|火]」のような書き方を「火」にする(括弧の中に括弧を含む物は、正しい形として扱わない)
const plain = s => brokenMarkup(String(s || "").replace(/\[([^\][|]*)\|([^\][]*)\]/g, "$2").replace(/\[([^\][|]*)\]/g, "$1")).trim();
// 名前の中の差し込みの印(例: 「コンパニオン：{0}」の「：{0}」)は外す
const stripSlot = t => String(t || "").replace(/[:：]?\s*\{\d*\}/g, "").trim();
// スキルの名前の中の、サポートを付けたスキルの種類の印(例: 「マナフレア (<<support_context_spell>>)」の「<<support_context_spell>>」)は、
// 同じ名前のタグ(GemTags の spell・attack)の日本語名にする。当てはまるタグが無い印は、そのまま(2026-12-24 ユーザー「進めて」)
const contextSlot = (t, tagName) => String(t || "").replace(/<<support_context_(\w+)>>/g, (m, k) => (tagName && tagName(k)) || m);

// PoB と同じ判定: 後置記法の式(AND・OR・NOT)を計算し、残った値のどれかが真なら当てはまる
function typeMatch(expr, types, minionTypes) {
  const st = [];
  for (const t of expr) {
    if (t === "OR") { const b = st.pop(); st.push(st.pop() || b); }
    else if (t === "AND") { const b = st.pop(); st.push(st.pop() && b); }
    else if (t === "NOT") st.push(!st.pop());
    else st.push(types.has(t) || (minionTypes ? minionTypes.has(t) : false));
  }
  return st.some(Boolean);
}
// 1つのジェムが2つ以上のスキルを持つ時は、どれか1つに付けられれば出す(PoB と同じく、ジェムに付けたサポートは全部のスキルに当たる)。
// ゲームでサポートを付けられないスキル(アセンダンシーから直接もらうスキルと、表の印が付いたスキル)には、どのサポートも付けられない
const fitsPart = (sup, p) => !(sup.excluded.length && typeMatch(sup.excluded, p.types)) && (!sup.allowed.length || typeMatch(sup.allowed, p.types, p.minionTypes));
function canSupport(sup, skill) {
  if (skill.noSupport || skill.cannotSupport) return false;
  return (skill.parts || [skill]).some(p => fitsPart(sup, p));
}
// 付けたサポートが足すスキルの種類(データの added_types)を入れた、スキルの種類。
// PoB と同じく、付けられるサポートが足す種類を、付けられるサポートが増えなくなるまでくり返し足す。
// by・byMinion: サポートが足した種類と、その種類を足したサポート(元からある種類は入れない。下の fitsIn で使う)
function partsWith(skill, sups) {
  const parts = (skill.parts || [skill]).map(p => ({ types: new Set(p.types), minionTypes: new Set(p.minionTypes), by: new Map(), byMinion: new Map() }));
  const add = (set, by, t, s) => { if (!set.has(t)) { set.add(t); by.set(t, new Set([s])); } else if (by.has(t)) by.get(t).add(s); };
  const done = new Set();
  for (let grew = true; grew;) {
    grew = false;
    for (const s of sups) if (!done.has(s) && parts.some(p => fitsPart(s, p))) {
      done.add(s); grew = true;
      for (const p of parts) { for (const t of s.added || []) add(p.types, p.by, t, s); for (const t of s.addedMinion || []) add(p.minionTypes, p.byMinion, t, s); }
    }
  }
  return parts;
}
// サポートの種類を入れた部分 p に、サポート s を付けられるか。付けたサポートが足した種類を全部入れた種類で付けられない時は、
// s 自身だけが足した種類を除いて、もう一度確かめる(自分が足した種類だけで、自分を外さない。ほかのサポートが足した種類は入れたまま)。
// PoB と違う所(2026-12-12 ユーザー「進めて、直してから送って」): POE2 1.0 の刃噴出は、自分が足す種類(CreatesBuriedBlades)を、
// 自分の付けられない条件にも入れている。ゲームの説明では、元から埋もれた刃を発動するスキルには付けられない、という意味なので、自分が足した種類では外さない。
// ほかのサポート(アンリーシュなど)は、自分が足す印(SupportedBy〜)で自分を外さない条件になっているので、1つ目の確かめで付けられる(今までと同じ)
function fitsIn(s, p) {
  if (fitsPart(s, p)) return true;
  const own = by => [...(by || [])].filter(([, who]) => who.size === 1 && who.has(s)).map(([t]) => t);
  const a = own(p.by), b = own(p.byMinion);
  if (!a.length && !b.length) return false;
  const types = new Set(p.types), minionTypes = new Set(p.minionTypes);
  a.forEach(t => types.delete(t)); b.forEach(t => minionTypes.delete(t));
  return fitsPart(s, { types, minionTypes });
}
// サポートを全部付けた時に、どれも付けられるか(ほかのサポートが足した種類で、付けられなくなる物が無いか)
const allFit = (skill, sups) => { const parts = partsWith(skill, sups); return sups.every(s => parts.some(p => fitsIn(s, p))); };
// 表の「はい・いいえ」の欄(dat-export は 1 か空)
const isTrue = v => /^(1|true)$/i.test(String(v || ""));
// 中身の無いスキルジェム(1つ目のスキルに、種類も説明も無い物。例: POE2 の「近日公開」「取り除かれたスキル」)は、一覧に出さない
const isEmptySkill = a => !(a.types || []).length && !plain(a.description);

// POE1 のパッシブツリーで、アセンダンシーの点がくれるスキルを探す(例: Grants Level 25 [Envy::25|Envy] → 内部の名前とレベル)
function treeGrants(tree) {
  const re = /^Grants (?:Level (\d+) )?\[([^:\]|]+)(?:::(\d+))?\|/, out = [];
  for (const n of Object.values(tree.nodes || {})) {
    const asc = n.ascendancyName || n.ascendancyId;
    if (!asc) continue;
    for (const s of n.stats || []) { const m = re.exec(s); if (m) out.push({ asc, key: m[2].trim(), level: m[1] || m[3] || "" }); }
  }
  return out;
}
// アセンダンシーの日本語名。ツリーの名前は表の Id と同じ(例: ツリーの Raider = ゲームのウォーデン)。
// Id で見つからない時だけ、英語の名前で探す。表は2つ以上を渡せる(POE1 の血統などは Descendancy の表にある)
function ascNames(...csvTexts) {
  const byId = new Map(), byName = new Map();
  for (const t of csvTexts) for (const r of csvObjects(t)) {
    const ja = r["Name (Japanese)"] || r.Name;
    if (r.Id && ja) byId.set(r.Id, ja);
    if (r.Name && ja && !byName.has(r.Name)) byName.set(r.Name, ja);
  }
  return { get: k => byId.get(k) || byName.get(k) };
}
// POE1 のジェムを見分けるキー。別の形に変わったジェム(例: 騒動のサイクロン)は、元のジェムと同じ base_item を持つので、discriminator と組で見分ける。
// 組も同じ物(ブレードフォールとトラーサスのブレードフォール)は、データの中で出てくる順で見分ける(英語と日本語のデータで順は同じ)
function gemKeyer() {
  const seen = new Map();
  return g => {
    const k = g.base_item.id + "|" + (g.discriminator || ""), n = seen.get(k) || 0;
    seen.set(k, n + 1);
    return n ? k + "#" + n : k;
  };
}

async function loadPoe1() {
  const s = SOURCES.poe1;
  // ゲームの表(アセンダンシーのスキルと、1つのジェムが持つ2つ目以降のスキルの種類に使う)。読めない時は、ジェムの1つ目のスキルだけで続ける
  const tablesP = Promise.all([getText(s.grantedEffects), getText(s.activeSkills), getText(s.skillTypes)]).then(([geText, asText, typeText]) => {
    const typeIds = new Map(csvObjects(typeText).map(r => [r.rownum, r.Id]));
    const geRows = csvObjects(geText), asRows = csvObjects(asText);
    // スキル(ActiveSkills の行)ごとに、ゲームでサポートを付けられないか(そのスキルを使う効果の行が、全部サポートを付けられない印を持つ)
    const asRowById = new Map(asRows.map(r => [r.Id, r.rownum])), cannotByAs = new Map();
    for (const r of geRows) if (r.ActiveSkill) cannotByAs.set(r.ActiveSkill, cannotByAs.get(r.ActiveSkill) !== false && isTrue(r.CannotBeSupported));
    return {
      ge: new Map(geRows.map(r => [r.Id, r])),
      as: new Map(asRows.map(r => [r.rownum, r])),
      toTypes: v => new Set(numList(v).map(i => typeIds.get(String(i))).filter(Boolean)),
      cannot: asId => cannotByAs.get(asRowById.get(asId)) === true,
    };
  });
  const [gems, gemsJa, tagsJa, tables] = await Promise.all([getJson(s.gems), getJson(s.gemsJa).catch(() => []), getJson(s.tagsJa).catch(() => ({})),
    tablesP.catch(e => ({ error: e }))]);
  // 2つ目のスキルの種類。サポートと、サポートを付けられないスキル(表の印)は、サポートを付ける先に入れない
  const skillPart = geId => {
    const row = tables.ge && tables.ge.get(geId);
    const sk = row && !isTrue(row.IsSupport) && !isTrue(row.CannotBeSupported) && tables.as.get(String(row.ActiveSkill));
    return sk ? { types: tables.toTypes(sk.ActiveSkillTypes), minionTypes: tables.toTypes(sk.MinionActiveSkillTypes) } : null;
  };
  const ja = new Map(), keyJa = gemKeyer();
  for (const g of gemsJa) if (g.base_item && g.base_item.id) ja.set(keyJa(g), {
    name: g.display_name || g.base_item.display_name,
    desc: plain(g.active_skill && g.active_skill.description),
    sup: plain(g.support_gem && g.support_gem.support_text),
  });
  const skills = [], supports = [], keyEn = gemKeyer();
  for (const g of gems) {
    const b = g.base_item;
    if (!b || !b.id) continue;
    const id = keyEn(g);   // 出てくる順で数えるので、外す物も数えてから外す
    const en = g.display_name || b.display_name;
    if (b.release_state !== "released" || isUnused(b.id, en)) continue;
    if (isDevText(g.active_skill && g.active_skill.description) || isDevText(g.support_gem && g.support_gem.support_text)) continue;
    const j = ja.get(id) || {};
    // max: ジェムの最高レベル(詳細の数値のレベルに使う。詳細のデータは同じスキルのジェムを1つにまとめているので、一覧のデータの値を使う)
    const item = { id, en, ja: j.name || "", tags: g.tags || [], color: g.color || "w", dkey: id, max: b.max_level || null };
    if (g.is_support) {
      const sg = g.support_gem;
      if (!sg) continue;
      supports.push({ ...item, sup: j.sup || "", allowed: sg.allowed_types || [], excluded: sg.excluded_types || [],
        added: sg.added_types || [], addedMinion: sg.added_minion_types || [] });
    } else if (g.active_skill) {
      if (isEmptySkill(g.active_skill)) continue;
      const k = { ...item, desc: j.desc || "", types: new Set(g.active_skill.types || []), minionTypes: new Set(g.active_skill.minion_types || []) };
      // サポートを付ける先のスキル: 1つ目と2つ目のうち、ゲームでサポートを付けられる物。1つも無いジェムには、サポートを出さない
      const primaryOk = !(tables.cannot && tables.cannot(g.active_skill.id)), parts = [];
      if (primaryOk) parts.push({ types: k.types, minionTypes: k.minionTypes });
      const part = g.secondary_granted_effect && skillPart(g.secondary_granted_effect);
      if (part) parts.push(part);
      if (!parts.length) k.cannotSupport = true;
      else if (parts.length > 1 || !primaryOk) k.parts = parts;
      // ゲームでサポートを付けられるか(ジェム自身のスキル、2つ目のスキル)。スキルごとの数値で、サポートの効果を当てはめるスキルを決めるのに使う
      k.supOk = [primaryOk, !!part];
      skills.push(k);
    }
  }
  // アセンダンシーのスキル(ジェムではないので、ゲームの表から読む)。読めない時は、ジェムだけで続ける
  let ascWarn = "";
  if (tables.error) ascWarn = "ゲームの表を読み込めなかったため、アセンダンシーのスキルと、1つのジェムが持つ2つ目以降のスキルを出せません。ゲームではサポートを付けられないスキルにも、サポートが並びます(" + tables.error.message + ")。";
  else try { skills.push(...await loadPoe1Ascendancy(s, new Set(Object.keys(tagsJa)), tables)); } catch (e) { ascWarn = "アセンダンシーのスキルを読み込めませんでした(" + e.message + ")。"; }
  return { skills, supports, tagName: t => tagsJa[t] || null, ascWarn };
}
async function loadPoe1Ascendancy(s, tagIds, tables) {
  const [tree, ascText, descText] = await Promise.all([getJson(s.tree), getText(s.ascendancy), getText(s.descendancy).catch(() => "")]);
  const { ge, as, toTypes } = tables;
  const asc = ascNames(ascText, descText);
  // 種類 → タグ: 名前が違う物は表で、名前が同じ物は、そのタグがデータにあれば自動で結び付ける
  const tagOf = t => TYPE_TO_TAG[t] || (tagIds.has(t.toLowerCase()) ? t.toLowerCase() : null);
  const byKey = new Map();
  for (const g of treeGrants(tree)) {
    const effect = ge.get(g.key), skill = effect && as.get(String(effect.ActiveSkill));
    if (!skill) continue;
    const name = asc.get(g.asc) || g.asc;
    if (byKey.has(g.key)) { const x = byKey.get(g.key); if (!x.ascList.includes(name)) x.ascList.push(name); continue; }
    const types = toTypes(skill.ActiveSkillTypes);
    const tags = [...new Set([...types].map(tagOf).filter(Boolean))];
    byKey.set(g.key, { id: "asc|" + g.key, en: skill.DisplayedName, ja: skill["DisplayedName (Japanese)"] || "", tags, color: "w", types,
      minionTypes: toTypes(skill.MinionActiveSkillTypes), ascList: [name], noSupport: true,
      dkey: "ge|" + g.key, level: g.level, desc: plain(skill["Description (Japanese)"]) });
  }
  return [...byKey.values()].map(x => ({ ...x, asc: x.ascList.join("・") }));
}

// サポートの名前の欄の印(POE2): 「T」+ティア、「LV」+装備条件のレベル(レベル 1 は、ゲームの説明にも出ないので出さない)
const poe2Badge = x => [x.tier > 0 ? "T" + x.tier : "", x.minLv > 1 ? "LV" + x.minLv : ""].filter(Boolean).join("・");
// 日本語の文字(ひらがな・カタカナ・漢字)がある文か。ゲームの表の日本語の欄が、訳が無く英語のままの物を見分ける
const hasJa = s => /[\u3040-\u30ff\u3400-\u9fff]/.test(s || "");
async function loadPoe2() {
  const s = SOURCES.poe2;
  const [gems, skillDefs, baseCsv, tagCsv, psText, sgText, ascText, geText, supText, famText, expText, asText] = await Promise.all([
    getJson(s.gems), getJson(s.skills), getText(s.baseItems).catch(() => ""), getText(s.gemTags).catch(() => ""),
    getText(s.passiveSkills).catch(() => ""), getText(s.skillGems).catch(() => ""), getText(s.ascendancy).catch(() => ""),
    getText(s.grantedEffects).catch(() => ""), getText(s.supportGems).catch(() => ""), getText(s.supportFamily).catch(() => ""),
    getText(s.expedition).catch(() => ""), getText(s.activeSkills).catch(() => "")]);
  // スキルの効果の表: ゲームでサポートを付けられないスキル(表の印)と、行の番号(詳細を出す時にも使う)
  const geRows = geText ? csvObjects(geText) : [];
  const cannot = new Set(geRows.filter(r => isTrue(r.CannotBeSupported)).map(r => r.Id));
  const geRowById = geText ? new Map(geRows.map(r => [r.Id, r.rownum])) : null;
  const baseRows = baseCsv ? csvObjects(baseCsv) : [];
  const ja = new Map();
  for (const r of baseRows) if (r["Name (Japanese)"]) ja.set(r.Id, plain(r["Name (Japanese)"]));
  const tagJa = {};
  if (tagCsv) for (const r of csvObjects(tagCsv)) if (r["Name (Japanese)"]) tagJa[r.Id] = plain(r["Name (Japanese)"]);
  // スキルの名前の日本語(スキルの表)。アイテムの名前の日本語の訳がまだ無いスキルジェムに使う(下)
  const skillJa = new Map();
  if (asText) for (const r of csvObjects(asText)) { const n = contextSlot(stripSlot(plain(r["DisplayedName (Japanese)"] || "")), t => tagJa[t]); if (hasJa(n)) skillJa.set(r.Id, n); }
  // スキルジェムの表: アイテムの Id → 経験値の種類(装備条件のレベルを、詳細を出す時にゲームの表から決める)
  const baseByRow = new Map(baseRows.map(r => [r.rownum, r.Id]));
  const sgRows = sgText ? csvObjects(sgText) : [];
  const expTypeByBase = new Map(sgRows.map(r => [baseByRow.get(r.BaseItemType), r.ItemExperienceType]));
  // スキルジェムの表の行の番号 → アイテムの Id
  const gemBase = new Map(sgRows.map(r => [r.rownum, baseByRow.get(r.BaseItemType)]));
  // サポートの名前の欄に出す、装備条件のレベル(同じ表の MinLevelReq)
  const minLvByBase = new Map(sgRows.map(r => [baseByRow.get(r.BaseItemType), Number(r.MinLevelReq) || 0]));
  // サポートのカテゴリー(サポートの表の Family → カテゴリーの表の行)。同じカテゴリーのサポートは、1つのスキルに1つだけ付けられる
  const famName = new Map(famText ? csvObjects(famText).map(r => [r.rownum, plain(r["Text (Japanese)"] || r.Text || "")]) : []);
  const famByBase = new Map();
  if (supText) for (const r of csvObjects(supText)) { const b = gemBase.get(r.SkillGem); if (b) famByBase.set(b, numList(r.Family).map(String)); }
  // アセンダンシーの点がくれるスキル(ゲームの表: パッシブの点 → スキルジェム → アイテムの Id、パッシブの点 → アセンダンシー)
  let ascByBase = null, ascWarn = "";
  if (baseRows.length && psText && sgText && ascText) {
    const ascName = new Map(csvObjects(ascText).map(r => [r.rownum, plain(r["Name (Japanese)"] || r.Name)]));
    ascByBase = new Map();
    for (const r of csvObjects(psText)) {
      if (!/^\d+$/.test(r.GrantedSkill || "") || !/^\d+$/.test(r.Ascendancy || "")) continue;
      const base = gemBase.get(r.GrantedSkill), name = ascName.get(r.Ascendancy);
      if (!base || !name) continue;
      const list = ascByBase.get(base) || ascByBase.set(base, []).get(base);
      if (!list.includes(name)) list.push(name);
    }
  } else ascWarn = "アセンダンシーの名前を読み込めませんでした。";
  if (!geText) ascWarn += "ゲームの表を読み込めなかったため、ゲームではサポートを付けられないスキルにも、サポートが並びます。";
  // 今のゲームで手に入るサポート(2026-12-09 ユーザー「一緒に進めて」): サポートジェムの原石から作れる物(ティアがある物)、リネージュのサポート、
  // エクスペディションのレシピで作る物。前の Version で作れなくなった物など(ゲームのファイルに残っている物)は出さない。
  // レシピの表を読めなかった時は、見分けられないので全部出す
  let canGet = null;
  if (baseRows.length && expText) { canGet = new Set(); for (const r of csvObjects(expText)) { const id = baseByRow.get(r.Reward); if (id) canGet.add(id); } }
  else ascWarn += "エクスペディションのレシピの表を読み込めなかったため、今のゲームで手に入らないサポートジェムも並びます。";
  const skills = [], supports = [], badColor = [];
  for (const g of Object.values(gems)) {
    const b = g.base_item;
    if (!b || b.release_state !== "released" || isUnused(b.id, b.display_name)) continue;
    if (isDevText(g.support_text)) continue;
    // 色: POE2 はサポートジェムだけに入れる(下のサポートの所。2026-12-10 ユーザー「poe2用のサポートジェムだけに（メインスキルはいらない）表示させたい」)。
    // メインスキルには入れないので、POE2 には「色」の段が出ない(段はメインスキルの色から作る)
    const item = { id: b.id, en: stripSlot(b.display_name), ja: stripSlot(ja.get(b.id)), tags: g.tags || [], color: null };
    const defs = (g.grants_skills || []).map(n => [n, skillDefs[n]]).filter(p => p[1]);
    // 1つのジェムが持つ2つ目以降のスキル・効果(詳細に出す)。開発用の説明の物は外す
    const othersOf = p => defs.filter(x => x !== p && !(x[1].active_skill && isDevText(x[1].active_skill.description)));
    const partOf = d => ({ types: new Set(d.active_skill.types || []), minionTypes: new Set(d.active_skill.minion_types || []) });
    if (g.gem_type === "support") {
      const p = defs.find(x => x[1].support_gem);
      if (!p) continue;
      const sg = p[1].support_gem;
      // 名前の欄の右端: ゲームの説明の「ティア」(ジェムの CraftingLevel)と、装備条件のレベル(レベル 1 は、ゲームの説明にも出ないので出さない)。
      // どちらも無い物(例: エクスペディションのレシピで作るルーンのサポート)には出さない
      const tier = Number(g.crafting_level) || 0, lvReq = minLvByBase.get(b.id) || 0;
      if (canGet && !(tier > 0 || g.is_lineage || canGet.has(b.id))) continue;
      const fam = famByBase.get(b.id) || [];
      // サポートジェムの色(RePoE の skill_gems.json の color。r=赤・g=緑・b=青・w=白)。
      // r・g・b・w のどれでもない物は、色を入れず(色の線を出さない)、状態の欄に知らせる
      const color = ["r", "g", "b", "w"].includes(g.color) ? g.color : null;
      if (!color) badColor.push(item.ja || item.en);
      supports.push({ ...item, color, ge: p[0], def: p[1], more: othersOf(p), allowed: sg.allowed_types || [], excluded: sg.excluded_types || [],
        added: sg.added_types || [], addedMinion: sg.added_minion_types || [], tier, minLv: lvReq, lineage: !!g.is_lineage,
        badge: poe2Badge({ tier, minLv: lvReq }),
        fam, famNames: fam.map(f => famName.get(f)).filter(Boolean) });
    } else {
      const p = defs.find(x => x[1].active_skill);
      if (!p || isDevText(p[1].active_skill.description) || isEmptySkill(p[1].active_skill)) continue;
      const more = othersOf(p), acts = more.filter(x => x[1].active_skill);
      // アイテムの名前の日本語の訳がまだ無いジェム(日本語の名前の欄が英語のままの物。POE2 1.0 で増えた、発動するスキルなどの 13 個)は、
      // そのジェムの1つ目のスキルの名前の日本語を使う(2026-12-12 ユーザー「進めて」)。スキルの名前にも訳が無い時は、今までどおり
      const jaName = hasJa(item.ja) ? item.ja : skillJa.get(p[1].active_skill.id) || item.ja;
      // tier・minLv: 装備条件(使い始められるレベル)に使う。ティアはジェムの一番低いレベル
      const k = { ...item, ja: jaName, ge: p[0], def: p[1], asid: p[1].active_skill.id, ...partOf(p[1]), more, expType: expTypeByBase.get(b.id),
        tier: Number(g.crafting_level) || 0, minLv: minLvByBase.get(b.id) || 0 };
      // サポートを付ける先のスキル: ジェムのスキルのうち、ゲームでサポートを付けられる物。1つも無いジェムには、サポートを出さない
      const parts = [p, ...acts].filter(x => !cannot.has(x[0])).map(x => partOf(x[1]));
      if (!parts.length) k.cannotSupport = true;
      else if (parts.length > 1 || cannot.has(p[0])) k.parts = parts;
      // ゲームでサポートを付けられないスキル(スキルの内部の名前)。スキルごとの数値で、サポートの効果を当てはめないスキルを決めるのに使う
      const blocked = [p, ...acts].filter(x => cannot.has(x[0])).map(x => x[0]);
      if (blocked.length) k.noSupGe = blocked;
      if (ascByBase) {
        const names = ascByBase.get(b.id);
        if (names) { k.ascList = names.slice(); k.asc = names.join("・"); }
        else if (/Ascendancy/i.test(b.id)) continue;   // 今はどのアセンダンシーの点もくれない、前の Version のスキル(例: アンリーシュ)
      }
      skills.push(k);
    }
  }
  if (badColor.length) ascWarn += "色が不明なサポートジェムが " + badColor.length + " 個あるため、その行には色の線を表示していません(" + badColor.slice(0, 3).join("、") + (badColor.length > 3 ? " など" : "") + ")。";
  return { skills, supports, tagName: t => tagJa[t] || null, ascWarn, geRowById };
}

// 同じ名前のスキル: 中身(種類)が同じなら1つにまとめ、違う物には見分ける説明を付ける
function tidySkills(skills) {
  const byName = new Map();
  for (const s of skills) (byName.get(s.en) || byName.set(s.en, []).get(s.en)).push(s);
  const out = [];
  for (const list of byName.values()) {
    const kept = [];
    for (const s of list) {
      const sig = (s.parts || [s]).map(p => [...p.types].sort().join(",") + "|" + [...p.minionTypes].sort().join(",")).join("/") + "|" + (s.asc || "");
      const same = kept.find(k => k.sig === sig);
      if (same) same.ids.push(s.id); else kept.push({ ...s, sig, ids: [s.id] });
    }
    if (kept.length > 1) {
      kept.forEach(s => { if (!s.asc) s.note = skillNote(s.ids); });
      const plainOnes = kept.filter(s => !s.note && !s.asc);
      if (plainOnes.length > 1) plainOnes.forEach((s, i) => { s.note = "別の形 " + (i + 1); });
    }
    out.push(...kept);
  }
  return out;
}
// 同じ名前の物を見分ける説明(内部の名前から決める)
function skillNote(ids) {
  if (ids.every(id => /Unique/i.test(id))) return "ユニーク装備のスキル";
  const hands = [];
  for (const id of ids) {
    const m = /PlayerDefault(1H|2H)?([A-Z][a-z]+)([A-Z][a-z]+)?/.exec(id);
    if (!m) return "";
    const h = m[1] === "1H" ? "片手" : m[1] === "2H" ? "両手" : m[3] ? "二刀流" : "通常";
    if (!hands.includes(h)) hands.push(h);
  }
  return "武器の基本攻撃・" + hands.join("・");
}

const nameOf = x => x.ja || x.en;
const sortByName = (a, b) => nameOf(a).localeCompare(nameOf(b), "ja");
const extra = x => (x.asc ? "【アセンダンシー: " + x.asc + "】" : "") + (x.note ? "【" + x.note + "】" : "");
const visibleTags = x => x.tags.filter(t => !HIDDEN_TAGS.has(t) && state.data.tagName(t));

// ---- フィルター ----
// 段ごとに選べる物を、今のゲームのデータから作る
function buildFilterDefs() {
  const d = state.data, used = new Set(d.skills.flatMap(s => s.tags));
  const tagItem = t => ({ value: "tag:" + t, label: d.tagName(t) });
  const visible = [...used].filter(t => !HIDDEN_TAGS.has(t) && d.tagName(t));
  const kind = visible.filter(t => !ELEMENT_TAGS.includes(t) && !TAG_ROW_TAGS.includes(t)).sort((a, b) => d.tagName(a).localeCompare(d.tagName(b), "ja"));
  const ascList = [...new Set(d.skills.flatMap(s => s.ascList || []))].sort((a, b) => a.localeCompare(b, "ja"));
  const tiers = [...new Set(d.supports.map(s => s.tier || 0).filter(t => t > 0))].sort((a, b) => a - b);
  const supItems = [...tiers.map(t => ({ value: "tier:" + t, label: "ティア" + t })),
    ...(d.supports.some(s => s.lineage) ? [{ value: "lineage:1", label: d.tagName("lineage") || LINEAGE_LABEL }] : [])];
  if (supItems.length && d.supports.some(isNoMark)) supItems.push({ value: "nomark:1", label: NO_MARK_LABEL });
  return [
    { id: "kind", title: "種類", items: kind.map(tagItem) },
    { id: "element", title: "属性", items: ELEMENT_TAGS.filter(t => used.has(t) && d.tagName(t)).map(tagItem) },
    { id: "tagrow", title: "タグ", items: TAG_ROW_TAGS.filter(t => used.has(t) && d.tagName(t)).map(tagItem) },
    { id: "source", title: "入手", items: [{ value: "src:gem", label: "ジェム" }, { value: "src:asc", label: "アセンダンシーのスキル(全部)" },
      ...ascList.map(n => ({ value: "asc:" + n, label: n, sub: true }))] },
    { id: "color", title: "色", items: ["r", "g", "b", "w"].filter(c => d.skills.some(s => s.color === c)).map(c => ({ value: "color:" + c, label: COLOR_NAMES[c] })) },
    // サポートの段(2026-12-09 ユーザー「ティア１~ティア５、リネージュ（lv65)を選択できるように」): サポートジェムの列だけを絞る(スキルの列は絞らない)。
    // ティアは、データにある物を全部並べる。POE1 はティアもリネージュも無いので、段を出さない
    // リネージュの名前は、ゲームのタグの表(GemTags の lineage)の名前。読めなかった時は「リネージュ」
    // 無印(2026-12-09 ユーザー「表示されなくなったらシナジーが探せなくなるでしょ」): ティアもリネージュも無いサポート(今は、エクスペディションのレシピで作る物)。
    // どのサポートも、この段のどれかで選べるようにする
    { id: "support", title: "サポート", target: "support", items: supItems },
  ].filter(f => f.items.length);
}
function itemMatches(skill, value) {
  const i = value.indexOf(":"), k = value.slice(0, i), v = value.slice(i + 1);
  if (k === "tag") return skill.tags.includes(v);
  if (k === "src") return v === "asc" ? isAscSkill(skill) : !isAscSkill(skill);
  if (k === "asc") return (skill.ascList || []).includes(v);
  if (k === "color") return skill.color === v;
  if (k === "tier") return (skill.tier || 0) === Number(v);
  if (k === "lineage") return !!skill.lineage;
  if (k === "nomark") return isNoMark(skill);
  return false;
}
// 無印のサポート: ティアもリネージュも無い物
const isNoMark = s => !(s.tier > 0) && !s.lineage;
// アセンダンシーのスキル: アセンダンシーの名前が分かった物。名前を読めなかった時は、内部の名前がアセンダンシーのジェムだけの物
const isAscSkill = s => (s.ascList || []).length > 0 || (s.ids || [s.id]).every(id => /Ascendancy/i.test(id));
// 同じ段の中はどれか、違う段の間は全部に当てはまる物。target: 段が絞る列(skill: スキルの列、support: サポートジェムの列)
function passSel(x, target) {
  for (const def of state.data.filterDefs) {
    const vals = state.filters[def.id];
    if ((def.target || "skill") === target && vals && vals.size && ![...vals].some(v => itemMatches(x, v))) return false;
  }
  return true;
}
function passFilters(skill) {
  if (!passSel(skill, "skill")) return false;
  const f = $("filter").value.trim().toLowerCase();
  return !f || (nameOf(skill) + " " + skill.en + " " + extra(skill)).toLowerCase().includes(f);
}
// サポート内容の検索(2026-12-09 ユーザー「サポートジェムの文言を検索するようにして」): 入力した言葉を、サポートの名前・タグ・説明の文・数値の欄・効果の文
// (詳細に出す文から、装備条件と「レベル N の値」を除いた物)から探す。空白で区切ると、全部の言葉を含む物。全角と半角、大文字と小文字は区別しない
const normText = t => String(t || "").normalize("NFKC").toLowerCase();
const supWords = () => normText($("supFilter").value).split(/\s+/).filter(Boolean);
function passSupFilters(s) {
  if (!passSel(s, "support")) return false;
  const words = supWords();
  if (!words.length) return true;
  const t = supSearchText(s);
  return words.every(w => t.includes(w));
}
// サポートの詳細の文(装備条件と「レベル N の値」を除く)。効果を読み終えた後の文は、1回だけ作って覚える
function supSearchText(s) {
  if (s._sText) return s._sText;
  const det = cache[state.game] && cache[state.game].details, ok = !!det && !det.error;
  const fx = ok ? det.effects(s) : null;
  const text = s.desc || s.sup || (ok ? det.text(s) : "");
  const parts = [nameOf(s), s.en, extra(s), visibleTags(s).map(t => state.data.tagName(t)).join("・")];
  const rows = list => { for (const [k, v] of list || []) parts.push((k || "") + " " + v); };
  // 詳細と同じ並び(fillDetail と同じ決め方): 1つ目の説明は説明の文、2つ目以降のスキルは見出しと説明
  const blocks = fx && !fx.loading && !fx.error ? fx.blocks || [] : [];
  if (!blocks.length) parts.push(text);
  blocks.forEach((b, i) => {
    parts.push(i ? b.heading || "" : "", b.desc !== undefined ? b.desc : i ? "" : text);
    rows(b.props);
    for (const sec of b.sections) {
      if (!sec.lines.length && !sec.props.length) continue;
      parts.push(sec.label || ""); rows(sec.props); parts.push(...sec.lines);
    }
  });
  const t = normText(parts.filter(Boolean).join("\n"));
  if (det && !(fx && fx.loading)) s._sText = t;
  return t;
}
function renderFilters() {
  const box = $("filters"); box.innerHTML = "";
  for (const def of state.data.filterDefs) {
    const sel = state.filters[def.id] || (state.filters[def.id] = new Set());
    const wrap = document.createElement("div"); wrap.className = "filter";
    const btn = document.createElement("button"); btn.className = "btn" + (sel.size ? " on" : "");
    btn.textContent = def.title + (sel.size ? "(" + sel.size + ")" : "") + " ▼";
    btn.addEventListener("click", e => { e.stopPropagation(); const open = wrap.classList.contains("open"); closeMenus(); if (!open) wrap.classList.add("open"); });
    const menu = document.createElement("div"); menu.className = "menu";
    menu.addEventListener("click", e => e.stopPropagation());
    // 入手(ジェム・アセンダンシーのスキル・アセンダンシーごと)は、1つだけ選ぶ。ほかの段は、いくつでも選べる
    const single = def.id === "source";
    for (const it of def.items) {
      const lab = document.createElement("label"), cb = document.createElement("input");
      if (it.sub) lab.className = "sub";
      cb.type = single ? "radio" : "checkbox"; cb.checked = sel.has(it.value);
      if (single) cb.name = "filter-" + def.id;
      cb.addEventListener("change", () => {
        if (single) sel.clear();
        if (cb.checked) sel.add(it.value); else sel.delete(it.value);
        btn.className = "btn" + (sel.size ? " on" : ""); btn.textContent = def.title + (sel.size ? "(" + sel.size + ")" : "") + " ▼";
        renderBoard();
      });
      lab.append(cb, document.createTextNode(it.label)); menu.appendChild(lab);
    }
    const clr = document.createElement("button"); clr.className = "btn clear"; clr.textContent = "この段の選択を外す";
    clr.addEventListener("click", () => { sel.clear(); renderFilters(); renderBoard(); });
    menu.appendChild(clr);
    wrap.append(btn, menu); box.appendChild(wrap);
  }
  // メインスキルの数値(フィルターのボタンと「フィルターリセット」の間)
  const nums = document.createElement("div"); nums.id = "numbers"; box.appendChild(nums);
  const reset = document.createElement("button"); reset.id = "resetFilters"; reset.className = "btn"; reset.textContent = "フィルターリセット";
  reset.addEventListener("click", resetAll);
  box.appendChild(reset);
  renderNumbers();
}
// フィルターリセット: 開いた時と同じ状態に戻す(フィルター・スキル名とサポート内容の入力欄・メインスキル・付けたサポートを、全部外す。
// サポート内容の履歴と、ゲームの選択はそのまま)
function resetAll() {
  hideTip(); hideCtx();
  state.main = null; state.sups = []; state.filters = {}; $("filter").value = ""; $("supFilter").value = "";
  renderFilters(); renderMain(); renderBoard();
}
function closeMenus() { for (const w of document.querySelectorAll(".filter.open")) w.classList.remove("open"); }
document.addEventListener("click", closeMenus);

// ---- 詳細(説明の文と、レベルごとの効果の文) ----
// 大きいデータなので、メインスキルを選んだ時か、マウスを乗せた時に、ゲームごとに1回だけ読む
function ensureDetails() {
  const game = state.game, c = cache[game];
  if (!c || c.details || c.detailsLoading) return;
  c.detailsLoading = (game === "poe1" ? loadDetailsPoe1() : loadDetailsPoe2())
    .then(dt => { c.details = dt; })
    .catch(e => { c.details = { error: e.message, text: () => "", effects: () => null }; })
    .finally(() => {
      // サポートの装備条件のレベル(POE1 は効果のデータ、POE2 は ActorLevel の補い)は、読み終えてから名前の欄に出す
      if (c.details.badge) for (const s of c.supports || []) s.badge = c.details.badge(s) || "";
      // サポート内容の検索中は、効果の文を読み終えたので、サポートジェムの列を絞り直す
      if (state.game === game) { if (supWords().length && state.data) renderBoard(); else addBadges(); renderMain(); refreshTip(); }
    });
}
const settle = p => p.then(value => ({ value }), error => ({ error }));
const isGeSkill = s => !!s.dkey && s.dkey.startsWith("ge|");
async function loadDetailsPoe1() {
  const [full, uiR, graftR, textR] = await Promise.all([getJson(SOURCES.poe1.gemsFullJa), settle(loadUiText(SOURCES.poe1)), settle(loadGraftReq(SOURCES.poe1)),
    settle(loadPoe1Text())]);
  const ui = uiR.value || null, graft = graftR.value || null;
  const byKey = new Map(), byGe = new Map(), keyFull = gemKeyer();
  // ゲームがスキルの効果の文に使うファイル(ジェムのデータに書かれている物)。ジェムでないスキルの文のファイルは、この中から選ぶ
  const skillFiles = new Set();
  for (const [ge, g] of Object.entries(full)) {
    byGe.set(ge, g);
    g._ge = ge;   // スキルの内部の名前(PoB の対応表で、サポートを探すのに使う)
    if (g.base_item && g.base_item.id) byKey.set(keyFull(g), g);
    if (!g.is_support && g.active_skill && g.stat_translation_file) skillFiles.add(textFileOf(g));
  }
  // RePoE のデータに文が入っていない効果の文(文の型を読めなかった時は、補わない)
  poe1Extra = textR.value ? poe1ExtraMaker(full, textR.value) : null;
  // ジェムのデータに無いスキル(アセンダンシーのスキルの一部)の効果は、必要になった時に1回だけ go-pob-data から読む
  const more = { make: null, error: "", started: false };
  const startMore = () => {
    if (more.started) return;
    more.started = true;
    loadPoe1SkillEffects(skillFiles, ui).then(f => { more.make = f; }).catch(e => { more.error = e.message; })
      .finally(() => { if (state.game === "poe1") { renderMain(); refreshTip(); } });
  };
  // 詳細のデータ(RePoE の gems.json)は、同じスキルを持つジェムを1つにまとめていて、片方が無いことがある(例: ライトニングテンドリル)。
  // その時は、一覧で同じスキルとして1つにまとめたジェムのうち、詳細のデータにある物を使う
  const gemOf = s => !s.dkey ? null : isGeSkill(s) ? byGe.get(s.dkey.slice(3)) : byKey.get(s.dkey) || (s.ids || []).map(id => byKey.get(id)).find(Boolean) || null;
  const effects = s => {
    const isGe = isGeSkill(s), g = gemOf(s);
    if (g) { const fx = poe1Blocks(ui, byGe, g, s, graft); if (!isGe || fx.blocks.some(b => b.sections.some(x => x.lines.length))) return fx; }
    if (!isGe) return null;
    if (more.make) return more.make(s.dkey.slice(3), s.level, [...s.types]);
    if (more.error) return { error: more.error };
    startMore();
    return { loading: true };
  };
  // フィルターの段の数値に出すスキル(左の枠の区切りと同じ。poe1Blocks と同じ決め方): ジェム自身のスキルと、名前を見出しにして出す2つ目のスキル。
  // ヴァールのスキルを1つ目に持つジェムは、ゲームと同じく、ふつうのスキルが先。g: 数値を読む物、lv: レベル、tag: 見出し、
  // ok: ゲームでサポートを付けられるスキルか(2つ目がサポートの効果の物は、付けたサポートでは変わらない)
  const calcUnits = s => {
    const g = !s || isGeSkill(s) ? null : gemOf(s);
    if (!g) return null;
    const lv = poe1Level(g, s.level, s.max), sec = g.secondary_granted_effect && byGe.get(g.secondary_granted_effect), ok = s.supOk || [true, false];
    const own = { g, lv, tag: "", ok: ok[0] };
    if (!sec || (sec.is_support && (!sec.display_name || sec.display_name === g.display_name))) return [own];
    const name = x => (x.active_skill && x.active_skill.display_name) || x.display_name || "";
    const other = { g: sec, lv: poe1Level(sec, lv), tag: name(sec), ok: !sec.is_support && ok[1] };
    return levelValues(g, lv).get("vaal") ? [{ ...other, tag: "" }, { ...own, tag: name(g) || nameOf(s) }] : [own, other];
  };
  const d = { ui, effects, calcUnits, gemOf };
  return {
    text: () => "",
    effects,
    warn: () => [uiWarn(ui, uiR.error), graftR.error ? "グラフトの表を読み込めなかったため、グラフトのスキルの装備条件が、ゲームと違う値になります(" + (graftR.error.message || graftR.error) + ")" : "",
      textR.error ? "効果の文の型を読み込めなかったため、一部の効果の文が表示されません(" + (textR.error.message || textR.error) + ")" : ""].filter(Boolean).join("。"),
    ui,
    // サポートの名前の欄に出す装備条件のレベル: 一番低いジェムレベル(使い始められるレベル)の値
    badge: s => { const g = gemOf(s), n = g ? firstReqLevel(g) : 0; return n > 0 ? "LV" + n : ""; },
    numbers: (m, sups, calc) => poe1Numbers(m, sups, calc, d),
    gemOf, calcUnits, byGe,   // DB を作る道具が使う
  };
}
// 一番低いジェムレベル(装備条件のレベルの値がある、一番低いレベル)。どのレベルにも値が無い物は、一番低いレベル
function firstReqKey(g) {
  const pl = g.per_level || {}, keys = Object.keys(pl).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  const k = keys.find(x => levelValues(g, x).get("required_level") > 0);
  return k !== undefined ? String(k) : keys.length ? String(keys[0]) : "";
}
// 一番低いジェムレベルの装備条件のレベル(詳細の装備条件と同じく、全部のレベルで同じ値(static)も読む。例: 重荷サポートは 1)。値が無い物は 0(名前の欄に出さない)
function firstReqLevel(g) {
  const k = firstReqKey(g), n = k ? levelValues(g, k).get("required_level") : 0;
  return n > 0 ? n : 0;
}
// POE1 のジェム(とジェムのデータにあるスキル)の説明の中身。2つ目のスキルを持つジェムは、PoB と同じ形にする:
// 名前の無いサポート(例: ベインの呪いのサポート)は効果の文を1つ目に足し、それ以外は名前を見出しにして後ろに出す。
// ヴァールのスキル(ソウルを使うスキル)を1つ目に持つジェムは、ゲームと同じく、ふつうのスキルを先に出す
function poe1Blocks(ui, byGe, g, s, graft) {
  const lv = poe1Level(g, s.level, s.max), isGe = isGeSkill(s);
  const props = (x, l) => ui ? poe1Props(ui, x, l) : [];
  // 装備条件は、そのジェムを使い始められる条件(POE2 と同じ): 一番低いジェムレベルの値(ヴァールのジェムも、ジェム自身の値)。
  // ジェムでないスキルには出さない。グラフトのスキルは、グラフトの表の値
  const req = isGe ? null : { g, lv: firstReqKey(g) || lv, graft: graft && graft.isGraft(g) ? graft : null };
  const main = { props: props(g, lv), sections: [{ label: "", props: [], lines: poe1Lines(g, lv) }] };
  let blocks = [main];
  const sec = g.secondary_granted_effect && byGe.get(g.secondary_granted_effect);
  if (sec) {
    const slv = poe1Level(sec, lv);
    const name = x => (x.active_skill && x.active_skill.display_name) || x.display_name || "";
    if (sec.is_support && (!sec.display_name || sec.display_name === g.display_name)) main.sections[0].lines.push(...poe1Lines(sec, slv));
    else {
      const raw = sec.is_support ? sec.support_gem && sec.support_gem.support_text : sec.active_skill && sec.active_skill.description;
      const desc = isDevText(raw) ? "" : plain(raw), sections = [{ label: "", props: [], lines: poe1Lines(sec, slv) }];
      if (levelValues(g, lv).get("vaal")) blocks = [{ desc, props: props(sec, slv), sections }, { heading: name(g) || nameOf(s), desc: s.desc || "", props: props(g, lv), sections: main.sections }];
      else blocks.push({ heading: name(sec), desc, props: props(sec, slv), sections });
    }
  }
  // 「レベル N の値」は、レベルが上がるジェムだけに出す。装備条件は「レベル N の値」とは別に、タグの下に出す
  return { level: Object.keys(g.per_level || {}).length > 1 && gemMax(g, s.max) > 1 ? lv : null, blocks, req: ui && req ? poe1ReqRows(ui, req) : [] };
}
// POE1 の装備条件の行。グラフトのスキルは、グラフトの表のレベルだけ(グラフトには能力値の条件が無い)。ほかは、ジェムのそのレベルの値
function poe1ReqRows(ui, req) {
  const r = propRows(ui), rv = levelValues(req.g, req.lv), parts = [], L = r.t("Level");
  const lvReq = req.graft ? req.graft.level(req.lv) : rv.get("required_level"), need = req.graft ? {} : rv.dict("stat_requirements");
  if (lvReq > 0 && L) parts.push(L + " " + lvReq);
  for (const [k, id] of [["str", "StrengthShort"], ["dex", "DexterityShort"], ["int", "IntelligenceShort"]]) { const n = r.t(id); if (need[k] > 0 && n) parts.push(n + " " + need[k]); }
  r.add("ItemRequirementsLabel", parts.join("、"));
  return r.rows;
}
// レベル: アセンダンシーのスキルはツリーに書かれたレベル。ジェムは 20。ジェムの最高レベル(データの base_item.max_level)が
// 20 より低い物は、その最高レベル(例: エンパワーは 3、覚醒のサポートは 5、ポータルは 1)。データにそのレベルの値が無い物は、それ以下で一番高いレベル。
// ただし、ユニーク装備が与えるスキル(例: デスオーラ)は、データの上ではレベルが上がらないジェム(最高レベル 1)で、値はレベル 1 と、装備が与えるレベルの分しか無い。
// ジェムとして手に入る物は、レベルが上がらなくても、レベル 2 以上の値がある(ポータルは 1〜10)。
// そのため、最高レベルが 1 で、レベル 2 の値が無い物は、20 以下で一番高いレベル(装備が与えるレベル)にする
const gemMax = (g, max) => {
  const m = max || (g.base_item && g.base_item.max_level) || 20;
  return m === 1 && !(g.per_level || {})[2] ? 20 : Math.min(20, m);
};
function poe1Level(g, want, max) {
  const pl = g.per_level || {};
  return want && pl[want] ? String(want) : pickLevel(Object.keys(pl), gemMax(g, max));
}
// POE1 の日本語の効果の文の型(go-pob-data)。1回だけ読み、ジェムでないスキルの効果の文(loadPoe1SkillEffects)と、
// RePoE のデータに文が入っていない効果の文(poe1ExtraMaker)で使う。
// base(同じ点数のファイルの一覧): その中で、ほかのファイルが読み込んでいる元のファイル
let poe1TextP = null;
function loadPoe1Text() {
  if (!poe1TextP) poe1TextP = (async () => {
    const ver = await pobVersion("poe1");
    const [files, handlers] = await Promise.all([pobTranslations(ver), getJson(SOURCES.poe1.valueHandlers)]);
    const d = makeDescriber(files, handlers), names = Object.keys(files);
    // ファイルごとに、読み込む全部のファイル(自分も含む)
    const reach = new Map(names.map(n => {
      const seen = new Set(), todo = [n];
      while (todo.length) { const x = todo.pop(); if (seen.has(x) || !files[x]) continue; seen.add(x); for (const i of files[x].includes) todo.push(d.includeName(i)); }
      return [n, seen];
    }));
    return { ver, d, names, base: best => best.find(n => best.every(m => reach.get(m).has(n))) || best[0] };
  })().catch(e => { poe1TextP = null; throw e; });
  return poe1TextP;
}
// ジェムのデータに書かれた、効果の文のファイルの名前(例: 「stat_translations/skill」→「skill」)
const textFileOf = g => String(g.stat_translation_file || "").split("/").pop().replace(/\.[^.]+$/, "");
// RePoE の日本語の gems.json に文が入っていない効果の文を、go-pob-data の文の型で補う。RePoE のデータは、一番低いレベルで文が表示されない
// (レベルで変わる値が 0 の)ジェムには、どのレベルの文も入っていない(ゲームでは、値が 0 でないレベルで文が表示される。例: エンパワーサポートの
// 「サポートされたスキルジェムのレベル +2」、カリングストライクサポートの「サポートされたスキルのダメージが38%増加する」)。
// 返す関数(ジェム, レベル) → [{ ids: 値の id, lines: 文 }](ゲームの表示の順)。そのレベルで値が 0 でない効果のうち、
// RePoE の文(決まった値の文と、そのレベルの文)のどれにも入っていない物だけ。
// 文のファイル: ジェムのデータに書かれたファイルと同じ名前のファイル(「名前」か「名前_stat_descriptions」)。同じ名前のファイルが無い時
// (今は、サポートジェムのファイル)は、そのファイルを使うジェムの RePoE の文と、同じ文を一番多く作れるファイル(同じ数の時は、
// ほかのファイルが読み込んでいる元のファイル)。コードにファイルの名前を書かない。同じ文を1つも作れない時は、補わない
let poe1Extra = null;
function poe1ExtraMaker(full, text) {
  const { d, names, base } = text, norm = t => trLines(t).join("\n");
  const textsOf = (g, lv) => Object.assign({}, g.static && g.static.stat_text, ((g.per_level || {})[lv] || {}).stat_text);
  const picked = new Map(), memo = new Map();
  const pick = f => {
    if (picked.has(f)) return picked.get(f);
    let file = names.find(n => n === f) || names.find(n => n === f + "_stat_descriptions") || "";
    if (!file && f) {
      const score = new Map(names.map(n => [n, 0]));
      for (const g of Object.values(full)) {
        if (textFileOf(g) !== f) continue;
        const lv = poe1Level(g), have = new Set(Object.values(textsOf(g, lv)).filter(Boolean).map(norm));
        if (!have.size) continue;
        const vals = statSetValues(g, lv);
        for (const n of names) for (const r of d.describe(n, vals)) if (have.has(norm(r.text))) score.set(n, score.get(n) + 1);
      }
      const max = Math.max(0, ...score.values());
      if (max > 0) file = base(names.filter(n => score.get(n) === max));
    }
    picked.set(f, file);
    return file;
  };
  return (g, lv) => {
    const key = g._ge + "\u0000" + lv;
    if (memo.has(key)) return memo.get(key);
    const file = pick(textFileOf(g)), covered = new Set(Object.keys(textsOf(g, lv)).flatMap(k => k.split("\n")));
    const out = !file ? [] : d.describe(file, statSetValues(g, lv))
      .map(r => ({ ids: r.key.split("\n"), lines: isDevText(r.text) ? [] : trLines(r.text) }))
      .filter(x => x.lines.length && !x.ids.some(id => covered.has(id)));
    memo.set(key, out);
    return out;
  };
}
// POE1 のジェムでないスキル(アセンダンシーのスキル)の効果の文。数値はゲームの表、文の型は日本語の訳(どちらも go-pob-data)。
// ジェムでないスキルが、どの文のファイルを使うかは POE1 のデータに書かれていないので、データから決める(コードにファイルの名前を書かない):
// ゲームがスキルに使うファイル(ジェムのデータに書かれている物)の中で、そのスキルの値の文を一番多く持つファイル。
// 同じ数のファイルが複数ある時は、ほかのファイルが読み込んでいる元のファイル
async function loadPoe1SkillEffects(skillFiles, ui) {
  const { ver, d, names, base } = await loadPoe1Text();
  const table = name => firstOk(SOURCES.pob.files.map(b => b + ver + "/raw/" + name + ".json.gz"), getGzipJson);
  const [effects, statSets, levels, stats, effectLevels, costTypes] = await Promise.all([
    table("GrantedEffects"), table("GrantedEffectStatSets"), table("GrantedEffectStatSetsPerLevel"), table("Stats"),
    ui ? table("GrantedEffectsPerLevel") : [], ui ? table("CostTypes") : []]);
  // 選ぶ候補(go-pob-data のファイルの名前は「ジェムのデータの名前_stat_descriptions」)。1つも合わない時は、全部のファイルから選ぶ
  const fit = names.filter(n => [...(skillFiles || [])].some(f => n === f || n === f + "_stat_descriptions"));
  const cands = fit.length ? fit : names;
  const geById = new Map(effects.map(r => [r.Id, r]));
  const bySet = new Map();
  for (const r of levels) { if (!bySet.has(r.StatSet)) bySet.set(r.StatSet, new Map()); bySet.get(r.StatSet).set(String(r.GemLevel), r); }
  const statId = k => stats[k] && stats[k].Id;
  const perLevel = new Map(effectLevels.map(r => [r.GrantedEffect + "|" + r.Level, r]));
  // 数値の欄: ゲームの表の値を RePoE と同じ形にして、ジェムと同じ作りで出す
  const propsOf = (g, lv, row, types) => {
    const pr = perLevel.get(g._key + "|" + lv);
    if (!ui || !pr) return [];
    const pos = v => v > 0 ? v : undefined, nz = v => v ? v : undefined;
    const costs = {};
    (pr.CostTypes || []).forEach((t, i) => { const c = costTypes[t]; if (c && c.Id) costs[c.Id] = (pr.CostAmounts || [])[i]; });
    const st = { costs, cooldown: pos(pr.Cooldown), stored_uses: pos(pr.StoredUses), attack_speed_multiplier: nz(pr.AttackSpeedMultiplier),
      reservations: { mana_flat: pos(pr.ManaReservationFlat), mana_percent: pos(pr.ManaReservationPercent / 100), life_flat: pos(pr.LifeReservationFlat), life_percent: pos(pr.LifeReservationPercent / 100) },
      vaal: pr.VaalSouls > 0 ? { souls: pr.VaalSouls, stored_uses: pr.VaalStoredUses } : undefined };
    if (row) Object.assign(st, { damage_multiplier: nz(row.BaseMultiplier), crit_chance: pos(row.SpellCritChance), damage_effectiveness: row.DamageEffectiveness ? Math.floor(row.DamageEffectiveness / 100) : undefined });
    return poe1Props(ui, { is_support: g.IsSupport, cast_time: g.CastTime, active_skill: { types }, static: st }, null);
  };
  return (geId, want, types) => {
    const g = geById.get(geId);
    if (!g) return null;
    const ss = statSets[g.StatSet1], rows = bySet.get(g.StatSet1) || new Map();
    const lv = want && rows.has(String(want)) ? String(want) : pickLevel([...rows.keys()]);
    const row = lv ? rows.get(lv) : null;
    // 値(id → 数): 決まった値、印(値は1)、そのレベルの値(小数で持つ値は、そのレベルで計算済みの値を使う)
    const vals = new Map();
    const add = (keys, nums) => (keys || []).forEach((k, i) => { const id = statId(k), v = nums ? nums[i] : 1; if (id && typeof v === "number") vals.set(id, (vals.get(id) || 0) + v); });
    if (ss) { add(ss.ConstantStats, ss.ConstantStatsValues); add(ss.ImplicitStats); }
    if (row) { add(row.FloatStats, row.BaseResolvedValues); add(row.AdditionalStats, row.AdditionalStatsValues); add(row.AdditionalFlags); }
    const ids = [...vals.keys()].filter(id => vals.get(id));
    let best = [], max = -1;
    for (const n of cands) {
      const c = ids.filter(id => d.lookup(n, id)).length;
      if (c > max) { max = c; best = [n]; } else if (c === max) best.push(n);
    }
    const file = base(best);
    const lines = d.describe(file, vals).flatMap(r => trLines(r.text));
    return { level: rows.size > 1 ? lv : null, blocks: [{ props: propsOf(g, lv, row, types || []), sections: [{ label: "", props: [], lines }] }], file };
  };
}
// 「.json.gz」の表: gzip を解いて読む(配信元が解いて送ってきた時は、そのまま読む)
async function getGzipJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " (" + r.status + ")");
  let u8 = new Uint8Array(await r.arrayBuffer());
  if (u8[0] === 0x1f && u8[1] === 0x8b) u8 = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  return JSON.parse(new TextDecoder("utf-8").decode(u8));
}
// 効果の文: 決まった値の文と、レベルごとの文を、ゲームの表示の順に並べる。書き方の印([Key|文字] など)は外し、開発用の文([DNT] など)は出さない。
// keep(値の id の一覧) を渡した時は、それが真になる文だけ(数値に入らない効果の文を出す時)
// RePoE のデータに文が入っていない効果の文(poe1ExtraMaker)は、ゲームの表示の順(tooltip_order)にその効果がある時はその場所に、無い時は後ろに出す
function poe1Lines(g, lv, keep) {
  const pl = g.per_level || {};
  const per = (lv && pl[lv] && pl[lv].stat_text) || {}, st = (g.static && g.static.stat_text) || {};
  const extra = poe1Extra && g._ge ? poe1Extra(g, lv) : [], used = new Set();
  const put = x => { used.add(x); if (!keep || keep(x.ids)) lines.push(...x.lines); };
  const seen = new Set(), lines = [];
  for (const k of [...(g.tooltip_order || []), ...Object.keys(st), ...Object.keys(per)]) {
    if (seen.has(k)) continue;
    seen.add(k);
    const ids = String(k).split("\n"), t = per[k] !== undefined && per[k] !== null ? per[k] : st[k];
    if (t === undefined || t === null) {
      const x = extra.find(e => !used.has(e) && e.ids.every(id => ids.includes(id)));
      if (x) put(x);
      continue;
    }
    if (keep && !keep(ids)) continue;
    if (t && !isDevText(t)) lines.push(...trLines(t));
  }
  for (const x of extra) if (!used.has(x)) put(x);
  return lines;
}

// ---- 数値の欄(コスト・クールダウン・装備条件など)。並べる順は PoB の説明と同じ。名前と書き方は、ゲーム画面の文の表から取る ----
// ゲーム画面の文(Id → 日本語、行の番号 → 日本語、英語の文 → 日本語)と、コストの種類(表の順。書き方と、割る数)。
// 英語の文で探すのは、Id が番号だけの文(用語の説明の見出し。例: 「Area of Effect:」→「効果範囲:」)
async function loadUiText(src) {
  const [csText, ctText] = await Promise.all([getText(src.clientStrings), getText(src.costTypes)]);
  const byId = new Map(), byRow = new Map(), byText = new Map();
  for (const r of csvObjects(csText)) {
    const t = plain(r["Text (Japanese)"] || r.Text || "");
    if (r.Id && !byId.has(r.Id)) byId.set(r.Id, t);
    if (r.Text && !byText.has(r.Text)) byText.set(r.Text, t);
    byRow.set(r.rownum, t);
  }
  const costs = csvObjects(ctText).filter(r => r.Id).map(r => {
    const raw = r["FormatText (Japanese)"] || r.FormatText || "";
    return { id: r.Id, fmt: isDevText(raw) ? "" : plain(raw), div: Number(r.Divisor) || 1 };
  });
  return { byId, byRow, byText, costs, missing: new Set() };
}
// POE1 のグラフトのスキルの装備条件。グラフトの表(BrequelGrafts)が指すジェム(SkillGems)の経験値の種類(今は GemProgressionGraftSkill)を
// 使うジェムを、グラフトのスキルとする。必要なレベルは、スキルレベルごとの表(BrequelGraftGrantedSkillLevels)の値
// (同じスキルレベルの行が複数ある時は、一番低い値)。グラフトには、能力値の条件が無い(装備の能力値の表 ComponentAttributeRequirements に無い)
async function loadGraftReq(src) {
  const [gText, sgText, xtText, lvText] = await Promise.all([getText(src.grafts), getText(src.skillGems), getText(src.expTypes), getText(src.graftLevels)]);
  const gems = new Map(csvObjects(sgText).map(r => [r.rownum, r])), expIds = new Map(csvObjects(xtText).map(r => [r.rownum, r.Id]));
  const types = new Set(), need = new Map();
  for (const r of csvObjects(gText)) { const sg = gems.get(r.SkillGem), t = sg && expIds.get(sg.ItemExperienceType); if (t) types.add(t); }
  for (const r of csvObjects(lvText)) {
    const sl = Number(r.SkillLevel), rl = Number(r.RequiredLevel);
    if (sl > 0 && rl > 0 && !(need.get(sl) <= rl)) need.set(sl, rl);
  }
  if (!types.size || !need.size) throw new Error("表の形が変わりました");
  return { isGraft: g => !!g.base_item && types.has(g.base_item.experience_type), level: lv => need.get(Number(lv)) || 0 };
}
// 一部の名前が見つからない時(ゲームの表の形が変わった時)と、表を読めなかった時は、詳細の下に知らせる
function uiWarn(ui, err) {
  if (err) return "数値の名前を読み込めませんでした(" + (err.message || err) + ")";
  if (ui && ui.missing.size) return "数値の名前の一部が見つかりませんでした(" + [...ui.missing].join("、") + ")";
  return "";
}
// 小数の計算の誤差(例: 0.7 ÷ 0.8 = 0.8749999…、2.01 × 10000 = 20099.999…)で、丸め・切り捨ての結果が 1 ずれないように、ごく小さい値を足して丸める
const EPS = 1e-9;
const num2 = v => String(Math.round(v * 100 + EPS) / 100);   // 小数2桁まで(後ろの0は付けない)
const fix2 = v => (Math.round(v * 100 + EPS) / 100).toFixed(2);   // 小数2桁(後ろの0も付ける)
const fill = (tpl, ...v) => String(tpl || "").replace(/\{(\d+)\}/g, (m, i) => v[i] !== undefined ? String(v[i]) : m);
// そのレベルの値。レベルごとの値が無い物は、決まった値(RePoE の static)。辞書の形の値(コストなど)は、項目ごとに合わせる
function levelValues(x, lv) {
  const has = v => v !== undefined && v !== null;
  const st = x.static || {}, pl = (lv && x.per_level && x.per_level[lv]) || {};
  return {
    get: k => has(pl[k]) ? pl[k] : st[k],
    dict: k => {
      const a = st[k] || {}, b = pl[k] || {}, o = {};
      for (const n of new Set([...Object.keys(a), ...Object.keys(b)])) { const v = has(b[n]) ? b[n] : a[n]; if (has(v)) o[n] = v; }
      return o;
    },
  };
}
// 数値の欄の行を作る。名前がゲーム画面の文に無い行は出さず、知らせに入れる
function propRows(ui) {
  const rows = [];
  const t = id => { const v = ui.byId.get(id); if (v === undefined) { ui.missing.add(id); return ""; } return v; };
  return {
    rows, t,
    // 行 = [名前, 値, ゲーム画面の文の Id](Id は、フィルターの段の数値で、どの数値の行かを見分けるのに使う)
    add(id, value) { const k = t(id).replace(/[:：]\s*$/, ""); if (k && value) rows.push([k, String(value), id]); },
    wide(value) { if (value) rows.push([null, String(value)]); },
    cooldown(v) {
      const cd = v.get("cooldown"), uses = v.get("stored_uses");
      if (cd) this.add("ItemDisplaySkillGemCooldownTime", uses > 1 ? fill(t("ItemDisplaySkillGemCooldownValueCount"), fix2(cd / 1000), uses) : fill(t("ItemDisplaySkillGemCooldownValue"), fix2(cd / 1000)));
    },
  };
}
// コスト・リザーブ: コストの種類の表の順に、ゲームの書き方で並べる
function costText(ui, dict) {
  const out = [];
  for (const id of Object.keys(dict)) if (!ui.costs.some(c => c.id === id)) ui.missing.add("CostTypes:" + id);
  for (const c of ui.costs) if (c.fmt && dict[c.id] !== undefined && dict[c.id] !== null) out.push(fill(c.fmt, num2(dict[c.id] / c.div)));
  return out.join("、");
}
// POE1: RePoE の gems.json の1つの効果の、そのレベルの数値(装備条件は poe1ReqRows)。
// opt.speed: アタックスピード・アタックダメージが基本の 100% の時も出す(フィルターの段の数値で、サポートを付けた前後を比べる時)
function poe1Props(ui, g, lv, opt = {}) {
  const v = levelValues(g, lv), r = propRows(ui), types = (g.active_skill && g.active_skill.types) || [];
  const res = v.dict("reservations");
  const resText = costText(ui, Object.fromEntries([["Mana", res.mana_flat], ["ManaPercent", res.mana_percent], ["Life", res.life_flat], ["LifePercent", res.life_percent]].filter(x => x[1])));
  if (g.is_support) {
    const m = v.get("cost_multiplier");
    if (m != null && m !== 100) r.add("ItemDisplaySkillGemManaMultiplier", m + "%");
    r.add("ItemDisplaySkillGemManaReservationOverride", resText);
    r.cooldown(v);
  } else {
    r.add("ItemDisplaySkillGemManaReserved", resText);
    r.add("ItemDisplaySkillGemManaCost", costText(ui, v.dict("costs")));
    r.cooldown(v);
    const vaal = v.get("vaal");
    if (vaal && vaal.souls) {
      r.add("ItemDisplaySkillGemSoulsPerUse", vaal.souls);
      if (vaal.stored_uses) r.wide(fill(r.t(vaal.stored_uses > 1 ? "ItemDisplaySkillGemSoulsCanStoreUses" : "ItemDisplaySkillGemSoulsCanStoreUse"), vaal.stored_uses));
    }
    if (types.includes("Attack")) {
      const as = v.get("attack_speed_multiplier"), dm = v.get("damage_multiplier");
      if (as || opt.speed) r.add("ItemDisplaySkillGemAttackSpeedMultiplier", fill(r.t("PercentageOfBase"), num2(100 + (as || 0))));
      if (dm || opt.speed) r.add("ItemDisplaySkillGemAttackDamageEffectiveness", fill(r.t("PercentageOfBase"), num2(100 + (dm || 0) / 100)));
    } else if (g.cast_time != null) {
      r.add("ItemDisplaySkillGemCastTime", g.cast_time > 0 ? fill(r.t("ItemDisplaySkillGemCastTimeValue"), fix2(g.cast_time / 1000)) : r.t("SkillIsInstant"));
    }
    const crit = v.get("crit_chance"), de = v.get("damage_effectiveness");
    if (crit) r.add("ItemDisplaySkillGemCriticalStrikeChance", fix2(crit / 100) + "%");
    if (de) r.add("ItemDisplaySkillGemDamageEffectiveness", (100 + de) + "%");
  }
  return r.rows;
}
// POE2: RePoE の skills.json の1つのスキルの、そのレベルの数値。会心率とアタックダメージは、効果のまとまりごとに出す(poe2Sections)。
// opt.speed: アタックスピードが基本の 100% の時も出す(フィルターの段の数値で、サポートを付けた前後を比べる時)。
// opt.reserveMore: スピリットのほかのリザーブの文(サポートが、スピリットの代わりにライフをリザーブさせる時)
function poe2Props(ui, def, lv, opt) {
  const v = levelValues(def, lv), r = propRows(ui), types = (def.active_skill && def.active_skill.types) || [];
  const res = v.dict("reservations"), sp = r.t("ItemDisplayGemReservationSpirit");
  const spirit = [res.spirit && sp ? res.spirit + " " + sp : "", opt.reserveMore].filter(Boolean).join("、");
  if (def.support_gem) {
    const m = v.get("cost_multiplier");
    if (m != null && m !== 100) r.add("ItemDisplaySkillGemCostMultiplier", m + "%");
    r.add("ItemDisplaySkillGemReservationFromSupport", spirit);
  } else {
    r.add("ItemDisplaySkillGemManaReserved", spirit);
    r.add("ItemDisplaySkillGemManaCost", costText(ui, v.dict("costs")));
  }
  r.cooldown(v);
  if (types.includes("Attack")) {
    const as = v.get("attack_speed_multiplier");
    if (as || opt.speed) r.add("ItemDisplaySkillGemAttackSpeedMultiplier", fill(r.t("PercentageOfBase"), num2(100 + (as || 0))));
  } else if (opt.castTime && !def.support_gem && def.cast_time != null) {
    r.add("ItemDisplaySkillGemCastTime", def.cast_time > 0 ? fill(r.t("ItemDisplaySkillGemCastTimeValue"), fix2(def.cast_time / 1000)) : r.t("SkillIsInstant"));
  }
  if (opt.req) r.add("ItemRequirementsLabel", opt.req);
  return r.rows;
}
// 値を出すレベル: cap(ふつうは 20)。データに cap の値が無い物は、cap 以下で一番高いレベル
function pickLevel(keys, cap = 20) {
  const n = keys.map(Number).filter(Number.isFinite);
  if (!n.length) return null;
  const le = n.filter(x => x <= cap);
  return String(le.length ? Math.max(...le) : Math.min(...n));
}
// POE2: 説明の文はゲームの表、効果の数値の文は go-pob-data の訳から作る。片方だけ読めた時は、読めた方を出す
async function loadDetailsPoe2() {
  const s = SOURCES.poe2;
  // スキルの効果の表の行の番号は、一覧を作る時に読んだ物を使う(読めていない時だけ、ここで読む)
  const loaded = cache.poe2 && cache.poe2.geRowById;
  const geRowP = loaded ? Promise.resolve(loaded) : getText(s.grantedEffects).then(t => new Map(csvObjects(t).map(r => [r.Id, r.rownum])));
  const textPart = Promise.all([getText(s.activeSkills), geRowP, getText(s.gemEffects)]).then(([asText, geRow, gfText]) => {
    const desc = new Map(), name = new Map(), weapon = new Map();
    const rows = csvObjects(asText);
    // 説明の日本語の訳がまだ無い行(日本語の欄が英語のままの行)は、同じ英語の説明を持つ行の訳が1つに決まる時だけ、その訳を使う
    // (2026-12-12 ユーザー「進めて」。POE2 1.0 の、倒した時に発動するフレッシュチャンク。出血・切り裂きで発動する物には、同じ英語の説明の訳がある)
    const jaOfEn = new Map();
    for (const r of rows) if (r.Description && hasJa(r["Description (Japanese)"])) (jaOfEn.get(r.Description) || jaOfEn.set(r.Description, new Set()).get(r.Description)).add(r["Description (Japanese)"]);
    for (const r of rows) {
      let d = r["Description (Japanese)"];
      const tr = jaOfEn.get(r.Description);
      if (d && !hasJa(d) && tr && tr.size === 1) d = [...tr][0];
      if (d) desc.set(r.Id, plain(d));
      const n = contextSlot(stripSlot(plain(r["DisplayedName (Japanese)"] || "")), cache.poe2 && cache.poe2.tagName);
      if (n) name.set(r.Id, n);
      if (/^\d+$/.test(r.WeaponRequirements || "")) weapon.set(r.Id, r.WeaponRequirements);
    }
    const supText = new Map();
    for (const r of csvObjects(gfText)) if (r["SupportText (Japanese)"] && !supText.has(r.GrantedEffect)) supText.set(r.GrantedEffect, plain(r["SupportText (Japanese)"]));
    return {
      text: x => x.asid ? (desc.get(x.asid) || "") : x.ge ? (supText.get(geRow.get(x.ge)) || "") : "",
      desc: id => desc.get(id) || "", name: id => name.get(id) || "", weapon: id => weapon.get(id),
    };
  });
  const reqPart = Promise.all([getText(s.itemExperience), getText(s.weaponReq), getText(s.wieldable), getText(s.itemClasses), getText(s.itemClassCategories)])
    .then(([xpText, wrText, wcText, icText, iccText]) => {
      const xp = new Map();
      for (const r of csvObjects(xpText)) { if (!xp.has(r.ItemExperienceType)) xp.set(r.ItemExperienceType, []); xp.get(r.ItemExperienceType).push([+r.ItemCurrentLevel, +r.Level]); }
      const wr = new Map(csvObjects(wrText).map(r => [r.rownum, r]));
      const wc = new Map(csvObjects(wcText).map(r => [r.rownum, r.ItemClass]));
      const ic = new Map(csvObjects(icText).map(r => [r.rownum, r]));
      const icc = new Map(csvObjects(iccText).map(r => [r.rownum, plain(r["Text (Japanese)"] || r.Text || "")]));
      return {
        // ジェムのレベル → 装備条件のレベル(そのレベルまでで一番高い値。PoB と同じ)
        level: (type, lv) => { let m = 0; for (const [g, p] of xp.get(String(type)) || []) if (g <= lv && p > m) m = p; return m; },
        // ジェムの最高レベル(経験値の種類の表で、一番高いレベル)
        maxLevel: type => { let m = 0; for (const [g] of xp.get(String(type)) || []) if (g > m) m = g; return m; },
        // 武器: ゲームの文がある物はその文、無い物は使える武器の種類の名前
        weapon: (row, ui) => {
          const w = wr.get(String(row));
          if (!w) return "";
          if (/^\d+$/.test(w.String || "")) return (ui && ui.byRow.get(w.String)) || "";
          const names = [];
          for (const k of numList(w.WieldableClasses)) {
            const c = ic.get(String(wc.get(String(k))));
            const n = c && (icc.get(c.ItemClassCategory) || plain(c["Name (Japanese)"] || c.Name || ""));
            if (n && !names.includes(n)) names.push(n);
          }
          return names.join("、");
        },
      };
    });
  // サポートの装備条件のレベルの補い(2026-12-09 ユーザー「一緒に進めて」): スキルの一番低いレベルの ActorLevel。
  // MinLevelReq より大きい物だけ使う(今はザロクの反逆だけ。MinLevelReq は 1、ActorLevel は 65)
  const lvPart = Promise.all([getText(s.effectsPerLevel), geRowP]).then(([t, geRow]) => {
    const low = new Map();   // スキルの効果の表の行の番号 → [一番低いレベル, その ActorLevel]
    for (const r of csvObjects(t)) { const lv = +r.Level, cur = low.get(r.GrantedEffect); if (!cur || lv < cur[0]) low.set(r.GrantedEffect, [lv, +r.ActorLevel || 0]); }
    return x => { const v = x.ge ? low.get(geRow.get(x.ge)) : null; return v ? v[1] : 0; };
  });
  // 効果の文の日本語(RePoE の日本語の skills.json)。go-pob-data の日本語の文の型が無い効果に、英語の文の代わりに使う(2026-12-22 ユーザー「進めて」)。
  // 一覧を作った時の英語の効果のまとまり → 同じスキルの、同じ順の日本語の効果のまとまり(英語と日本語のファイルは、文のほかは同じ作り)
  const jaPart = getJson(s.skillsJa).then(ja => {
    const map = new Map(), c = cache.poe2;
    if (c) for (const x of [...c.skills, ...c.supports]) for (const [ge, d] of [[x.ge, x.def], ...(x.more || [])]) {
      const js = (ja[ge] && ja[ge].stat_sets) || [];
      ((d && d.stat_sets) || []).forEach((ss, i) => { if (js[i] && js[i].translation_file === ss.translation_file) map.set(ss, js[i]); });
    }
    return map;
  });
  const [tp, fp, up, rp, lp, jp] = await Promise.allSettled([textPart, loadPoe2Translator(), loadUiText(s), reqPart, lvPart, jaPart]);
  if (tp.status === "rejected" && fp.status === "rejected") throw tp.reason;
  const val = p => p.status === "fulfilled" ? p.value : null, msg = p => p.status === "rejected" ? String(p.reason && p.reason.message || p.reason) : "";
  const dt = { tr: val(fp), ui: val(up), txt: val(tp), req: val(rp), ja: val(jp) };
  // 効果の文の日本語のファイルが取得元に無い時(404・410)は、知らせを出さずに、今までどおり英語の文で補う。RePoE は、2026-05-30 から 12-22 まで、
  // このファイルを置いていなかった。無い間も DB の自動更新を止めないため(2026-12-22 ユーザー「進めて」(管理セッション))。
  // 有るのに読めない時(中身が壊れているなど)は、知らせる。getJson の誤りの文は「アドレス (状態の番号)」
  const jaGone = jp.status === "rejected" && / \((?:404|410)\)$/.test(msg(jp));
  return {
    text: dt.txt ? dt.txt.text : () => "",
    effects: x => dt.tr || dt.ui ? poe2Blocks(x, dt) : null,
    fxError: msg(fp),
    warn: () => [uiWarn(dt.ui, up.status === "rejected" ? up.reason : null), rp.status === "rejected" ? "装備条件を読み込めませんでした(" + msg(rp) + ")" : "",
      lp.status === "rejected" ? "装備条件のレベルの一部を読み込めませんでした(" + msg(lp) + ")" : "",
      jp.status === "rejected" && !jaGone ? "効果の文の日本語の訳を読み込めなかったため、一部の効果の文が英語で表示されます(" + msg(jp) + ")" : ""].filter(Boolean).join(" "),
    // サポートの名前の欄の印と、詳細の装備条件のレベル: MinLevelReq と ActorLevel の大きい方
    badge: x => { const a = lp.status === "fulfilled" ? lp.value(x) : 0; if (a > (x.minLv || 0)) x.minLv = a; return poe2Badge(x); },
    ui: dt.ui,
    numbers: (m, sups, calc) => poe2Numbers(m, sups, calc, dt),
    dt,   // DB を作る道具が使う
  };
}

// ---- 効果の文を作る(PoB と同じ手順: 値ごとに訳の項目を探し、条件に合う文の型に数値を入れる) ----
async function firstOk(urls, read) {
  let err;
  for (const u of urls) { try { return await read(u); } catch (e) { err = e; } }
  throw err;
}
async function getBuffer(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " (" + r.status + ")");
  return r.arrayBuffer();
}
const verParts = v => v.split(".").map(Number);
const cmpVer = (a, b) => { const x = verParts(a), y = verParts(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
// go-pob-data の Version の番号で、ゲームを見分ける: 3 以上が POE1、3 より小さい物が POE2(POE2 の正式版 1.0 なども、直さずに読める)。
// ゲームの Version(RePoE の記録の上2つ。例: 1.0.0.2.4 なら 1.0)のフォルダに日本語の文の型があれば、一覧(meta.json)にまだ載っていなくても、それを使う
// (効果の文の型を、ほかのデータと同じ Version にするため。2026-12-12 ユーザー「進めて」。POE2 1.0 の文の型は一覧に載る前から置かれていて、
// 一覧の 0.5 の文の型には 1.0 で増えた効果が無く、その効果の文が英語になっていた)。
// そのフォルダが無い時(go-pob-data がまだ作っていない時)と、日本語の文の型がまだ無い時は、今までどおり、一覧の中で一番新しい物を使う
async function pobVersion(game) {
  const meta = await firstOk(SOURCES.pob.meta.map(b => b + "meta.json"), getJson);
  const major = v => parseInt(v, 10), ofGame = v => Number.isFinite(major(v)) && (game === "poe1" ? major(v) >= 3 : major(v) < 3);
  const own = (await getText(SOURCES.pob.gameVersion[game]).catch(() => "")).trim().split(".").slice(0, 2).join(".");
  if (/^\d+\.\d+$/.test(own) && ofGame(own)) {
    const man = await firstOk(SOURCES.pob.meta.map(b => b + own + "/manifest.json"), getJson).catch(() => null);
    if (jpTextsPath(man)) return own;
  }
  const ver = (meta.versions || []).filter(ofGame).sort(cmpVer).pop();
  if (!ver) throw new Error((game === "poe1" ? "POE1" : "POE2") + " の Version が見つかりません");
  return ver;
}
// go-pob-data の Version のファイルの一覧(manifest.json)にある、日本語の効果の文の型のファイルの場所(無い時は空)
const jpTextsPath = man => (man && man.translationBundles && man.translationBundles[TR_LAYOUT] && man.translationBundles[TR_LAYOUT].jp) || "";
// その Version の日本語の効果の文の型(ファイルごとの文の型の集まり)
async function pobTranslations(ver) {
  const p = SOURCES.pob;
  const [mod, man] = await Promise.all([__importBrotli(p.brotli), firstOk(p.meta.map(b => b + ver + "/manifest.json"), getJson)]);
  const path = jpTextsPath(man);
  if (!path) throw new Error("効果の文のデータの形が変わりました");
  return decodeTranslations(await firstOk(p.files.map(b => b + ver + "/" + path), getBuffer), mod.BrotliDecode);
}
async function loadPoe2Translator() {
  const s = SOURCES.poe2;
  const [handlers, labelText, files] = await Promise.all([
    getJson(s.valueHandlers), getText(s.effectLabels).catch(() => ""), pobVersion("poe2").then(pobTranslations)]);
  const labels = new Map();
  if (labelText) for (const r of csvObjects(labelText)) if (r.Id) labels.set(r.Id, plain(r["Text (Japanese)"] || r.Text));
  const d = makeDescriber(files, handlers);
  return { describe: d.describe, hidden: d.hidden, tableText: d.tableText, label: l => Array.isArray(l) ? (labels.get(l[0]) || l[1] || l[0] || "") : "" };
}
// 訳のファイル: brotli で圧縮した msgpack。名前 → [項目の配列, 読み込む別のファイル, 表示しない値]。
// 項目 = [識別子, 値の id の配列, 未使用, 文の候補の配列]、文の候補 = [未使用, 文の型, 修飾子, 条件の配列, 数値の変換の配列]
function decodeTranslations(buf, BrotliDecode) {
  const out = BrotliDecode(new Int8Array(buf));
  const top = msgpackDecode(new Uint8Array(out.buffer, out.byteOffset, out.length));
  const files = Object.create(null);
  for (const name of Object.keys(top)) {
    const t = msgpackDecode(top[name]);
    files[name] = {
      descriptors: (t[0] || []).filter(Boolean).map(d => ({
        ids: d[1],
        list: d[3].map(l => ({ string: l[1], qualifier: l[2], conditions: l[3].map(c => ({ min: c[0], max: c[1], negated: c[2] })), handlers: l[4].map(h => ({ name: h[0], arg: h[1] })) })),
      })),
      includes: t[1] || [], noDescription: t[2] || [],
    };
  }
  return files;
}
function msgpackDecode(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), td = new TextDecoder("utf-8");
  let p = 0;
  const str = n => { const s = td.decode(u8.subarray(p, p + n)); p += n; return s; };
  const bin = n => { const b = u8.subarray(p, p + n); p += n; return b; };
  const arr = n => { const a = new Array(n); for (let i = 0; i < n; i++) a[i] = read(); return a; };
  const map = n => { const o = Object.create(null); for (let i = 0; i < n; i++) { const k = read(); o[k] = read(); } return o; };
  function read() {
    const t = u8[p++];
    if (t <= 0x7f) return t;
    if (t >= 0xe0) return t - 0x100;
    if ((t & 0xf0) === 0x80) return map(t & 0x0f);
    if ((t & 0xf0) === 0x90) return arr(t & 0x0f);
    if ((t & 0xe0) === 0xa0) return str(t & 0x1f);
    let v;
    switch (t) {
      case 0xc0: return null;
      case 0xc2: return false;
      case 0xc3: return true;
      case 0xc4: v = u8[p]; p += 1; return bin(v);
      case 0xc5: v = dv.getUint16(p); p += 2; return bin(v);
      case 0xc6: v = dv.getUint32(p); p += 4; return bin(v);
      case 0xca: v = dv.getFloat32(p); p += 4; return v;
      case 0xcb: v = dv.getFloat64(p); p += 8; return v;
      case 0xcc: return u8[p++];
      case 0xcd: v = dv.getUint16(p); p += 2; return v;
      case 0xce: v = dv.getUint32(p); p += 4; return v;
      case 0xcf: v = Number(dv.getBigUint64(p)); p += 8; return v;
      case 0xd0: v = dv.getInt8(p); p += 1; return v;
      case 0xd1: v = dv.getInt16(p); p += 2; return v;
      case 0xd2: v = dv.getInt32(p); p += 4; return v;
      case 0xd3: v = Number(dv.getBigInt64(p)); p += 8; return v;
      case 0xd9: v = u8[p]; p += 1; return str(v);
      case 0xda: v = dv.getUint16(p); p += 2; return str(v);
      case 0xdb: v = dv.getUint32(p); p += 4; return str(v);
      case 0xdc: v = dv.getUint16(p); p += 2; return arr(v);
      case 0xdd: v = dv.getUint32(p); p += 4; return arr(v);
      case 0xde: v = dv.getUint16(p); p += 2; return map(v);
      case 0xdf: v = dv.getUint32(p); p += 4; return map(v);
    }
    throw new Error("msgpack の読めない形(0x" + t.toString(16) + ")");
  }
  const value = read();
  if (p !== u8.length) throw new Error("msgpack の後ろに余分なデータがあります");
  return value;
}
// 値の組 → 文。探す順: そのファイル → 表示しない値 → 読み込む別のファイル(後ろから順に、その先まで)
function makeDescriber(files, handlerDefs) {
  const includeName = inc => { const i = inc.toLowerCase().indexOf("statdescriptions/"); return (i >= 0 ? inc.slice(i + 17) : inc).replace(/\.[^./]+$/, ""); };
  const index = new Map();
  for (const [name, f] of Object.entries(files)) {
    const byStat = new Map();
    f.descriptors.forEach((d, i) => { d.order = i; for (const id of d.ids) byStat.set(id, d); });
    // ファイルの名前は、大文字・小文字を区別しない(ゲームのファイルは区別しない。POE2 1.0 のスキュアーは、RePoE の名前が「Skewer」、
    // go-pob-data の名前が「skewer」で、見つからずに効果の文が英語になっていた。2026-12-12)
    index.set(name.toLowerCase(), { byStat, noDesc: new Set(f.noDescription), includes: f.includes.map(includeName) });
  }
  const memo = new Map();
  function lookup(fileName, stat, depth = 0, seen = new Set()) {
    fileName = String(fileName).toLowerCase();
    const key = fileName + "\u0000" + stat;
    if (depth === 0 && memo.has(key)) return memo.get(key);
    let r = null;
    const ix = index.get(fileName);
    if (ix && !seen.has(fileName)) {
      seen.add(fileName);
      if (ix.byStat.has(stat)) r = { desc: ix.byStat.get(stat), depth };
      else if (ix.noDesc.has(stat)) r = { hidden: true };
      else for (let k = ix.includes.length - 1; k >= 0 && !r; k--) r = lookup(ix.includes[k], stat, depth + 1, seen);
    }
    if (depth === 0) memo.set(key, r);
    return r;
  }
  const matches = (c, v) => (v >= (c.min ?? -Infinity) && v <= (c.max ?? Infinity)) !== c.negated;
  // 丸めは C の printf と同じ(2進数の実際の値で丸め、ちょうど半分の時は偶数の側)
  function roundFixed(v, p) {
    const s = Math.abs(v).toFixed(100), dot = s.indexOf(".");
    let digits = s.slice(0, dot) + s.slice(dot + 1, dot + 1 + p);
    const rest = s.slice(dot + 1 + p), first = rest.charCodeAt(0) - 48, lastKept = digits.charCodeAt(digits.length - 1) - 48;
    if (first > 5 || (first === 5 && (/[1-9]/.test(rest.slice(1)) || lastKept % 2 === 1))) {
      const a = digits.split("");
      let i = a.length - 1;
      while (i >= 0) { if (a[i] === "9") { a[i] = "0"; i--; } else { a[i] = String(+a[i] + 1); break; } }
      if (i < 0) a.unshift("1");
      digits = a.join("");
    }
    const intLen = digits.length - p;
    let out = (p > 0 ? digits.slice(0, intLen) + "." + digits.slice(intLen) : digits).replace(/^0+(?=\d)/, "");
    if (v < 0 && /[1-9]/.test(out)) out = "-" + out;
    return out;
  }
  function fmtNumber(n, sign) {
    let s;
    if (n.fixed) s = roundFixed(n.value, n.precision);
    else if (Number.isInteger(n.value)) s = String(n.value);
    else if (n.precision == null) s = String(Number(n.value.toPrecision(6)));
    else { s = roundFixed(n.value, n.precision); if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, ""); }
    return sign && n.value >= 0 ? "+" + s : s;
  }
  // table: 表だけに出す文の型(table_only)から選ぶ(下の tableText)
  function renderDesc(desc, values, table) {
    const variant = desc.list.find(l => (table ? l.qualifier === "table_only" : !l.qualifier) && l.conditions.every((c, i) => matches(c, values[i] ?? 0)));
    if (!variant) return null;
    const nums = values.map(v => ({ value: v ?? 0, precision: null, fixed: false }));
    for (const h of variant.handlers) {
      const n = nums[parseInt(h.arg, 10) - 1], def = handlerDefs[h.name];
      if (!n || !def || def.type !== "int") continue;
      if (h.name === "one_hundred_divide_by_value") n.value = 100 / n.value;
      else {
        if (def.multiplier != null) n.value *= def.multiplier;
        if (def.divisor != null) n.value /= def.divisor;
        if (def.addend != null) n.value += def.addend;
      }
      if (def.precision != null) n.precision = def.precision;
      if (def.fixed) n.fixed = true;
    }
    let next = 0;
    return variant.string.replace(/\{\{/g, "\u0001").replace(/\}\}/g, "\u0002")
      .replace(/\{(\d*)(?::([^}]*))?\}/g, (m, num, spec) => { const n = nums[num === "" ? next++ : parseInt(num, 10)]; return n ? fmtNumber(n, (spec || "").includes("+")) : m; })
      .replace(/\u0001/g, "{").replace(/\u0002/g, "}").replace(/%%/g, "%");
  }
  // 値(id → 数)から、表示の順に並べた文の一覧を作る
  function describe(fileName, stats) {
    const groups = new Map();
    for (const [id, v] of stats) {
      if (!v) continue;
      const r = lookup(fileName, id);
      if (r && !r.hidden && !groups.has(r.desc)) groups.set(r.desc, r.depth);
    }
    const out = [];
    for (const [desc, depth] of groups) {
      const text = renderDesc(desc, desc.ids.map(id => stats.get(id) ?? 0));
      if (text) out.push({ key: desc.ids.filter(id => stats.get(id)).join("\n"), text, depth, order: desc.order });
    }
    return out.sort((a, b) => (b.depth - a.depth) || (a.order - b.order));
  }
  // 値の id の組(ids)が、どれもゲームが表示しない値か(訳のファイルの「表示しない値」)
  const hidden = (fileName, ids) => ids.every(id => { const r = lookup(fileName, id); return !!(r && r.hidden); });
  // 普通の文の型がどれも当てはまらず、表だけに出す文の型(table_only)が当てはまる時の文(「名前@値」の「@」は空白にする)。無い時は null。
  // 普通の文の型が当てはまる時と、ids を全部含む文の型が無い時も null
  function tableText(fileName, ids, stats) {
    const r = lookup(fileName, ids[0]);
    if (!r || r.hidden || !ids.every(id => r.desc.ids.includes(id))) return null;
    const values = r.desc.ids.map(id => stats.get(id) ?? 0);
    if (renderDesc(r.desc, values) !== null) return null;
    const text = renderDesc(r.desc, values, true);
    return text === null ? null : text.replace(/@/g, " ");
  }
  return { describe, lookup, includeName, hidden, tableText };
}
// 文の中の書き方を外す: [Key|文字] → 文字、[Key] → Key、<tag>{文字} → 文字。括弧が欠けた印も外す(上の brokenMarkup)。改行で行を分ける
function trLines(text) {
  let s = String(text || "");
  for (let k = 0; k < 5; k++) { const t = s.replace(/<[^<>{}]+>\{([^{}]*)\}/g, "$1"); if (t === s) break; s = t; }
  s = brokenMarkup(s.replace(/\[([^\[\]|]+)\|([^\[\]]+)\]/g, "$2").replace(/\[([^\[\]|]+)\]/g, "$1"));
  return s.split(/\\n|\n/).map(x => x.trim()).filter(Boolean);
}
// RePoE の skills.json の効果のまとまり → 値(id → 数)。レベルの値が null の物は、決まった値のまま
function statSetValues(ss, level) {
  const st = (ss.static && ss.static.stats) || [], pl = ss.per_level && ss.per_level[String(level)], pls = (pl && pl.stats) || [];
  const vals = new Map();
  for (let i = 0; i < Math.max(st.length, pls.length); i++) {
    const base = st[i], ov = pls[i];
    const id = (ov && ov.id) || (base && base.id);
    const v = ov && ov.value !== undefined ? ov.value : base ? base.value : undefined;
    if (!id || v === undefined || v === null) continue;
    vals.set(id, (vals.get(id) || 0) + v);
  }
  return vals;
}
// POE2 のスキル・サポートの説明の中身。2つ目以降のスキルは、名前を見出しにして後ろに出す。
// 2つ目以降のサポートの効果(例: メタジェムのサポートの効果)は、まとまりの名前を付けずに、前の効果の文の後ろに足す(PoB と同じ)
const poe2LevelKeys = d => Object.keys(((d.stat_sets || [])[0] || {}).per_level || d.per_level || {});
// レベル: スキルは 20。ジェムの最高レベル(経験値の種類の表)が 20 より低い物は、その最高レベル。
// サポートジェムはレベルが上がらないので 1(PoB と同じ)
function poe2Level(s, dt) {
  const def = s.def;
  const max = !def.support_gem && dt.req && s.expType != null ? dt.req.maxLevel(s.expType) : 0;
  const cap = def.support_gem ? 1 : Math.min(20, max || 20);
  return { lv: pickLevel(poe2LevelKeys(def), cap) || "1", cap };
}
// 2つ目以降のスキル・効果の値を出すレベル: 1つ目と同じレベル。そのレベルの値が無い物は、それ以下で一番高いレベル
const poe2PartLevel = (d, lv, cap) => { const ks = poe2LevelKeys(d); return ks.includes(lv) ? lv : (pickLevel(ks, cap) || "1"); };
// 2つ目以降のスキルの見出し: スキルの名前。名前が無いスキル(例: ミラージュデッドアイのミラージュ)は、1つ目の効果のまとまりの名前(PoB と同じ)
function poe2Heading(dt, d) {
  const id = d.active_skill.id, first = shownSets(d)[0];
  return (dt.txt && dt.txt.name(id)) || stripSlot(d.active_skill.display_name) || (first ? setLabel(dt, first.label) : "");
}
function poe2Blocks(s, dt) {
  const def = s.def;
  if (!def) return null;
  const levelKeys = poe2LevelKeys, { lv, cap } = poe2Level(s, dt), levels = levelKeys(def);
  const main = { props: dt.ui ? poe2Props(dt.ui, def, lv, { castTime: true }) : [], sections: poe2Sections(dt, def, lv) };
  const blocks = [main];
  for (const [, d] of s.more || []) {
    const plv = poe2PartLevel(d, lv, cap);
    if (!d.active_skill) { blocks[blocks.length - 1].sections.push(...poe2Sections(dt, d, plv, true)); continue; }
    const id = d.active_skill.id, sections = poe2Sections(dt, d, plv);
    blocks.push({ heading: poe2Heading(dt, d), desc: dt.txt ? dt.txt.desc(id) : "", props: dt.ui ? poe2Props(dt.ui, d, plv, {}) : [], sections });
  }
  // 「レベル N の値」は、レベルが上がるジェムだけに出す。装備条件は「レベル N の値」とは別に、タグの下に出す
  return { level: levels.length > 1 && cap > 1 ? lv : null, blocks, req: dt.ui ? reqRows(dt.ui, poe2Req(s, dt)) : [] };
}
// 装備条件: そのスキル(ジェム)を使い始められる条件(2026-12-08 ユーザー「メインスキルの装備条件。LV９０じゃないぞ」。
// ジェムをレベル 20 に上げた時の条件は、どのスキルもレベル 90 で、見分けに使えない)。
// レベル: ジェムの一番低いレベル(ティアがある物はティアと同じレベル、無い物は 1)の、ゲームのレベルの表の値(PoB・poe2db の一番低いレベルの値と同じ)。
// 表の値が無い物(サポート・レベルが上がらないジェムなど)は、ジェムの最低の装備条件(SkillGems の MinLevelReq。サポートの名前の欄の「LV」と同じ値)。
// 1 は、ゲームの説明にも出ないので出さない。アセンダンシーの点がくれるスキルは、装備しないのでレベルを出さない。武器は、そのスキルを使える武器
function poe2Req(s, dt) {
  if (!dt.ui || !dt.req) return "";
  const parts = [], L = dt.ui.byId.get("Level");
  if (!isAscSkill(s) && L) {
    let n = s.expType != null ? dt.req.level(s.expType, Math.max(1, s.tier || 0)) : 0;
    if (n <= 1) n = s.minLv || 0;
    if (n > 1) parts.push(L + " " + n);
  }
  const w = !s.def.support_gem && dt.txt && s.asid && dt.txt.weapon(s.asid), wt = w && dt.req.weapon(w, dt.ui);
  if (wt) parts.push(wt);
  return parts.join("、");
}
// 装備条件の行(名前はゲーム画面の文)。条件が無い時は、行を出さない
function reqRows(ui, text) { const r = propRows(ui); r.add("ItemRequirementsLabel", text); return r.rows; }
// 効果のまとまりごとの、会心率・アタックダメージと効果の文(まとまりが2つ以上ある物は、まとまりの名前を付ける)。
// ゲームで表示しないまとまり(名前の表の3番目の値が偽。名前は「非表示」)は出さない
const shownSets = def => (def.stat_sets || []).filter(ss => !(Array.isArray(ss.label) && ss.label[2] === false));
// 効果のまとまりの名前(日本語の訳が読めない時は、英語の名前)
const setLabel = (dt, l) => dt.tr ? dt.tr.label(l) : Array.isArray(l) ? (l[1] || l[0] || "") : "";
// 効果のまとまりのクリティカルヒット率。2つ目以降のまとまりの値は、データでは1つ目のまとまりの値との差なので、1つ目の値に足す
// (例: フロストウォールの「ライトニングインフューズ」は、データの値が -2.00% で、ゲームの説明は 9.00%)。差が無いまとまりには出さない(ゲームの説明と同じ)
function setCrit(def, ss, lv) {
  const own = levelValues(ss, lv).get("crit_chance"), first = (def.stat_sets || [])[0];
  return own && first && ss !== first ? own + (levelValues(first, lv).get("crit_chance") || 0) : own;
}
function poe2Sections(dt, def, lv, noLabel) {
  const shown = shownSets(def);
  const out = [];
  for (const ss of shown) {
    const props = dt.ui ? poe2SetProps(dt.ui, ss, lv, { crit: setCrit(def, ss, lv) }) : [], lines = poe2SetLines(dt, ss, lv);
    if (lines.length || props.length) out.push({ label: !noLabel && shown.length > 1 ? setLabel(dt, ss.label) : "", props, lines });
  }
  return out;
}
// 効果のまとまりの数値(会心率・アタックダメージ)。
// opt.attackDamage: アタックダメージの値が無い時(100%)も出す(フィルターの段の数値で、サポートを付けた前後を比べる時)
// opt.crit: クリティカルヒット率(setCrit の値。渡さない時は、ss の値をそのまま使う)
function poe2SetProps(ui, ss, lv, opt = {}) {
  const v = levelValues(ss, lv), r = propRows(ui), crit = "crit" in opt ? opt.crit : v.get("crit_chance"), dm = v.get("damage_multiplier");
  if (crit) r.add("ItemDisplaySkillGemCriticalStrikeChance", fix2(crit / 100) + "%");
  if (dm || opt.attackDamage) r.add("ItemDisplaySkillGemAttackDamageEffectiveness", num2(dm == null ? 100 : dm) + "%");
  return r.rows;
}
// 効果のまとまりの効果の文。keep(値の id の一覧) を渡した時は、それが真になる文だけ(数値に入らない効果の文を出す時)
function poe2SetLines(dt, ss, lv, keep) {
  const ok = k => !keep || keep(String(k).split("\n"));
  const have = new Set();
  const file = String(ss.translation_file || "").replace(/\.(txt|csd)$/, ""), vals = statSetValues(ss, lv);
  // keep は、前と同じ順(文の型の文の順、次に補う文の順)で呼ぶ(数値に入らない効果の文のまとまりの順を、呼んだ順で決めるため)
  const rows = dt.tr ? dt.tr.describe(file, vals) : [];
  const rowOk = rows.map(r => { have.add(r.key); return ok(r.key); });
  // 日本語の訳に無い文だけ、RePoE の英語の文で補う(開発用の [DNT] は出さない)。訳を読めなかった時は、英語の文だけ。
  // 訳のファイルで表示しない値とされている値は、補わない(POE2 1.0 のヘモレッジの「Cannot inflict Bleeding」)。
  // 日本語の訳に、表だけに出す文の型しか当てはまらない時は、英語の文の代わりに、その文を出す(POE2 1.0 のシージカスケード。2026-12-12 ユーザー「進めて」)
  // それも無い時は、RePoE の日本語の skills.json の同じ効果の文を、英語の文の代わりに出す(2026-12-22 ユーザー「進めて」)。
  // 値(値の id と数)が英語のファイルと同じ時だけ使う(日本語のファイルだけが古い時に、違う数の文を出さないため)
  const en = Object.assign({}, (ss.static && ss.static.stat_text) || {}, ((ss.per_level || {})[lv] || {}).stat_text || {});
  const jss = dt.ja && dt.ja.get(ss);
  const ja = jss && sameSetValues(ss, jss, lv) ? Object.assign({}, (jss.static && jss.static.stat_text) || {}, ((jss.per_level || {})[lv] || {}).stat_text || {}) : {};
  const extra = [], covered = new Set();
  if (dt.tr || keep) for (const [k, t] of Object.entries(en)) {
    if (!t || have.has(k) || /\[DNT/i.test(t)) continue;
    const pass = ok(k), ids = String(k).split("\n");
    if (dt.tr && dt.tr.hidden(file, ids)) continue;
    // 詳細に出す補う文の値(keep で外す文の値も入れる。数値に入らない効果の文も、詳細の文と同じ選び方にするため)
    ids.forEach(id => covered.add(id));
    if (!pass) continue;
    const j = ja[k];
    extra.push(...trLines((dt.tr && dt.tr.tableText(file, ids, vals)) || (hasJa(j) && !isDevText(j) ? j : t)));
  }
  // 日本語の訳の文の型(go-pob-data。ゲームの前の Version の物)で作った文のうち、使う値の全部を、上で補った文(RePoE。今のゲームの区切り方)が
  // 出す物は、出さない(同じ値を2つの文に出さないため。POE2 1.0.1 のヘラルドオブプレイグ。ゲームの説明と同じ区切り方になる)
  const lines = [];
  rows.forEach((r, i) => { if (rowOk[i] && !String(r.key).split("\n").every(id => covered.has(id))) lines.push(...trLines(r.text)); });
  return lines.concat(extra);
}
// 2つの効果のまとまりの値(決まった値と、そのレベルの値の id と数)が同じか
function sameSetValues(a, b, lv) {
  const v = x => JSON.stringify([(x.static && x.static.stats) || [], (((x.per_level || {})[lv]) || {}).stats || []]);
  return v(a) === v(b);
}
// ---- サポートを付けた時の数値の変化(フィルターの段の数値と、付けたサポートの「＊」) ----
// 表示する時に、メインスキルの値に、付けたサポートの効果の値を当てはめる(値は全部データから取る)。
// どのサポートの効果がどの数値を変えるかは、ゲームのデータに無いので、PoB の対応表を使う(メインスキルを選んだ時に、ゲームごとに1回だけ読む)。
// 当てはめ方は PoB と同じ(増加・減少は足し算、より多い・より少ないは掛け算。丸め方も同じ)。キャラクターのパッシブ・装備は入れない
// (増加・減少は、キャラクターのほかの増加が無い時の値になる)。
// 数値に入れるのは、条件の無い効果で、行の名前がゲームのデータにある物(スキルの種類の条件は、PoB と同じく判定する)。
// ほかの効果(敵の状態・チャージの数などの条件付きの物、行の名前がデータに無い物、PoB の対応表に無い物)は「数値に入らない効果」にする
function ensureCalc() {
  const game = state.game, c = cache[game];
  if (!c || c.calc || c.calcLoading) return;
  c.calcLoading = loadCalc(SOURCES[game]).then(v => { c.calc = v; }).catch(e => { c.calc = { error: e.message || String(e) }; })
    .finally(() => { if (state.game === game) { renderMain(); refreshTip(); } });
}
// 全体の対応表は必須。サポートごとの対応表(4つのファイル)・スキルの種類の表・キャラクター画面の数値の表は、読めた分だけ使う
// (スキルの種類の表が読めない時は、スキルの種類の条件が付いた効果を、キャラクター画面の数値の表が読めない時は、その表から名前を取る行の効果を、
// 「数値に入らない効果」にする)
async function loadCalc(src) {
  const [map, typeR, panelR, ...files] = await Promise.all([getJson(src.pobMap), settle(pobSkillTypes(src)), settle(getText(src.panelStats)),
    ...src.pobSkills.map(u => settle(getJson(u)))]);
  const skills = Object.create(null), errs = [];
  for (const f of [typeR, panelR, ...files]) if (f.error) errs.push(f.error.message || String(f.error));
  for (const f of files) if (!f.error) for (const [k, v] of Object.entries(f.value || {})) if (v && v.support) skills[k] = v;
  // PoB の種類の番号 → 種類の名前
  const typeName = typeR.error ? new Map() : typeR.value;
  // キャラクター画面の数値の名前(Id → 日本語)。英語の文が空の行は、今のゲームで使われていない古い行なので使わない
  const panel = new Map();
  if (!panelR.error) for (const r of csvObjects(panelR.value)) if (r.Id && r.Text && !panel.has(r.Id)) panel.set(r.Id, plain(r["Text (Japanese)"] || r.Text));
  return { map: map || {}, skills, typeName, panel, warn: errs.length ? fill(CALC_PART_ERROR, errs.join("、")) : "" };
}
// PoB の種類の番号 → 種類の名前。番号は PoB が決めた物で、ゲームの表の行の並びとは別(POE2 1.0 で、ゲームの表の並びが変わった。
// PoB は番号を変えずに、名前を変えたり、後ろに足したりする)。対応表を書き出した PoB の Version を、PoB のデータの公開ページのタイトル
// (「Path of Building PoE 2 v0.25.0」など)から読み、その Version の Global.lua の SkillType(「Attack = 1,」の並び)を読む
async function pobSkillTypes(src) {
  const page = await getText(src.pobIndex);
  const v = /<title>[^<]*\sv(\d+(?:\.\d+)+)\s*<\/title>/i.exec(page);
  if (!v) throw new Error(src.pobIndex + " (" + POB_VERSION_NONE + ")");
  const url = src.pobRepo + "v" + v[1] + "/src/Data/Global.lua", lua = await getText(url);
  const body = /^SkillType\s*=\s*\{([\s\S]*?)^\}/m.exec(lua), names = new Map();
  if (body) for (const m of body[1].matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*(\d+)\s*,?/gm)) names.set(Number(m[2]), m[1]);
  if (!names.size) throw new Error(url + " (" + POB_TYPES_NONE + ")");
  return names;
}
// PoB の効果の印(PoB のプログラムの値で、データには無い)。スキルの種類から決められる印と、継続ダメージの印だけを書く。
// ほかの印(武器の種類など)が付いた効果は、このスキルに効くかが決まらないので、数値に入れない
const MF = { Attack: 1n, Spell: 2n, Hit: 4n, Dot: 8n, Cast: 16n, Melee: 256n, Area: 512n, Projectile: 1024n };
const KF = { Aura: 1n, Curse: 2n, Warcry: 4n, Movement: 8n, Physical: 16n, Fire: 32n, Cold: 64n, Lightning: 128n, Chaos: 256n, Vaal: 512n,
  Trap: 4096n, Mine: 8192n, Totem: 16384n, Attack: 65536n, Spell: 131072n, Hit: 262144n };
const KF_ALL = 0x40000000n;   // 印の全部に当てはまる時だけ効く
const MF_KNOWN = Object.values(MF).reduce((a, b) => a | b, 0n), KF_KNOWN = Object.values(KF).reduce((a, b) => a | b, KF_ALL);
// スキルの印(PoB と同じ決め方。サポートが足した種類も入れる)。継続ダメージの印は、スキルの印には入れない(ダメージの効果で別に見る)。
// POE2 1.0 で、ゲームの種類の名前が、Damage から Hit に、Trapped から TriggeredByTrap に変わったので、両方を見る(2026-12-12)
function skillCfg(types) {
  const has = t => types.has(t), attack = has("Attack"), hit = attack || has("Damage") || has("Hit") || has("Projectile");
  let f = 0n, k = 0n;
  if (hit) { f |= MF.Hit; k |= KF.Hit; }
  if (attack) f |= MF.Attack; else { f |= MF.Cast; if (has("Spell")) f |= MF.Spell; }
  if (has("Melee")) f |= MF.Melee; else if (has("Projectile")) f |= MF.Projectile;
  if (has("Area")) f |= MF.Area;
  for (const [t, b] of [["Aura", KF.Aura], ["AppliesCurse", KF.Curse], ["Warcry", KF.Warcry], ["Movement", KF.Movement], ["Vaal", KF.Vaal], ["Physical", KF.Physical],
    ["Fire", KF.Fire], ["Cold", KF.Cold], ["Lightning", KF.Lightning], ["Chaos", KF.Chaos], ["Attack", KF.Attack], ["Spell", KF.Spell]]) if (has(t)) k |= b;
  if (has("SummonsTotem") || has("UsedByTotem")) k |= KF.Totem; else if (has("Trapped") || has("TriggeredByTrap")) k |= KF.Trap; else if (has("RemoteMined")) k |= KF.Mine;
  return { f, k, attack, types };
}
// ---- どの効果が、どの行の数値を変えるか(行の名前は、ゲームのデータから取る。ページに名前を書かない) ----
// 行の名前の探し方: "id:"(ゲーム画面の文の Id)、"text:"(ゲーム画面の文の英語の文)、"head:"(ゲーム画面の文の「:」より前)、
// "panel:"(キャラクター画面の数値の表の Id)。先に見つかった物を使う。どれも無い行は出さず、その効果は「数値に入らない効果」のままにする
function labelOf(ui, calc, cands) {
  for (const c of cands) {
    const i = c.indexOf(":"), kind = c.slice(0, i), key = c.slice(i + 1);
    let t = kind === "id" || kind === "head" ? ui.byId.get(key) : kind === "text" ? ui.byText && ui.byText.get(key) : kind === "panel" ? calc.panel && calc.panel.get(key) : "";
    if (!t) continue;
    if (kind === "head") t = t.split(/[:：]/)[0];
    t = t.replace(/[:：]\s*$/, "").trim();
    if (t) return t;
  }
  return "";
}
// ダメージの行(2026-12-08 ユーザーが選んだ形: スキルの値にサポートの効果を掛けた値を、1つの行で出す)。PoB の効果の名前 → 行の名前。
// 種類の無い「ダメージ」は、アタックダメージの行があるスキルではその行に掛け、ほかのスキルでは「ダメージ」の行に出す。
// 種類ごとの行(物理だけ・火だけの効果がある時に出す)は、種類の無い効果も掛けた値。元素の効果は、火・冷気・雷にも掛かる
const DAMAGE_ROWS = [["Damage", ["id:DelveUpgradeTabDamageUpgrade"]],
  ["PhysicalDamage", ["id:ItemDisplayWeaponPhysicalDamage", "panel:Secondary_PhysicalDamage"]], ["FireDamage", ["id:ItemDisplayWeaponFireDamage", "panel:Secondary_FireDamage"]],
  ["ColdDamage", ["id:ItemDisplayWeaponColdDamage", "panel:Secondary_ColdDamage"]], ["LightningDamage", ["id:ItemDisplayWeaponLightningDamage", "panel:Secondary_LightningDamage"]],
  ["ElementalDamage", ["id:ItemDisplayWeaponElementalDamage"]], ["ChaosDamage", ["id:ItemDisplayWeaponChaosDamage", "panel:Secondary_ChaosDamage"]]];
const DAMAGE_NAMES = new Set(DAMAGE_ROWS.map(([n]) => n));
const ELEMENTAL = new Set(["FireDamage", "ColdDamage", "LightningDamage"]);
const ATTACK_DAMAGE_ID = "ItemDisplaySkillGemAttackDamageEffectiveness";
// 継続ダメージの行(継続ダメージだけに効く効果がある時に出す。種類の無いダメージの効果も掛けた値)
const DOT_LABEL = ["text:Damage Over Time:"];
// ほかの数値の行(2026-12-08 ユーザーが選んだ形:「数値の枠にも出す」)。names: PoB の効果の名前(minion: ミニオンに付く効果の名前)。
// type: その行があるスキルの種類(ゲームの表の Id)。その種類を持たないスキルでは、行を出さずに「数値に入らない効果」にする。
// form: "pct"(100% → 130%)、"sec"(4秒 → 5.2秒。スキルの元の秒数がデータに無い時は pct)、
// "count"(3 → 5。スキルの元の数がデータに無い時は、サポートが足す数だけを +0 → +2 と出す。start: キャラクターが元から持つ数)
const EFFECT_ROWS = [
  { key: "AreaOfEffect", names: ["AreaOfEffect"], type: "Area", label: ["text:Area of Effect:"], form: "pct" },
  { key: "Duration", names: ["Duration"], type: "Duration", label: ["head:ItemDisplaySentinelDroneDuration"], form: "sec" },
  { key: "ProjectileCount", names: ["ProjectileCount"], type: "Projectile", label: ["panel:NumProjectiles", "text:Projectile:"], form: "count", start: 1 },
  { key: "PierceCount", names: ["PierceCount"], type: "Projectile", label: ["panel:Pierce"], form: "count" },
  { key: "ProjectileSpeed", names: ["ProjectileSpeed"], type: "Projectile", label: ["panel:ProjectileSpeed"], form: "pct" },
  { key: "CurseEffect", names: ["CurseEffect"], type: "AppliesCurse", label: ["panel:CurseEffect"], form: "pct" },
  { key: "TrapThrowingSpeed", names: ["TrapThrowingSpeed"], label: ["panel:TrapThrowSpeed"], form: "pct" },
  { key: "MineLayingSpeed", names: ["MineLayingSpeed"], label: ["panel:MinePlaceSpeed"], form: "pct" },
  { key: "TotemLife", names: ["TotemLife"], label: ["panel:TotemLife"], form: "pct" },
  { key: "MinionDamage", minion: "Damage", label: ["panel:MinionDamage"], form: "pct" },
  { key: "MinionLife", minion: "Life", label: ["panel:MinionLife"], form: "pct" },
];
// その種類のスキルでだけ意味がある効果(PoB の効果の名前 → スキルの印)。当てはまらないスキルでは、このスキルに効かない効果として扱う
// (例: 「スキルスピード」の効果は、アタック・キャストのスピードのほかに、トーテムの設置・ウォークライのスピードも持つ)
const NEEDS = { TotemPlacementSpeed: KF.Totem, TotemLife: KF.Totem, TrapThrowingSpeed: KF.Trap, MineLayingSpeed: KF.Mine, WarcrySpeed: KF.Warcry };
// 行の名前を探した結果(ゲームごとに1回だけ探す)。keys・minion: 行がある効果(名前:種類)、need: その行があるスキルの種類
function rowInfo(ui, calc) {
  if (calc.rows) return calc.rows;
  const label = c => labelOf(ui, calc, c), dmg = new Map(), keys = new Set(), minion = new Set(), need = new Map();
  for (const [n, c] of DAMAGE_ROWS) { const t = label(c); if (t) dmg.set(n, t); }
  const fx = EFFECT_ROWS.map(d => ({ ...d, label: label(d.label) })).filter(d => d.label);
  for (const d of fx) for (const t of d.form === "count" ? ["BASE"] : ["INC", "MORE"]) {
    if (d.minion) minion.add(d.minion + ":" + t);
    else for (const n of d.names) { keys.add(n + ":" + t); if (d.type) need.set(n + ":" + t, d.type); }
  }
  return calc.rows = { dmg, dot: label(DOT_LABEL), fx, keys, minion, need };
}
// 数値に入れる効果のうち、行の表に無い物(PoB の効果の名前と種類)。コストとリザーブは、資源ごとの名前(例: ManaCost)と、全部の資源の名前(例: Cost)
const HANDLED = (() => {
  const s = new Set(["Speed:INC", "Speed:MORE", "Speed:BASE", "CritChance:BASE", "CritChance:INC", "CritChance:MORE", "CooldownRecovery:BASE", "CooldownRecovery:INC",
    "CooldownRecovery:MORE", "AdditionalCooldownUses:BASE", "ExtraSpirit:BASE", "SupportManaMultiplier:MORE", "ReservationMultiplier:MORE",
    "Cost:INC", "Cost:MORE", "CostEfficiency:INC", "CostEfficiency:MORE"]);
  for (const t of ["Mana", "Life", "ES", "Rage", "Soul", "Ward"]) for (const n of ["Cost:INC", "Cost:MORE", "Cost:BASE", "CostBase:BASE", "CostNoMult:BASE", "CostEfficiency:INC", "CostEfficiency:MORE"]) s.add(t + n);
  for (const r of ["", "Mana", "Life", "Spirit"]) for (const n of ["Reserved:INC", "Reserved:MORE", "ReservationEfficiency:INC", "ReservationEfficiency:MORE"]) s.add(r + n);
  return s;
})();
// コスト・リザーブをライフに置き換える効果(ライフの書き方が、コストの種類の表にある時だけ数値に入れる)。
// コスト: マナの代わりにライフ(全部)、マナの代わりにライフ(割合)。リザーブは、ゲームごとに違う(POE1: マナの代わりにライフ、POE2: スピリットの代わりにライフ)
const LIFE_COST = ["CostLifeInsteadOfMana:FLAG", "HybridManaAndLifeCost_Life:BASE"];
const LIFE_RESERVE = { poe1: ["BloodMagicReserved:FLAG"], poe2: ["LifeReservePercentPerSpirit:BASE"] };
// より多い・より少ないの掛け算の丸め(PoB の Data.lua の値。データには無い): この2つは小数4桁で切り捨て、ほかは小数2桁で四捨五入
const HIGH_PREC_MORE = new Set(["SupportManaMultiplier", "ReservationMultiplier"]);
const roundTo = (v, d = 0) => Math.floor(v * 10 ** d + 0.5 + EPS) / 10 ** d;
const floorTo = (v, d) => Math.floor(v * 10 ** d + 0.0001) / 10 ** d;
// コスト・リザーブの切り捨て・切り上げ(丸めと同じく、小数の計算の誤差で値が 1 ずれないようにする)
const floorE = v => Math.floor(v + EPS), ceilE = v => Math.ceil(v - EPS), truncE = v => v < 0 ? ceilE(v) : floorE(v);
const sumOf = (mods, type, ...names) => mods.reduce((a, m) => m.type === type && names.includes(m.name) ? a + m.value : a, 0);
const hasFlag = (mods, name) => mods.some(m => m.type === "FLAG" && m.name === name && m.value);
function moreOf(mods, ...names) {
  let r = 1;
  for (const n of names) {
    let x = 1;
    for (const m of mods) if (m.type === "MORE" && m.name === n) x *= 1 + m.value / 100;
    r *= HIGH_PREC_MORE.has(n) ? floorTo(x, 4) : roundTo(x, 2);
  }
  return r;
}
const isDigits = k => /^\d+$/.test(k);
const digitVals = o => Object.keys(o).filter(isDigits).sort((a, b) => a - b).map(k => o[k]);
const MAP_KEYS = new Set(["div", "mult", "base", "value"]);
// 対応表の1つの値 → [効果, 値] の一覧(PoB と同じ計算: 決まった値、または 値 × mult ÷ div + base)。読めない形の時は null
function mapMods(m, statValue) {
  if (!m || typeof m !== "object") return null;
  const valOf = x => x && x.value !== undefined ? x.value : statValue * (x && x.mult != null ? x.mult : 1) / (x && x.div ? x.div : 1) + (x && x.base ? x.base : 0);
  const odd = x => !Array.isArray(x) && Object.keys(x).some(k => !isDigits(k) && !MAP_KEYS.has(k));
  if (odd(m)) return null;
  const out = [], top = Array.isArray(m) ? null : m;
  for (const e of Array.isArray(m) ? m : digitVals(m)) {
    if (!e || typeof e !== "object") return null;
    if (e.name) { out.push([e, valOf(top)]); continue; }
    if (odd(e)) return null;
    const v = valOf(Array.isArray(e) ? null : e);
    for (const mod of Array.isArray(e) ? e : digitVals(e)) { if (!mod || !mod.name) return null; out.push([mod, v]); }
  }
  return out;
}
// 効果の条件のうち、スキルの種類の条件(PoB と同じく、挙げた種類のどれかをスキルが持てば当てはまる。neg は逆)を判定する。
// true: 当てはまる、false: 当てはまらない、null: ほかの条件がある・種類の番号が表に無い(数値に入れない)
function typeConds(mod, cfg) {
  if (mod.scalar !== undefined) return null;
  let ok = true;
  for (const t of Object.keys(mod).filter(isDigits).map(k => mod[k])) {
    if (!t || t.type !== "SkillType" || !cfg.types || !cfg.typeName) return null;
    const names = (t.skillTypeList || [t.skillType]).map(n => cfg.typeName.get(n));
    if (!names.length || names.some(n => !n)) return null;
    if (names.some(n => cfg.types.has(n)) === !!t.neg) ok = false;
  }
  return ok;
}
// ミニオンに付く効果の中身(印・条件が無い物だけ、数値に入れられる)
function minionMod(mod) {
  const m = mod.value && mod.value.mod;
  return m && m.name && !m.flags && !m.keywordFlags && m.scalar === undefined && !Object.keys(m).some(isDigits) ? m : null;
}
// 1つの効果: "apply"(数値に入れる)、"skip"(このスキルには効かない)、"miss"(数値に入らない)。
// 先に、このスキルに効くか(条件・印・スキルの種類)を見て、その後で、数値の行があるかを見る
function modState(mod, value, cfg) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "miss";
  // 条件付きの効果は、数値に入れない。スキルの種類の条件だけは、スキルの種類で決める(当てはまらない時は、このスキルには効かない)
  const cond = typeConds(mod, cfg);
  if (cond === null) return "miss";
  if (!cond) return "skip";
  if (!Number.isInteger(mod.flags) || !Number.isInteger(mod.keywordFlags)) return "miss";
  const f = BigInt(mod.flags), k = BigInt(mod.keywordFlags);
  if ((f & ~MF_KNOWN) || (k & ~KF_KNOWN)) return "miss";
  // スキルの印に合わない効果は、このスキルには効かない。ミニオンを出すスキルでは、ミニオンのスキルに効くことがあるので、数値に入らない効果にする
  const hf = f & ~MF.Dot, all = (k & KF_ALL) !== 0n, kk = k & ~KF_ALL;
  if ((cfg.f & hf) !== hf || (all ? (cfg.k & kk) !== kk : kk !== 0n && (cfg.k & kk) === 0n)) return cfg.minion ? "miss" : "skip";
  if (NEEDS[mod.name] && !(cfg.k & NEEDS[mod.name])) return "skip";
  if (mod.name === "MinionModifier" && mod.type === "LIST") {
    if (!cfg.minion) return "skip";
    const m = minionMod(mod);
    return m && cfg.info && cfg.info.minion.has(m.name + ":" + m.type) ? "apply" : "miss";
  }
  const key = mod.name + ":" + mod.type, incMore = mod.type === "INC" || mod.type === "MORE";
  // 継続ダメージだけに効く効果: 種類の無いダメージの効果で、ほかの印が無い物だけ
  if (f & MF.Dot) return mod.name === "Damage" && f === MF.Dot && k === 0n && incMore && cfg.dot ? "apply" : "miss";
  if (DAMAGE_NAMES.has(mod.name)) return incMore && cfg.dmg && cfg.dmg.has(mod.name) ? "apply" : "miss";   // 行の名前が無い種類のダメージは入れない
  // 元の値がスキルに無い数値(例: 武器の値を使うアタックのクリティカル率)を変える効果は、行を出せないので、数値に入らない効果にする
  if (mod.name === "CritChance" && !cfg.crit) return "miss";
  if (mod.name === "Speed" && !cfg.speed) return "miss";
  if (key === "Speed:BASE" && cfg.attack) return "miss";   // アタックに足す時間は、武器で決まる
  if (HANDLED.has(key) || (cfg.life && cfg.life.has(key))) return "apply";
  if (!cfg.info || !cfg.info.keys.has(key)) return "miss";
  const need = cfg.info.need.get(key);
  return !need || cfg.types.has(need) ? "apply" : "miss";
}
// サポートの効果の値(sets: [{ vals: id → 値, own: サポート自身の対応表 }]) → 数値を変える効果と、数値に入らない効果の id。
// 1つの値が2つ以上の効果を持つ時は、効果ごとに見る(数値に入る物は入れ、入らない物が1つでもあれば、その値の文を「数値に入らない効果」にも出す)
function supportEffects(calc, sets, cfg) {
  const mods = [], missed = new Set();
  for (const { vals, own } of sets) for (const [stat, v] of vals) {
    if (!v) continue;
    const list = mapMods((own && own[stat]) || calc.map[stat], v);
    if (!list || !list.length) { missed.add(stat); continue; }
    for (const [mod, val] of list) {
      const st = modState(mod, val, cfg);
      if (st === "miss") missed.add(stat);
      if (st !== "apply") continue;
      const f = BigInt(mod.flags), mm = mod.name === "MinionModifier" ? minionMod(mod) : null;
      mods.push({ name: mm ? "Minion." + mm.name : mod.name, type: mm ? mm.type : mod.type, value: val, f, k: BigInt(mod.keywordFlags), dot: (f & MF.Dot) !== 0n, stat });
    }
  }
  return { mods, missed };
}
// 1つのスキルに付くサポートの効果をまとめる(両方のゲームで同じ)。list: [{ s: サポート, own: サポートが持つ値(コスト倍率など), sets }]。
// missed: サポート → 数値に入らない効果の id、done: サポート → 全部が数値に入った効果の id
function gatherEffects(calc, cfg, list) {
  const mods = [], per = [], missed = new Map(), done = new Map();
  for (const it of list) { const fx = supportEffects(calc, it.sets, cfg); mods.push(...it.own, ...fx.mods); per.push({ it, fx }); }
  // 継続ダメージの行は、付けたサポートのダメージの効果が、印の無い物と、継続ダメージだけに効く物だけの時に出す。
  // 印(アタック・スペル・範囲など)が付いたダメージの効果が継続ダメージにも効くかは、データでは決まらない(PoB はスキルごとにプログラムで決めている)。
  // その効果がある時は、継続ダメージの行を出さず、継続ダメージだけに効く効果を「数値に入らない効果」にする
  if (mods.some(m => m.dot) && mods.some(m => m.name === "Damage" && m.dot === false && (m.f !== 0n || m.k !== 0n))) {
    for (const p of per) for (const m of p.fx.mods) if (m.dot) p.fx.missed.add(m.stat);
    for (let i = mods.length - 1; i >= 0; i--) if (mods[i].dot) mods.splice(i, 1);
  }
  for (const { it, fx } of per) { missed.set(it.s, fx.missed); done.set(it.s, new Set(fx.mods.map(m => m.stat).filter(st => !fx.missed.has(st)))); }
  return { mods, missed, done };
}
// トリガーで発動するスキルの種類(スキルの種類の表の Id)
const TRIGGERED = "Triggered";
// ダメージを与えないスキルの印(スキルの値の id。例: POE2 のクロスボウの弾を込めるスキル、POE1 のダッシュ)
const NO_DAMAGE = "base_deal_no_damage";
// このスキルの数値の計算に使う設定(スキルの印と、行を出せる効果)。pfOk: ダメージの行の書き方(「基本の N%」など)がある、r: スキルの元の値
function calcCfg(part, ui, info, calc, game, attackRow, pfOk, r) {
  const cfg = skillCfg(part.types), fmt = id => ui.costs.some(c => c.id === id && c.fmt);
  cfg.typeName = calc.typeName; cfg.info = info;
  cfg.crit = !!r.crit_chance;   // クリティカル率の行があるか
  // スピードの行(アタックスピードかキャストタイム)があるか。トリガーで発動するアタックのスキル(スキルの種類の表の Triggered)は、使う時間が無いスキルなので、
  // アタックスピードの値がデータに無ければ、行が無い(スピードの効果は「数値に入らない効果」になる。「基本の 100%」の行を作って出さない)
  cfg.minion = part.types.has("CreatesMinion") || part.types.has("Minion") || part.minionTypes.size > 0;
  // ダメージを与えないスキル(スキルの値に NO_DAMAGE の印がある物)には、ダメージの行が無い(ダメージの効果は「数値に入らない効果」になる)。
  // ミニオンを出すスキルは、サポートのダメージの効果がミニオンのダメージに効くので、今までどおり行を出す
  const noDamage = !!r.noDamage && !cfg.minion;
  // ダメージを与えないアタックのスキル(例: POE2 のクロスボウの弾を込めるスキル)も、アタックスピードの値がデータに無ければ、行が無い
  cfg.speed = cfg.attack ? !((part.types.has(TRIGGERED) || noDamage) && !r.attack_speed_multiplier) : r.cast_time != null;
  cfg.life = new Set(fmt("Life") && fmt("LifePercent") ? [...LIFE_COST, ...LIFE_RESERVE[game]] : []);
  cfg.dmg = new Set(pfOk && !noDamage ? [...info.dmg.keys()].filter(n => n !== "Damage") : []);
  if (pfOk && !noDamage && (attackRow ? ui.byId.has(ATTACK_DAMAGE_ID) : info.dmg.has("Damage"))) cfg.dmg.add("Damage");
  cfg.dot = !noDamage && ui.byId.has("PercentageOfBase") && !!info.dot;   // 継続ダメージの行は「基本の N%」で出す
  return cfg;
}
// メインスキル自身の値から読む、行の元の値(PoB の全体の対応表にある物だけ): 持続時間の秒数と、数の行の元の数。条件・印が付いた物は使わない
function skillBase(calc, info, valsList) {
  const out = { duration: null, counts: {} }, countNames = new Set(info.fx.filter(d => d.form === "count" && d.names).flatMap(d => d.names));
  for (const vals of valsList) for (const [stat, v] of vals) {
    const list = v ? mapMods(calc.map[stat], v) : null;
    for (const [mod, val] of list || []) {
      if (typeof val !== "number" || !Number.isFinite(val) || mod.flags || mod.keywordFlags || mod.scalar !== undefined || Object.keys(mod).some(isDigits)) continue;
      if (mod.name === "SkillData" && mod.type === "LIST" && mod.value && mod.value.key === "duration") out.duration = val;
      else if (mod.type === "BASE" && countNames.has(mod.name)) out.counts[mod.name] = (out.counts[mod.name] || 0) + val;
    }
  }
  return out;
}
// ダメージの倍率(PoB と同じ: 増加・減少は名前をまたいで足し算、より多い・より少ないは名前ごとに掛け算)
const dmgMult = (mods, names) => (1 + sumOf(mods, "INC", ...names) / 100) * moreOf(mods, ...names);
// 付けたサポートのダメージの倍率。main: 種類の無いダメージ、types: 種類ごと(その種類だけの効果がある時)、dot: 継続ダメージ(継続ダメージだけの効果がある時)
function damageAfter(mods, cfg) {
  const hit = mods.filter(m => !m.dot), out = { main: cfg.dmg.has("Damage") ? dmgMult(hit, ["Damage"]) : 1, types: {} };
  for (const n of cfg.dmg) {
    if (n === "Damage" || !hit.some(m => m.name === n)) continue;
    out.types[n] = dmgMult(hit, ["Damage", n, ...(ELEMENTAL.has(n) ? ["ElementalDamage"] : [])]);
  }
  if (mods.some(m => m.dot)) out.dot = dmgMult(mods.filter(m => m.name === "Damage"), ["Damage"]);
  return out;
}
// ダメージの行。o.generic: 「ダメージ」の行を出す(アタックダメージの行が無いスキル)、o.types: 種類ごとの行を出す(o.base: 元の値(%))、
// o.dot: 継続ダメージの行を出す、o.pf: 書き方、o.rel: 「基本の N%」の書き方(継続ダメージの行は、スキルの値を掛けない倍率なので、どのスキルでもこの書き方)
function damageRows(info, dmg, o) {
  const rows = [], d = dmg || { main: 1, types: {} };
  const add = (label, v, id, pf) => { const t = (pf || o.pf)(v); if (label && t) rows.push([label, t, id]); };
  if (o.generic) add(info.dmg.get("Damage"), 100 * d.main, "dmg:Damage");
  if (o.types) for (const [n, label] of info.dmg) if (n !== "Damage") add(label, o.base * (d.types[n] != null ? d.types[n] : 1), "dmg:" + n);
  if (o.dot) add(info.dot, 100 * (d.dot != null ? d.dot : 1), "dmg:Dot", o.rel);
  return rows;
}
// 付けたサポートが変える、ほかの数値(pct・sec: 倍率、count: 足す数)
function effectsAfter(mods, info) {
  const out = {};
  for (const d of info.fx) {
    const names = d.minion ? ["Minion." + d.minion] : d.names;
    out[d.key] = d.form === "count" ? sumOf(mods, "BASE", ...names) : (1 + sumOf(mods, "INC", ...names) / 100) * moreOf(mods, ...names);
  }
  return out;
}
// ほかの数値の行(付ける前は、倍率 100%・足す数 0)
function effectRows(ui, info, fx, base) {
  const rows = [], sec = ui.byId.get("ItemDisplaySkillGemCastTimeValue");
  for (const d of info.fx) {
    const v = fx && fx[d.key] != null ? fx[d.key] : d.form === "count" ? 0 : 1;
    let text;
    if (d.form === "count") {
      const b = base && !d.minion ? base.counts[d.names[0]] : null;
      text = b != null ? num2((d.start || 0) + b + v) : (v < 0 ? "" : "+") + num2(v);
    } else if (d.form === "sec" && sec && base && base.duration != null) text = fill(sec, num2(base.duration * v));
    else text = num2(v * 100) + "%";
    rows.push([d.label, text, "fx:" + d.key]);
  }
  return rows;
}
const costDiv = (ui, id) => { const c = ui.costs.find(x => x.id === id); return c ? c.div : 1; };
// コスト(PoB と同じ順: サポートのコスト倍率 → 倍率を掛けずに足す値 → 増加・減少 → より多い・より少ない → 効率)。
// 値は、コストの種類の表の割る数で割る前の値のまま計算する(毎秒のコストは毎分の値)。PoB は毎秒の値にしてから整数にするが、
// それでは左の枠の値(例: 毎秒 48.68)と比べた時に、コストを変えないサポートでも値が変わるため。
// 段1: 元の値(fb: コスト倍率を掛けて、倍率を掛けずに足す値を足した後。total: 最後に足す値)
function costBase(id, raw, dv, mods, mult) {
  const upfront = !/PerMinute$/.test(id);
  let b = roundTo(raw, 2), total = 0;
  if (upfront) { b += sumOf(mods, "BASE", id + "CostBase") * dv; total = sumOf(mods, "BASE", id + "Cost") * dv; }
  return { fb: floorE(b * mult) + sumOf(mods, "BASE", id + "CostNoMult") * dv, total };
}
// 段2: 増加・減少 → より多い・より少ない → 効率 → 最後に足す値
function costFinal(id, s, mods) {
  const type = id.replace(/Percent|PerMinute/g, ""), upfront = !/PerMinute$/.test(id), percent = /Percent/.test(id);
  let out = s.fb;
  const step = (x, f) => Math.max(0, f < 1 ? ceilE(f * x) : floorE(f * x));
  const generic = type !== "Soul";
  const inc = generic ? sumOf(mods, "INC", type + "Cost", "Cost") : sumOf(mods, "INC", type + "Cost");
  out = step(out, 1 + inc / 100);
  out = step(out, moreOf(mods, type + "Cost"));
  if (generic) out = step(out, moreOf(mods, "Cost"));
  const eff = (1 + sumOf(mods, "INC", type + "CostEfficiency", "CostEfficiency") / 100) * moreOf(mods, type + "CostEfficiency", "CostEfficiency");
  out = eff > 0 ? Math.max(0, out / eff) : out;
  if (upfront && !percent) out = roundTo(out);
  return Math.max(0, out + s.total);
}
// 全部のコスト(値は、表と同じ割る前の値)。サポートが新しい資源のコストを足す時は、その資源も入れる。
// 「マナの代わりにライフをコストにする」効果(全部を変える効果と、割合で変える効果)は、マナのコストを、同じ値のままライフのコストに置き換える
function costsAfter(costs, mods, ui) {
  const mult = floorTo(moreOf(mods, "SupportManaMultiplier"), 4), st = {}, out = {};
  const ids = new Set(Object.keys(costs).filter(id => typeof costs[id] === "number"));
  for (const c of ui.costs) if (mods.some(m => m.type === "BASE" && (m.name === c.id + "Cost" || m.name === c.id + "CostBase" || m.name === c.id + "CostNoMult"))) ids.add(c.id);
  for (const id of ids) st[id] = costBase(id, costs[id] || 0, costDiv(ui, id), mods, mult);
  const all = hasFlag(mods, "CostLifeInsteadOfMana"), part = all ? 1 : Math.min(Math.max(sumOf(mods, "BASE", "HybridManaAndLifeCost_Life"), 0), 100) / 100;
  if (part > 0) for (const id of [...ids].filter(x => /^Mana/.test(x))) {
    const t = id.replace(/^Mana/, "Life"), a = st[t] || { fb: 0, total: 0 }, m = st[id], unit = costDiv(ui, t) / costDiv(ui, id);
    st[t] = { fb: a.fb + roundTo(m.fb * part) * unit, total: a.total + roundTo(m.total * part) * unit };
    if (part >= 1) delete st[id]; else m.keep = 1 - part;
  }
  for (const [id, s] of Object.entries(st)) {
    const v = costFinal(id, s, mods);
    out[id] = s.keep != null ? Math.max(0, floorE(s.keep * v)) : v;
  }
  return out;
}
// POE2 のスピリットのリザーブ(PoB と同じ: スキルとサポートの値の合計 × リザーブ倍率 → 増加 → より多い → 効率)。
// 「スピリットの代わりにライフをリザーブする」効果がある時は、スピリットの値 × 効果の値を、ライフの割合(%)のリザーブにする
function spiritAfter(base, mods) {
  const rmult = floorTo(moreOf(mods, "ReservationMultiplier"), 4), per = sumOf(mods, "BASE", "LifeReservePercentPerSpirit");
  let flat = (base || 0) + sumOf(mods, "BASE", "ExtraSpirit"), lifePct = 0;
  if (per > 0) { lifePct = flat * per; flat = 0; }
  const pool = (b, name, digits) => {
    const more = moreOf(mods, name + "Reserved", "Reserved"), inc = sumOf(mods, "INC", name + "Reserved", "Reserved");
    const eff = Math.max(sumOf(mods, "INC", name + "ReservationEfficiency", "ReservationEfficiency"), -100), em = moreOf(mods, name + "ReservationEfficiency", "ReservationEfficiency");
    if (!(more > 0 && inc > -100 && b !== 0) || em <= 0 || eff <= -100) return 0;
    return Math.max(roundTo(b * rmult * (100 + inc) / 100 * more / (1 + eff / 100) / em, digits), 0);
  };
  return { spirit: pool(flat, "Spirit", 0), lifePct: pool(lifePct, "Life", 2) };
}
// POE1 のマナ・ライフのリザーブ(PoB と同じ: コスト倍率 → 増加 → より多い(資源ごと → 全部)。段ごとに整数にする → 効率)。
// リザーブの値の名前(RePoE)と、資源、割合かどうか、コストの種類の Id
// (5つ目は、PoB のサポートのデータで、スキルのリザーブの値を指す名前)
const POE1_RES = [["mana_flat", "Mana", false, "Mana", "manaReservationFlat"], ["mana_percent", "Mana", true, "ManaPercent", "manaReservationPercent"],
  ["life_flat", "Life", false, "Life", "lifeReservationFlat"], ["life_percent", "Life", true, "LifePercent", "lifeReservationPercent"]];
// リザーブを無くすサポート(例: エターナルブレッシングの「サポートされたスキルのリザーブがなくなる」)。どの効果がそれに当たるかは、
// PoB のサポートのデータの baseMods(サポートが、効果の値によらずに持つ効果)から読む: スキルのリザーブの値を 0 にする効果。
// 返す値: [リザーブの値の名前(RePoE), 効果] の一覧
const pobList = x => Array.isArray(x) ? x : x && typeof x === "object" ? digitVals(x) : [];
function poe1ZeroRes(pob) {
  const out = [];
  for (const m of pobList(pob && pob.baseMods)) {
    const row = m && m.name === "SkillData" && m.type === "LIST" && m.value && m.value.value === 0 ? POE1_RES.find(x => x[4] === m.value.key) : null;
    if (row) out.push([row[0], m]);
  }
  return out;
}
// サポート自身の対応表で、効果が空の値(PoB が、対応表ではなく baseMods で扱う値)の id
const emptyStats = own => Object.keys(own || {}).filter(k => { const v = own[k]; return v && typeof v === "object" && !Object.keys(v).length; });
// サポートを付けた時の、リザーブの元の値。pct: サポートがリザーブの割合を決める時(例: 祝福のサポート)の値。
// 「マナの代わりにライフをリザーブする」効果がある時は、マナのリザーブを、同じ値のままライフのリザーブに置き換える
function poe1ResSource(res, mods, pct, ui) {
  const src = { ...res };
  if (pct != null) src.mana_percent = pct;
  if (hasFlag(mods, "BloodMagicReserved")) for (const [k, mana, life] of [["flat", "Mana", "Life"], ["percent", "ManaPercent", "LifePercent"]]) {
    const v = (src["life_" + k] || 0) + (src["mana_" + k] || 0) * costDiv(ui, life) / costDiv(ui, mana);
    delete src["mana_" + k];
    if (v) src["life_" + k] = v;
  }
  return src;
}
// リザーブをコストに変える種類(スキルの種類の表の Id。サポートが足す。例: ディバインブレッシング)を持つスキルは、リザーブが無くなり、
// 同じ値がコストになる(ゲームのサポートの説明「そのリザーブをコストに変換し」)
const RES_TO_COST = "ReservationBecomesCost";
function poe1ResAsCost(costs, src) {
  const out = { ...costs };
  for (const [key, , , id] of POE1_RES) if (src[key]) out[id] = (typeof out[id] === "number" ? out[id] : 0) + src[key];
  return out;
}
function poe1ResAfter(src, mods, ui) {
  const mult = floorTo(moreOf(mods, "SupportManaMultiplier"), 4), out = {};
  for (const [key, pool, isPct, id] of POE1_RES) {
    const raw = src[key];
    if (!raw) continue;
    const dv = costDiv(ui, id), b = raw / dv;
    const inc = sumOf(mods, "INC", pool + "Reserved", "Reserved"), rMore = moreOf(mods, pool + "Reserved"), gMore = moreOf(mods, "Reserved");
    const eff = Math.max(sumOf(mods, "INC", pool + "ReservationEfficiency", "ReservationEfficiency"), -100), em = moreOf(mods, pool + "ReservationEfficiency", "ReservationEfficiency");
    let x = truncE((isPct ? b * 100 : b) * mult);
    if (x) {
      x += truncE(x * inc / 100); x += truncE(x * (rMore - 1)); x += truncE(x * (gMore - 1));
      x = eff > -100 && em > 0 ? Math.max(roundTo(x / (1 + eff / 100) / em), 0) : 0;
    }
    out[key] = (isPct ? x / 100 : x) * dv;
  }
  return out;
}
// クリティカル率(値は 100 倍の整数。例: 900 = 9.00%)
const critAfter = (c, mods) => Math.min(100, (c / 100 + sumOf(mods, "BASE", "CritChance")) * (1 + sumOf(mods, "INC", "CritChance") / 100) * moreOf(mods, "CritChance")) * 100;
// クールダウン・使用回数・アタックスピード・キャストタイム・クリティカル率(両方のゲームで同じ)。時間はミリ秒。
// POE2 のクリティカル率は、効果のまとまりごとの値なので、ここでは変えない(poe2Unit)
function commonAfter(a, r, mods, o) {
  const cdBase = (r.cooldown || 0) / 1000 + sumOf(mods, "BASE", "CooldownRecovery");
  const cdMod = (1 + sumOf(mods, "INC", "CooldownRecovery") / 100) * moreOf(mods, "CooldownRecovery");
  if (cdBase > 0 && cdMod > 0) a.cooldown = cdBase / cdMod * 1000;
  const addUses = sumOf(mods, "BASE", "AdditionalCooldownUses");
  if (o.storedUses != null || addUses) a.stored_uses = (o.storedUses != null ? o.storedUses : r.stored_uses || 1) + addUses;
  const speed = (1 + sumOf(mods, "INC", "Speed") / 100) * moreOf(mods, "Speed");
  if (o.attack) a.attack_speed_multiplier = (100 + (r.attack_speed_multiplier || 0)) * speed - 100;
  else if (r.cast_time != null && speed > 0) a.cast_time = Math.max(0, r.cast_time / 1000 + sumOf(mods, "BASE", "Speed")) / speed * 1000;
  if (r.crit_chance) a.crit_chance = critAfter(r.crit_chance, mods);
}
// 2つの順に並んだ一覧を、順を保って1つにする(後の一覧の順を元にし、前の一覧にだけある物は、前の一覧で前にある物の後ろに入れる)
function mergeIds(a, b) {
  const out = [...b];
  a.forEach((id, i) => {
    if (out.includes(id)) return;
    const prev = a.slice(0, i).reverse().find(x => out.includes(x));
    out.splice(prev === undefined ? 0 : out.indexOf(prev) + 1, 0, id);
  });
  return out;
}
// ---- スキルごとの数値(2026-12-09 ユーザー「進めて」) ----
// 数値は、左の枠と同じ区切りで、ジェムが持つ全部のスキルと効果のまとまりの分を出す。それぞれのスキルの数値は、そのスキルに付けられるサポートだけで変える
// (1つのジェムが2つ以上のスキルを持つ時、サポートは、付けられるスキルにだけ効く)。
// 1つのスキルの数値の行 [名前, 前, 後, 見出し]。after が無い時(サポートを付けていない時・このスキルに付くサポートが無い時・計算のデータが無い時)は、
// 今の値だけ(前と後が同じ)。rowsOf(値, opt) は、左の枠の数値の欄と同じ作りで、行 [名前, 値, Id, 見出し] を作る
// (opt.speed: 比べる時。サポートが変える行も作る)。見出しは、2つ目以降のスキルの名前と、効果のまとまりの名前
function unitRows(rowsOf, r, after) {
  const now = rowsOf(r, {}).filter(x => x[0] && x[2] && x[2] !== "ItemRequirementsLabel");
  if (!after) return now.map(x => [x[0], x[1], x[1], x[3] || ""]);
  const before = rowsOf(r, { speed: true }), aft = rowsOf(after, { speed: true }), shown = new Set(now.map(x => x[2]));
  const find = (list, id) => list.find(x => x[2] === id);
  const rows = [];
  for (const id of mergeIds(before.map(x => x[2]), aft.map(x => x[2]))) {
    if (!id || id === "ItemRequirementsLabel") continue;
    const x = find(before, id), y = find(aft, id), a = x ? x[1] : NONE_VALUE, b = y ? y[1] : NONE_VALUE;
    if (a === b && !shown.has(id)) continue;   // サポートが変えない行(例: アタックスピードが基本の 100% のまま)
    rows.push([(y || x)[0], a, b, (y || x)[3] || ""]);
  }
  return rows;
}
// 見出しの区切り(2つ目以降のスキルの名前: 効果のまとまりの名前)
const TAG_SEP = ": ";
// どの効果の id にも当てはまる物(どのスキルにも付かなかったサポートの、全部の効果の文を出す時)
const ALL_IDS = { has: () => true };
// 使用回数を決めるサポートの値(付いたサポートのうち、後に付けた物)。無い時は null
const storedOf = on => on.reduce((x, it) => it.stored != null ? it.stored : x, null);
// ジェムが持つ全部のスキルの数値をまとめる。units: スキルごとの結果 { rows, on: そのスキルに付いたサポート, missed: サポート → 数値に入らない効果の id,
// done: サポート → 全部が数値に入った効果の id }、items: 付けたサポート(付けていない時・計算のデータが無い時は null)。
// サポートごとの「数値に入らない効果」の文: そのサポートが付いたスキルのどれかで数値に入らなかった効果のうち、ほかのスキルでも数値に入らなかった物
// (どれかのスキルで全部が数値に入った効果は、上の数値で見えるので出さない)。どのスキルにも付かなかったサポートは、全部の効果
function unitsResult(units, items) {
  const rows = units.flatMap(u => u.rows), ast = items ? new Map() : null;
  for (const it of items || []) {
    const on = units.filter(u => u.on.includes(it)), all = (u, key) => [...(u[key].get(it.s) || [])];
    const done = new Set(on.flatMap(u => all(u, "done"))), ids = new Set(on.flatMap(u => all(u, "missed")).filter(id => !done.has(id)));
    const lines = !on.length ? it.lines(ALL_IDS) : ids.size ? it.lines(ids) : [];
    if (lines.length) ast.set(it.s, lines);
  }
  return { rows, ast };
}
// POE2 のメインスキルが持つスキル(左の枠の区切りと同じ。poe2Blocks と同じ決め方): 1つ目のスキルと、名前を見出しにして出す2つ目以降のスキル。
// ge: スキルの内部の名前、tag: 見出し、first: 1つ目のスキルか(キャストタイムは、1つ目のスキルにだけ出す)、canSup: ゲームでサポートを付けられるスキルか
function poe2Units(m, dt) {
  const { lv, cap } = poe2Level(m, dt), blocked = m.noSupGe || [];
  const out = [{ ge: m.ge, def: m.def, lv, tag: "", first: true }];
  for (const [ge, d] of m.more || []) if (d.active_skill) out.push({ ge, def: d, lv: poe2PartLevel(d, lv, cap), tag: poe2Heading(dt, d), first: false });
  for (const u of out) u.canSup = !blocked.includes(u.ge);
  return out;
}
// POE2: 付けたサポートが持つ値(コスト倍率・スピリット・クールダウン・使用回数は RePoE、リザーブ倍率は PoB だけにある)と、効果の値。
// lines(id の集まり): その id の効果の文
function poe2SupportItem(s, calc, dt) {
  const sd = s.def;
  if (!sd) return null;
  const slv = poe2Level(s, dt).lv, x = levelValues(sd, slv), pob = calc.skills[s.ge], l0 = pob && Array.isArray(pob.levels) ? pob.levels[0] || {} : {}, own = [];
  const cm = x.get("cost_multiplier"), sp = x.dict("reservations").spirit, cd = x.get("cooldown"), su = x.get("stored_uses");
  if (cm != null && cm !== 100) own.push({ name: "SupportManaMultiplier", type: "MORE", value: cm - 100 });
  if (l0.reservationMultiplier) own.push({ name: "ReservationMultiplier", type: "MORE", value: l0.reservationMultiplier });
  if (sp) own.push({ name: "ExtraSpirit", type: "BASE", value: sp });
  if (cd) own.push({ name: "CooldownRecovery", type: "BASE", value: cd / 1000 });
  return { s, own, stored: su != null ? su : null,
    sets: (sd.stat_sets || []).map((ss, i) => ({ vals: statSetValues(ss, slv), own: pob && Array.isArray(pob.statSets) && pob.statSets[i] ? pob.statSets[i].statMap : null })),
    lines: ids => (sd.stat_sets || []).flatMap(ss => poe2SetLines(dt, ss, slv, keys => keys.some(k => ids.has(k)))) };
}
// POE2 の1つのスキルの数値: スキルの数値(リザーブ・コスト・クールダウン・アタックスピードかキャストタイム)と、
// 効果のまとまりごとのクリティカルヒット率・アタックダメージ(まとまりが2つ以上ある時は、まとまりの名前を見出しにする)
function poe2Unit(u, ui, dt, sups, items, calc, info) {
  const def = u.def, lv = u.lv, v = levelValues(def, lv), as = def.active_skill || {}, shown = shownSets(def);
  const sets = shown.map(ss => {
    const sv = levelValues(ss, lv);
    return { label: shown.length > 1 ? setLabel(dt, ss.label) : "", crit_chance: setCrit(def, ss, lv), damage_multiplier: sv.get("damage_multiplier") };
  });
  const r = { costs: v.dict("costs"), spirit: v.dict("reservations").spirit || 0, cooldown: v.get("cooldown"), stored_uses: v.get("stored_uses"),
    attack_speed_multiplier: v.get("attack_speed_multiplier"), cast_time: u.first ? def.cast_time : undefined, sets };
  // アタックダメージの行があるスキル(アタックダメージの値を持つまとまりがあるスキル)は、ダメージの効果をその行に掛ける(書き方も、その行と同じ「N%」)。
  // アタックダメージの値が無いスキル(スペル、弾を込めるスキル、バフのスキルなど)は「ダメージ」の行に「基本の N%」で出す
  const attackRow = sets.some(s => s.damage_multiplier), critRow = sets.some(s => s.crit_chance);
  const ofBase = ui.byId.get("PercentageOfBase"), rel = x => ofBase ? fill(ofBase, num2(x)) : "", pf = attackRow ? x => num2(x) + "%" : rel;
  // 持続時間の秒数と、数の行の元の数は、1つ目のまとまりの値から読む
  const base = info ? skillBase(calc, info, shown[0] ? [statSetValues(shown[0], lv)] : []) : null;
  // まとまりの行の見出し: 2つ目以降のスキルの名前と、まとまりの名前(同じ名前の時は1つだけ)
  const tagOf = label => label && label !== u.tag ? [u.tag, label].filter(Boolean).join(TAG_SEP) : u.tag;
  const rowsOf = (x, opt) => {
    const cmp = !!opt.speed && !!info, rows = [];
    const put = (list, tag, key = "") => { for (const [k, t, id] of list) rows.push([k, t, id ? id + key : id, tag]); };
    put(poe2Props(ui, { active_skill: def.active_skill, cast_time: x.cast_time, static: { costs: x.costs, reservations: x.spirit ? { spirit: x.spirit } : {},
      cooldown: x.cooldown, stored_uses: x.stored_uses, attack_speed_multiplier: x.attack_speed_multiplier } }, null,
      { castTime: true, ...opt, reserveMore: x.lifeRes ? costText(ui, { LifePercent: x.lifeRes * costDiv(ui, "LifePercent") }) : "" }), u.tag);
    // まとまりごとの行。種類ごとのダメージの行(物理だけ・火だけの効果がある時)は、アタックダメージの値を持つまとまりごとに出す
    x.sets.forEach((s, i) => {
      const dm = sets[i].damage_multiplier;
      put([...poe2SetProps(ui, { static: { crit_chance: s.crit_chance, damage_multiplier: s.damage_multiplier } }, null, { attackDamage: cmp && !!dm }),
        ...(cmp && dm ? damageRows(info, x.dmg, { types: true, base: dm, pf }) : [])], tagOf(s.label), "@" + i);
    });
    if (cmp) put([...damageRows(info, x.dmg, { generic: !attackRow, types: !attackRow, dot: true, base: 100, pf, rel }), ...effectRows(ui, info, x.fx, base)], u.tag);
    return rows;
  };
  const still = on => ({ rows: unitRows(rowsOf, r, null), on, missed: new Map(), done: new Map() });
  if (!info || !items || !u.canSup) return still([]);
  // このスキルに付けられるサポート: サポートが足す種類を入れた後の種類で判定する
  const part = partsWith({ types: new Set(as.types || []), minionTypes: new Set(as.minion_types || []) }, sups)[0];
  const on = items.filter(it => fitsIn(it.s, part));
  if (!on.length) return still(on);
  // ダメージを与えないスキル: 全部の効果のまとまりに、ダメージを与えない印がある物
  const all = def.stat_sets || [], noDamage = all.length > 0 && all.every(ss => statSetValues(ss, lv).get(NO_DAMAGE));
  const cfg = calcCfg(part, ui, info, calc, "poe2", attackRow, attackRow || !!ofBase,
    { crit_chance: critRow, cast_time: r.cast_time, attack_speed_multiplier: r.attack_speed_multiplier, noDamage });
  const { mods, missed, done } = gatherEffects(calc, cfg, on), sp = spiritAfter(r.spirit, mods), dmg = damageAfter(mods, cfg);
  const a = { ...r, costs: costsAfter(r.costs, mods, ui), spirit: sp.spirit, lifeRes: sp.lifePct, dmg, fx: effectsAfter(mods, info),
    sets: sets.map(s => ({ ...s, crit_chance: s.crit_chance ? critAfter(s.crit_chance, mods) : s.crit_chance,
      damage_multiplier: s.damage_multiplier ? s.damage_multiplier * dmg.main : s.damage_multiplier })) };
  commonAfter(a, r, mods, { attack: cfg.attack, storedUses: storedOf(on) });
  return { rows: unitRows(rowsOf, r, a), on, missed, done };
}
// POE2 のメインスキルの数値(ジェムが持つ全部のスキルの分)
function poe2Numbers(m, sups, calc, dt) {
  const ui = dt.ui;
  if (!m.def || !ui) return null;
  const ready = !!sups.length && !!calc && !calc.error, info = ready ? rowInfo(ui, calc) : null;
  const items = ready ? sups.map(s => poe2SupportItem(s, calc, dt)).filter(Boolean) : null;
  return unitsResult(poe2Units(m, dt).map(u => poe2Unit(u, ui, dt, sups, items, calc, info)), items);
}
// POE1: 付けたサポートが持つ値(コスト倍率(リザーブにも掛かる)、使用回数、リザーブの割合。PoB と同じく、POE1 ではサポートのクールダウンは足さない)と、効果の値。
// pct: サポートがリザーブの割合を決める時(例: 祝福のサポート)の値
function poe1SupportItem(s, calc, d) {
  const sg = d.gemOf(s);
  if (!sg) return null;
  const slv = poe1Level(sg, null, s.max), x = levelValues(sg, slv), pob = calc.skills[sg._ge], own = [];
  const cm = x.get("cost_multiplier"), su = x.get("stored_uses"), sres = x.dict("reservations");
  if (cm != null && cm !== 100) own.push({ name: "SupportManaMultiplier", type: "MORE", value: cm - 100 });
  // zeroRes: リザーブを無くす効果、baseOnly: baseMods が、リザーブを無くす効果だけか、empty: 対応表で効果が空の値
  const zeroRes = poe1ZeroRes(pob);
  return { s, own, stored: su != null ? su : null, pct: sres.mana_percent != null ? sres.mana_percent : null,
    zeroRes, baseOnly: zeroRes.length > 0 && pobList(pob.baseMods).length === zeroRes.length, empty: emptyStats(pob && pob.statMap),
    sets: [{ vals: statSetValues(sg, slv), own: pob ? pob.statMap : null }], lines: ids => poe1Lines(sg, slv, keys => keys.some(k => ids.has(k))) };
}
// POE1 の1つのスキルの数値
function poe1Unit(u, ui, sups, items, calc, info) {
  const { g, lv } = u, tagged = list => list.map(x => [x[0], x[1], x[2], u.tag]);
  // 2つ目がサポートの効果のジェム(例: スペルスリンガー)は、その効果の数値をそのまま出す(付けたサポートでは変わらない)
  if (g.is_support) return { rows: unitRows(() => tagged(poe1Props(ui, g, lv)), null, null), on: [], missed: new Map(), done: new Map() };
  const v = levelValues(g, lv), as = g.active_skill || {}, types = as.types || [];
  const r = { costs: v.dict("costs"), res: v.dict("reservations"), cooldown: v.get("cooldown"), stored_uses: v.get("stored_uses"), vaal: v.get("vaal"),
    attack_speed_multiplier: v.get("attack_speed_multiplier"), damage_multiplier: v.get("damage_multiplier"), crit_chance: v.get("crit_chance"),
    damage_effectiveness: v.get("damage_effectiveness"), cast_time: g.cast_time };
  // アタックのスキルは、ダメージの効果をアタックダメージの行に掛ける。ほかのスキルは「ダメージ」の行(どちらも「基本の N%」)
  const attackRow = types.includes("Attack"), basePct = attackRow ? 100 + (r.damage_multiplier || 0) / 100 : 100;
  const ofBase = ui.byId.get("PercentageOfBase"), pf = x => ofBase ? fill(ofBase, num2(x)) : "";
  const base = info ? skillBase(calc, info, [statSetValues(g, lv)]) : null;
  const rowsOf = (x, opt) => tagged([
    ...poe1Props(ui, { is_support: false, cast_time: x.cast_time, active_skill: { types }, static: { costs: x.costs, reservations: x.res,
      cooldown: x.cooldown, stored_uses: x.stored_uses, vaal: x.vaal, attack_speed_multiplier: x.attack_speed_multiplier, damage_multiplier: x.damage_multiplier,
      crit_chance: x.crit_chance, damage_effectiveness: x.damage_effectiveness } }, null, opt),
    ...(opt.speed && info ? [...damageRows(info, x.dmg, { generic: !attackRow, types: true, dot: true, base: basePct, pf, rel: pf }), ...effectRows(ui, info, x.fx, base)] : [])]);
  const still = on => ({ rows: unitRows(rowsOf, r, null), on, missed: new Map(), done: new Map() });
  if (!info || !items || !u.ok) return still([]);
  // このスキルに付けられるサポート: サポートが足す種類を入れた後の種類で判定する
  const part = partsWith({ types: new Set(types), minionTypes: new Set(as.minion_types || []) }, sups)[0];
  const on = items.filter(it => fitsIn(it.s, part));
  if (!on.length) return still(on);
  const cfg = calcCfg(part, ui, info, calc, "poe1", attackRow, !!ofBase, { ...r, noDamage: !!statSetValues(g, lv).get(NO_DAMAGE) });
  const { mods, missed, done } = gatherEffects(calc, cfg, on);
  const src = poe1ResSource(r.res, mods, on.reduce((x, it) => it.pct != null ? it.pct : x, null), ui), toCost = part.types.has(RES_TO_COST);
  // リザーブを無くすサポート: スキルの種類の条件が当てはまる時は、その種類のリザーブを無くす。印が付いた効果・条件が決まらない効果は、数値に入れない
  for (const it of on) {
    if (!it.zeroRes.length) continue;
    const st = it.zeroRes.map(([, m]) => m.flags || m.keywordFlags ? null : typeConds(m, cfg));
    if (st.includes(null)) continue;
    it.zeroRes.forEach(([key], i) => { if (st[i]) delete src[key]; });
    // このサポートの baseMods がリザーブを無くす効果だけで、対応表で効果が空の値(PoB が、対応表ではなく baseMods で扱う値)のうち、
    // このサポートが持つ物が 1 つだけの時は、その値(「リザーブがなくなる」の値)を、数値に入った効果にする
    // (スキルの種類の条件が当てはまらない時は、このスキルに効かない効果)。2 つ以上ある時は、どれがその値かがデータで決まらないので、そのままにする
    const ms = missed.get(it.s), held = it.empty.filter(stat => ms.has(stat));
    if (it.baseOnly && held.length === 1) { ms.delete(held[0]); if (st.every(Boolean)) done.get(it.s).add(held[0]); }
  }
  const a = { ...r, costs: costsAfter(toCost ? poe1ResAsCost(r.costs, src) : r.costs, mods, ui), res: toCost ? {} : poe1ResAfter(src, mods, ui),
    dmg: damageAfter(mods, cfg), fx: effectsAfter(mods, info) };
  commonAfter(a, r, mods, { attack: cfg.attack, storedUses: storedOf(on) });
  if (attackRow) a.damage_multiplier = (basePct * a.dmg.main - 100) * 100;
  return { rows: unitRows(rowsOf, r, a), on, missed, done };
}
// POE1 のメインスキルの数値(ジェムが持つ全部のスキルの分)
function poe1Numbers(m, sups, calc, d) {
  const ui = d.ui;
  if (!ui) return null;
  const units = d.calcUnits(m);
  // ジェムでないスキル(アセンダンシーのスキル)は、ゲームではサポートを付けられないので、左の枠の数値の欄の値だけ
  if (!units) {
    const fx = d.effects(m);
    return { rows: ((fx && fx.blocks) || []).flatMap((b, i) => b.props.filter(x => x[0] && x[2] && x[2] !== "ItemRequirementsLabel").map(x => [x[0], x[1], x[1], (i && b.heading) || ""])), ast: null };
  }
  const ready = !!sups.length && !!calc && !calc.error, info = ready ? rowInfo(ui, calc) : null;
  const items = ready ? sups.map(s => poe1SupportItem(s, calc, d)).filter(Boolean) : null;
  return unitsResult(units.map(u => poe1Unit(u, ui, sups, items, calc, info)), items);
}
// 今のメインスキルと付けたサポートの数値(フィルターの段の数値と、付けたサポートの「＊」で同じ物を使う)
function currentNumbers() {
  const m = state.main, c = cache[state.game], det = c && c.details;
  if (!m || !det || det.error || !det.numbers) return null;
  try { return det.numbers(m, m.noSupport || m.cannotSupport ? [] : state.sups, c.calc || null); }
  catch (e) { return { rows: [], ast: null, error: e.message || String(e) }; }
}
// 「前 → 後」で、変わった数だけを強調する(例: 「12 → 16 マナ」)。2か所以上が変わった時は、後の値の全部を強調する。
// 数の前の符号(例: 「+0 → +2」)は、前と後の両方の数に付けて出す
function arrowParts(a, b) {
  const ta = a.match(/\d+(?:\.\d+)?|[^\d]+/g) || [], tb = b.match(/\d+(?:\.\d+)?|[^\d]+/g) || [];
  const isNum = t => /^\d/.test(t);
  let i = 0;
  while (i < ta.length && i < tb.length && ta[i] === tb[i] && !isNum(ta[i])) i++;
  let j = 0;
  while (j < ta.length - i && j < tb.length - i && ta[ta.length - 1 - j] === tb[tb.length - 1 - j] && !isNum(ta[ta.length - 1 - j])) j++;
  const ma = ta.slice(i, ta.length - j), mb = tb.slice(i, tb.length - j);
  if (ma.length !== 1 || mb.length !== 1 || !isNum(ma[0]) || !isNum(mb[0])) return ["", a, b, ""];
  const pre = ta.slice(0, i).join(""), sign = /[+\-]$/.test(pre) ? pre.slice(-1) : "";
  return [sign ? pre.slice(0, -1) : pre, sign + ma[0], sign + mb[0], ta.slice(ta.length - j).join("")];
}
// フィルターの段の数値。上から、数値(スキル・効果のまとまりごと。2つ目以降のスキルと、まとまりには見出しを付ける)、知らせ、
// 付けたサポートの「数値に入らない効果」の文(サポートごと)。中身が多い時は、枠の中でスクロールする(下の一覧を隠さない)。
// 同じメインスキルのまま書き直す時は、スクロールの位置を残す
function renderNumbers() {
  const box = $("numbers");
  if (!box) return;
  const m = state.main, c = cache[state.game], top = m && box._main === m ? box.scrollTop : 0;
  box.innerHTML = ""; box._main = m;
  if (!m || !c) return;
  const res = currentNumbers();
  if (!res) return;
  const span = (cls, text) => { const e = document.createElement("span"); e.className = cls; e.textContent = text; return e; };
  for (const [k, a, b, tag] of res.rows) {
    const cell = div("num");
    if (tag) cell.appendChild(span("g", tag));
    cell.appendChild(span("k", k));
    if (a === b) cell.appendChild(document.createTextNode(a));
    else {
      const [pre, x, y, post] = arrowParts(a, b);
      cell.append(document.createTextNode(pre + x + " → "), span("chg", y), document.createTextNode(post));
    }
    box.appendChild(cell);
  }
  const notes = [];
  if (res.error) notes.push(fill(CALC_FAIL, res.error));
  if (state.sups.length && !m.cannotSupport) {
    if (m.noSupport) notes.push(NO_SUPPORT_NUM_NOTE);
    else if (!c.calc) notes.push(CALC_WAIT);
    else if (c.calc.error) notes.push(fill(CALC_ERROR, c.calc.error));
    else if (c.calc.warn) notes.push(c.calc.warn);
  }
  for (const n of notes) box.appendChild(div("num note", n));
  // 数値に入らない効果の文(付けた順)
  const withAst = res.ast ? state.sups.filter(s => res.ast.get(s)) : [];
  if (withAst.length) {
    const fx = div("num fx");
    fx.appendChild(div("fh", AST_NUM_HEAD));
    for (const s of withAst) {
      const row = div("fr"), text = div("ft");
      for (const t of res.ast.get(s)) text.appendChild(div("", t));
      row.append(div("fn", nameOf(s)), text);
      fx.appendChild(row);
    }
    box.appendChild(fx);
  }
  box.scrollTop = top;
}

function div(cls, text) { const e = document.createElement("div"); e.className = cls; if (text !== undefined) e.textContent = text; return e; }
// 左の枠とマウスを乗せた時の表示で、同じ中身を作る。afterTags: タグの下に足す物(左の枠の「付けたサポート」)
function fillDetail(box, s, headExtra, afterTags) {
  const head = div("d-head"); head.appendChild(div("d-name", nameOf(s)));
  if (headExtra) head.appendChild(headExtra);
  box.appendChild(head);
  if (s.ja && s.ja !== s.en) box.appendChild(div("d-en", s.en));
  const ex = extra(s); if (ex) box.appendChild(div("d-extra", ex));
  const tags = visibleTags(s).map(t => state.data.tagName(t));
  if (tags.length) box.appendChild(div("d-tags", tags.join("・")));
  const det = cache[state.game] && cache[state.game].details;
  const fx = det && !det.error ? det.effects(s) : null;
  // 装備条件(使い始められる条件)は、「レベル N の値」の数値と分けて、タグの下に出す
  if (fx && fx.req && fx.req.length) box.appendChild(propsTable(fx.req));
  if (afterTags) afterTags(box);
  const text = s.desc || s.sup || (det && !det.error ? det.text(s) : "");
  // 説明の中身がまだ無い時は、説明の文と知らせだけを出す
  const textOnly = note => { if (text) box.appendChild(div("d-text", text)); if (note) box.appendChild(div("d-wait", note)); };
  if (!det) { textOnly("効果を読み込んでいます…"); ensureDetails(); return; }
  if (det.error) { textOnly("効果を読み込めませんでした(" + det.error + ")"); return; }
  if (fx && fx.loading) { textOnly("効果を読み込んでいます…"); return; }
  if (fx && fx.error) { textOnly("効果の数値を読み込めませんでした(" + fx.error + ")"); return; }
  const blocks = (fx && fx.blocks) || [];
  if (!blocks.length) textOnly("");
  // 1つ目: レベル・数値の欄・説明の文・効果。2つ目以降のスキル: 名前・数値の欄・説明の文・効果
  let lineCount = 0;
  blocks.forEach((b, i) => {
    if (i) box.appendChild(div("d-part", b.heading || ""));
    else if (fx.level) box.appendChild(div("d-sub", "レベル " + fx.level + " の値"));
    if (b.props.length) box.appendChild(propsTable(b.props));
    const desc = b.desc !== undefined ? b.desc : i ? "" : text;
    if (desc) box.appendChild(div("d-text", desc));
    for (const sec of b.sections) {
      if (!sec.lines.length && !sec.props.length) continue;
      if (sec.label) box.appendChild(div("d-label", sec.label));
      if (sec.props.length) box.appendChild(propsTable(sec.props));
      if (!sec.lines.length) continue;
      const ul = document.createElement("ul"); ul.className = "d-stats";
      for (const t of sec.lines) { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }
      box.appendChild(ul);
      lineCount += sec.lines.length;
    }
  });
  if (!lineCount && det.fxError) box.appendChild(div("d-wait", "効果の数値を読み込めませんでした(" + det.fxError + ")"));
  const warn = det.warn && det.warn();
  if (warn) box.appendChild(div("d-wait", warn));
}
// 数値の欄: 左に名前、右に値。名前の無い行(例: 「1回分保持可能」)は、横いっぱいに出す
function propsTable(rows) {
  const t = div("d-props");
  for (const [k, v] of rows) {
    if (k === null) t.appendChild(div("w", v));
    else t.append(div("k", k), div("v", v));
  }
  return t;
}

// ---- マウスを乗せた時の詳細 ----
// 列の行は、スキル・サポートの詳細。付けられないサポートの行(灰色)は、一番上に理由を出す。
// 左の枠の「付けたサポート」の行は、行の _build で作る(数値に入らない効果の文と、サポートの詳細)
let tipTimer = 0, tipFor = null, tipAnchor = null, tipScroll = 0;
function tipEnter(li, s) { clearTimeout(tipTimer); tipTimer = setTimeout(() => showTip(li, s), 250); }
function hideTip() { clearTimeout(tipTimer); tipFor = null; tipAnchor = null; $("tip").hidden = true; }
// 中身が変わった時(データを読み終えた時、サポートを付け外しした時)に、表示している物を作り直す。
// 行が作り直された時は、同じ物の新しい行に付け直す(無くなった時は消す)
function refreshTip() {
  if (!tipFor || !tipAnchor) return;
  let li = tipAnchor;
  if (!li.isConnected) li = [...document.querySelectorAll(li.classList.contains("d-sup") ? "#mainBody .d-sup" : "#board li")].find(e => e._item === tipFor);
  if (li) showTip(li, tipFor); else hideTip();
}
function showTip(li, s) {
  const tip = $("tip"); tipFor = s; tipAnchor = li; tipScroll = $("mainBody").scrollTop;
  tip.innerHTML = "";
  if (li._build) li._build(tip);
  else { if (li._reason) tip.appendChild(div("d-note top", li._reason)); fillDetail(tip, s); }
  tip.style.left = "0px"; tip.style.top = "0px"; tip.style.fontSize = ""; tip.classList.remove("two"); tip.hidden = false;
  // 画面の高さに入らない時だけ、文字を小さくする。一番小さくしても入らない時だけ、2列に分けて元の文字の大きさに戻す
  // (2列でも入らない時は、また小さくする。2列の時は、入らない分が横の3列目に出るので、横の幅でも確かめる)
  const fitsH = () => tip.scrollHeight <= tip.clientHeight, fits2 = () => fitsH() && tip.scrollWidth <= tip.clientWidth;
  for (const fs of [13, 12, 11, 10]) { if (fitsH()) break; tip.style.fontSize = fs + "px"; }
  if (!fitsH()) {
    tip.classList.add("two"); tip.style.fontSize = "";
    for (const fs of [13, 12, 11, 10]) { if (fits2()) break; tip.style.fontSize = fs + "px"; }
  }
  // 行の右に出す。右に入らない時は左。上下は画面の中に収める
  const r = li.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, W = window.innerWidth, H = window.innerHeight, m = 8;
  let x = r.right + m;
  if (x + w > W - m) x = r.left - m - w;
  if (x < m) x = Math.max(m, W - m - w);
  let y = r.top;
  if (y + h > H - m) y = H - m - h;
  if (y < m) y = m;
  tip.style.left = x + "px"; tip.style.top = y + "px";
}
$("board").addEventListener("scroll", hideTip, true);
// 左の枠をスクロールした時は、左の枠の行に出している物だけを消す(左の枠を書き直してスクロールの位置を戻した時は、消さない)
$("mainBody").addEventListener("scroll", () => { if (tipAnchor && $("mainBody").contains(tipAnchor) && $("mainBody").scrollTop !== tipScroll) hideTip(); });
window.addEventListener("resize", hideTip);

// ---- 表示 ----
async function loadGame(game) {
  hideTip(); hideCtx();
  $("status").className = ""; $("status").textContent = "データを読み込んでいます…"; $("board").innerHTML = ""; $("filters").innerHTML = "";
  state.main = null; state.sups = []; state.filters = {}; renderMain();
  try {
    if (!cache[game]) cache[game] = game === "poe1" ? await loadPoe1() : await loadPoe2();
  } catch (e) {
    $("status").className = "error";
    $("status").textContent = "データを読み込めませんでした。インターネットの接続を確かめてから、ページを開き直してください。(" + e.message + ")";
    return;
  }
  if (game !== state.game) return;
  state.data = cache[game];
  if (!state.data.tidy) {
    state.data.skills = tidySkills(state.data.skills); state.data.tidy = true;
    state.data.skills.sort(sortByName); state.data.supports.sort(sortByName);
    state.data.filterDefs = buildFilterDefs();
  }
  $("status").textContent = state.data.ascWarn || "";
  renderFilters();
  renderMain(); renderBoard();
}

// 左の枠: メインスキルの名前・タグ・付けたサポート・詳細。同じメインスキルのまま書き直す時は、スクロールの位置を残す
function renderMain() {
  const body = $("mainBody"), main = state.data ? state.main : null;
  const top = main && body._main === main ? body.scrollTop : 0;
  body.innerHTML = ""; body._main = main;
  if (!main) { body.appendChild(div("d-empty", "右の「スキル一覧」から、メインスキルにするスキルをクリックしてください。")); renderNumbers(); return; }
  const x = document.createElement("button"); x.id = "mainClear"; x.title = "メインスキルの選択を外す"; x.textContent = "×";
  x.addEventListener("click", () => { state.main = null; state.sups = []; renderMain(); renderBoard(); });
  fillDetail(body, main, x, attachedList);
  if (main.noSupport) body.appendChild(div("d-note", ASC_NOTE));
  if (main.cannotSupport) body.appendChild(div("d-note", CANNOT_NOTE));
  body.scrollTop = top;
  ensureCalc(); renderNumbers();
}
// 左の枠の「付けたサポート」(タグの下)。ゲームでサポートを付けられないスキル(表の印)には出さない。
// 数値に入らない効果があるサポートには「＊」を付け、マウスを乗せると、その効果の文とサポートの詳細を出す
function attachedList(box) {
  const main = state.main, sups = state.sups;
  if (!main || main.cannotSupport) return;
  box.appendChild(div("d-supH", "付けたサポート(" + sups.length + "/" + MAX_SUPPORTS + ")"));
  if (!sups.length) { box.appendChild(div("d-supNote", SUP_EMPTY_NOTE)); return; }
  const res = currentNumbers(), ast = res && res.ast;
  let anyAst = false;
  for (const s of sups) {
    const row = div("d-sup"), nm = div("nm", nameOf(s));
    if (ast && ast.get(s)) { const a = document.createElement("span"); a.className = "ast"; a.textContent = "＊"; nm.appendChild(a); anyAst = true; }
    const x = document.createElement("button"); x.title = "このサポートを外す"; x.textContent = "×";
    x.addEventListener("click", e => { e.stopPropagation(); toggleSupport(s); });
    row.append(nm, x);
    row._item = s; row._build = tip => supTip(tip, s);
    row.addEventListener("mouseenter", () => tipEnter(row, s));
    row.addEventListener("mouseleave", hideTip);
    row.addEventListener("contextmenu", e => showCtx(e, s));
    box.appendChild(row);
  }
  if (anyAst) box.appendChild(div("d-supNote", AST_NOTE));
}
function supTip(tip, s) {
  const res = currentNumbers(), lines = res && res.ast && res.ast.get(s);
  if (lines && lines.length) {
    const b = div("d-ast"); b.appendChild(div("d-label", AST_HEAD));
    const ul = document.createElement("ul"); ul.className = "d-stats";
    for (const t of lines) { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); }
    b.appendChild(ul); tip.appendChild(b);
  }
  fillDetail(tip, s);
}

// メインスキルの列に並べるサポート。ゲームでサポートを付けられないスキル(表の印)には並べない。
// アセンダンシーのスキル(POE1)は、同じタグを持つサポート(参考)
function supportsOf(main) {
  if (main.cannotSupport) return [];
  const heads = new Set(visibleTags(main));
  return main.noSupport ? state.data.supports.filter(s => s.tags.some(t => heads.has(t))) : state.data.supports.filter(s => canSupport(s, main));
}
// サポートを付けられない理由(灰色の行の、マウスを乗せた時の表示の一番上に出す)。付けられる時は ""
function blockReason(c, main = state.main, sups = state.sups) {
  if (!main || sups.includes(c)) return "";
  if (sups.length >= MAX_SUPPORTS) return SUP_MAX_NOTE;
  // 同じカテゴリーのサポート(POE2)は、1つのスキルに1つだけ(ゲームと同じ文)
  const fam = (c.fam || []).find(f => sups.some(s => (s.fam || []).includes(f)));
  if (fam !== undefined) {
    const same = sups.find(s => (s.fam || []).includes(fam)), det = cache[state.game] && cache[state.game].details;
    const text = (det && det.ui && det.ui.byId.get("ItemErrorSupportGemFamilyLimitReached")) || SUP_FAMILY_NOTE;
    const name = (c.famNames || [])[(c.fam || []).indexOf(fam)];
    return fill(text, 1) + "(" + (name ? "カテゴリー「" + name + "」の、" : "") + "付けたサポート「" + nameOf(same) + "」)";
  }
  if (main.noSupport) return "";   // ゲームではサポートを付けられないので、スキルの種類では比べない
  const next = [...sups, c];
  if (allFit(main, next)) return "";
  // 付けたサポートが足した種類で、このサポートが付けられなくなった時と、このサポートが足す種類で、付けたサポートが付けられなくなる時
  if (!partsWith(main, sups).some(p => fitsIn(c, p))) {
    const by = sups.filter(s => !partsWith(main, [s]).some(p => fitsIn(c, p)));
    return fill(SUP_TYPE_NOTE, (by.length ? by : sups).map(nameOf).join("」「"));
  }
  const parts = partsWith(main, next), broken = sups.filter(s => !parts.some(p => fitsIn(s, p)));
  if (broken.length) return fill(SUP_BREAK_NOTE, broken.map(nameOf).join("」「"));
  return sups.length ? fill(SUP_TYPE_NOTE, sups.map(nameOf).join("」「")) : "";
}
function toggleSupport(s) {
  const i = state.sups.indexOf(s);
  if (i >= 0) state.sups.splice(i, 1);
  else if (blockReason(s)) return;
  else state.sups.push(s);
  supportsChanged();
}
// サポートを付け外しした時: 列の行の色と灰色を直し、スキルの列を入れ替え、左の枠と数値を書き直す
function supportsChanged() {
  for (const li of document.querySelectorAll("#board li")) if (li._update) li._update();
  const old = document.querySelector("#board .col.skills");
  if (old) old.replaceWith(skillColumn());
  renderMain(); refreshTip();
}
function selectMain(s) {
  state.main = s;
  $("filter").value = "";   // 名前で探し終えたので、シナジーの一覧を名前で狭めない
  // 付けたサポートは、新しいメインスキルにも付けられる物だけを、付けた順のまま残す
  const list = supportsOf(s), kept = [];
  for (const x of state.sups) if (list.includes(x) && !blockReason(x, s, kept)) kept.push(x);
  state.sups = kept;
  renderMain(); renderBoard();
}

// スキルの列: メインスキルを選ぶ前はフィルターで絞った全部、選んだ後は同じタグを持つ物(シナジーがありそうな物)。
// サポートを付けた時は、付けたサポートを全部付けられるスキル(フィルターで絞った全部)に入れ替える。メインスキルは左の枠にあるので出さない
function skillColumn() {
  const main = state.main, sups = state.sups;
  let list = state.data.skills.filter(passFilters), title = "スキル一覧", hint = "";
  if (main && sups.length) {
    list = list.filter(s => s !== main && sups.every(x => canSupport(x, s)) && allFit(s, sups));
    title = sups.length === 1 ? "「" + nameOf(sups[0]) + "」を付けられるスキル" : "付けたサポートを全部付けられるスキル";
    hint = "サポートジェムをもう一度クリックすると、選択を外します";
  } else if (main) {
    const heads = new Set(visibleTags(main));
    list = list.filter(s => s !== main && s.tags.some(t => heads.has(t)));
    title = "シナジーがありそうなスキル";
    hint = "メインスキルと同じタグを持つスキル";
  }
  return column(title, list, hint, "skills", () => false, selectMain);
}
function renderBoard() {
  hideTip();
  const d = state.data, main = state.main, board = $("board");
  board.innerHTML = "";
  board.appendChild(skillColumn());
  if (!main) return;
  // サポートジェムの列: メインスキルのタグの順に並べる。列の中は、ティアの高い順(2026-12-08 ユーザー「サポートジェムのそれぞれの並び順をティアの降順にして」)。
  // ティアが無い物(POE1 の全部と、POE2 のティアの無い物)は、ティアのある物の後ろ。同じティアの中は名前の順(一覧は名前の順に並べてあり、並べ替えは順を崩さない)
  // サポート内容の検索とサポートの段で絞る(付けたサポートは、絞っても外さない)
  const all = supportsOf(main), sups = all.filter(passSupFilters).sort((a, b) => (b.tier || 0) - (a.tier || 0)), used = new Set();
  for (const t of visibleTags(main)) {
    const items = sups.filter(s => s.tags.includes(t));
    items.forEach(s => used.add(s));
    if (items.length) board.appendChild(supportColumn(d.tagName(t), items));
  }
  const rest = sups.filter(s => !used.has(s));
  if (rest.length) board.appendChild(supportColumn(OTHER, rest));
  if (all.length && !sups.length) board.appendChild(supportColumn(SUP_NONE_TITLE, []));
}
function supportColumn(title, items) {
  const col = column(title, items, "サポートジェム", "", s => state.sups.includes(s), toggleSupport, s => blockReason(s));
  for (const li of col.querySelectorAll("li")) li.addEventListener("contextmenu", e => showCtx(e, li._item));
  return col;
}
// 列。offReason(物) が文を返す行は、灰色にしてクリックできなくし、マウスを乗せた時に理由を出す
function column(title, items, hint, cls, isOn, onClick, offReason) {
  const col = document.createElement("section"); col.className = "col " + cls;
  const h = document.createElement("h2"); h.textContent = title;
  const c = document.createElement("span"); c.className = "count"; c.textContent = items.length + " 個"; h.appendChild(c);
  col.appendChild(h);
  if (hint) col.appendChild(div("hint", hint));
  const ul = document.createElement("ul");
  for (const s of items) {
    const li = document.createElement("li"), nm = div("nm");
    nm.appendChild(document.createTextNode(nameOf(s)));
    if (s.asc || s.note) { const t = document.createElement("span"); t.className = "tag2"; t.textContent = extra(s); nm.appendChild(t); }
    if (s.ja && s.ja !== s.en) { const en = document.createElement("span"); en.className = "en"; en.textContent = s.en; nm.appendChild(en); }
    li.appendChild(nm);
    if (s.badge) li.appendChild(badge(s.badge));
    li._item = s;
    li._update = () => {
      li._reason = offReason ? offReason(s) : "";
      li.className = [s.color ? "c-" + s.color : "", isOn(s) ? "on" : "", li._reason ? "off" : ""].filter(Boolean).join(" ");
    };
    li._update();
    li.addEventListener("click", () => { if (!li._reason) onClick(s); });
    li.addEventListener("mouseenter", () => tipEnter(li, s));
    li.addEventListener("mouseleave", hideTip);
    ul.appendChild(li);
  }
  if (!items.length) col.appendChild(div("hint", "当てはまる物がありません。"));
  col.appendChild(ul);
  return col;
}
// 名前の欄の右端の印(ティア・装備条件のレベル)
function badge(text) { const b = document.createElement("span"); b.className = "bd"; b.textContent = text; return b; }
// 装備条件のレベル(POE1 の全部と、POE2 の ActorLevel で補う物)は、効果のデータを読み終えてから決まるので、その時に今の列の印を直す
function addBadges() {
  for (const li of document.querySelectorAll("#board li")) {
    const t = li._item && li._item.badge, e = li.querySelector(".bd");
    if (e && e.textContent !== t) { if (t) e.textContent = t; else e.remove(); }
    else if (!e && t) li.appendChild(badge(t));
  }
}

function setButtons() { for (const b of document.querySelectorAll("#gameButtons button")) b.classList.toggle("on", b.dataset.game === state.game); }
$("gameButtons").addEventListener("click", e => {
  const g = e.target.dataset && e.target.dataset.game; if (!g || g === state.game) return;
  state.game = g; localStorage.setItem("sgf.game", g); setButtons(); $("filter").value = ""; $("supFilter").value = ""; loadGame(g);
});
$("filter").addEventListener("input", () => { if (state.data) renderBoard(); });
// サポート内容の検索: 入力するたびにサポートジェムの列を絞る。入力を決めた時(Enter を押した時・欄から離れた時)に、履歴に入れる
$("supFilter").addEventListener("input", () => { if (state.data) { ensureDetails(); renderBoard(); } });
$("supFilter").addEventListener("change", e => addSupHistory(e.target.value));
function supHistory() {
  try { const a = JSON.parse(localStorage.getItem(SUP_HISTORY_KEY) || "[]"); return Array.isArray(a) ? a.filter(x => typeof x === "string" && x.trim()) : []; } catch (e) { return []; }
}
function renderSupHistory() {
  const dl = $("supHistory"); dl.innerHTML = "";
  for (const t of supHistory()) { const o = document.createElement("option"); o.value = t; dl.appendChild(o); }
}
function addSupHistory(text) {
  const t = String(text || "").trim();
  if (!t) return;
  try { localStorage.setItem(SUP_HISTORY_KEY, JSON.stringify([t, ...supHistory().filter(x => x !== t)].slice(0, SUP_HISTORY_MAX))); } catch (e) { /* 保存できないブラウザでは、履歴を残さない */ }
  renderSupHistory();
}
// ---- サポートジェムの右クリックのメニュー(2026-12-09 ユーザー「サポートジェムを右クリックした時にpoe2dbのそのアイテムに飛ぶメニューを追加して欲しい」) ----
const dbUrl = s => DB_SITES[state.game].url + encodeURIComponent(s.en.replace(/'/g, "").replace(/ /g, "_"));
function showCtx(e, s) {
  if (!s || !DB_SITES[state.game]) return;
  e.preventDefault(); hideTip();
  const m = $("ctx");
  const a = $("ctxOpen"); a.textContent = fill(DB_OPEN, DB_SITES[state.game].name); a.href = dbUrl(s);
  m.style.left = "0px"; m.style.top = "0px"; m.hidden = false;
  // マウスの位置に出す。画面の外に出る時は、画面の中に収める
  const w = m.offsetWidth, h = m.offsetHeight, M = 4;
  m.style.left = Math.max(M, Math.min(e.clientX, window.innerWidth - w - M)) + "px";
  m.style.top = Math.max(M, Math.min(e.clientY, window.innerHeight - h - M)) + "px";
}
function hideCtx() { $("ctx").hidden = true; }
// リンクを開いた後(ブラウザが新しいタブで開く)に、メニューを消す
$("ctxOpen").addEventListener("click", e => { e.stopPropagation(); setTimeout(hideCtx); });
document.addEventListener("click", hideCtx);
document.addEventListener("keydown", e => { if (e.key === "Escape") hideCtx(); });
// ほかの所で右クリックした時(サポートの行では、この後に出し直す)・スクロールした時・画面の大きさを変えた時は消す
document.addEventListener("contextmenu", hideCtx, true);
document.addEventListener("scroll", hideCtx, true);
window.addEventListener("resize", hideCtx);
window.addEventListener("blur", hideCtx);
renderSupHistory();
setButtons();
loadGame(state.game);
