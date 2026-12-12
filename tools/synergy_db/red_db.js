// Synergy Checker の赤字(付けても効果が無いサポート)の元になる事実を、DB の red に入れる形で作る(DB を作る道具の部品)。
// 2026-12-09 ユーザー「進めて」(赤字の進め方)。Synergy Checker のセッションが作り、管理セッションの DB を作る道具が読み込む。
// 使い方: db.red = await SYNERGY_RED.build(game, db, getText)
//   game: 'poe2' か 'poe1'。db: 書き出す前の DB
//     POE2 は skills・supports・numbers.defs を読む。POE1 は skills・supports・numbers.gemKey・numbers.units と、RePoE の gems.json(英語)を読む
//   getText(アドレス): 道具の読み込み(ページが読むアドレスを、手元の写しに読み替える物。読めない時は例外)
//   返す物: DB の red に入れる物(形は DBの仕様.md の「red(赤字の事実)」)。一部の表を読めない時は、red.warn に文を入れる
// 決め方(ユーザーが承認した決まり):
//   サポートが働くのに要る状態異常やダメージの種類を、メインスキルと付けたサポートで起こせない時に、赤字にする。
//   武器・パッシブ・ほかのスキルから来る物は、無い物として見る。アタックのスキルは、武器の物理ダメージだけとして見る。
//   ミニオンを出すスキルでは、赤字にしない(ページが決める)。分からない時は、赤字にしない。
// POE2 の状態異常の決まりは、ゲームの言葉の表(KeywordPopups)のとおり:
//   Ailments = 出血・発火・冷却・凍結・感電・Electrocute・毒(ピンは状態異常ではない)。
//   冷気のヒットで冷却と凍結、火のヒットで発火、雷のヒットで感電。毒と出血は確率が要る(毒は物理か混沌、出血は物理のヒット)。
//   Electrocute とピンは、決まったスキルと効果でしか溜まらない。切開(Incision)は、ヒットされた時の出血の確率を敵に与える。
// POE1 の状態異常: 毒・出血・発火・冷却・凍結・感電と、焦げ・脆弱・消耗(元素系状態異常の別の形)。
//   冷気のヒットで冷却(全部の冷気のヒットが冷却する)、発火・凍結・感電は、その元素のヒットのクリティカルで付与できる。
//   毒と出血は確率が要る(毒は物理か混沌、出血は物理のヒット)。焦げ・脆弱・消耗は、確率と、その元素(火・冷気・雷)のヒットが要る。
//   燃焼(Burning)は、発火か、火の継続ダメージ。
(function (root) {
'use strict';

const DAT = 'https://raw.githubusercontent.com/repoe-fork/dat-export/develop/current/';
const REPOE1 = 'https://repoe-fork.github.io/';
const DTYPES = ['physical', 'fire', 'cold', 'lightning', 'chaos'];
const ELEMENTAL_TYPES = ['fire', 'cold', 'lightning'];
const DMG_AIL = ['bleed', 'ignite', 'poison'];
// ヒットするスキルの種類(ActiveSkillType の名前)。POE2 1.0 で、Damage が Hit に名前を変えた(2026-12-12。POE1 の表は Damage だけ)
const HIT_TYPES = ['Damage', 'Hit'];
const hasHitType = set => HIT_TYPES.some(t => set.has(t));

// ---- POE2 ----
const AIL7 = ['poison', 'bleed', 'ignite', 'chill', 'freeze', 'shock', 'electrocute'];
const ELEM_AIL = ['ignite', 'chill', 'freeze', 'shock', 'electrocute'];
const AILMENTS = [...AIL7, 'pin'];
// ページに渡す決まり(ページは、この決まりで、付けたサポートの組み合わせから起こせる物を決める)
const RULES = {
  ailments: AILMENTS, types: DTYPES,
  // ヒットのダメージの種類だけで起こせる状態異常
  byHit: { ignite: ['fire'], chill: ['cold'], freeze: ['cold'], shock: ['lightning'] },
  // 確率(chance)と、そのダメージの種類のヒットが要る状態異常
  byChance: { poison: ['physical', 'chaos'], bleed: ['physical'] },
  // 理由の文で、全部が当てはまる時に1つの名前にまとめる物
  groups: { ailments: AIL7, elementalAilments: ELEM_AIL, damagingAilments: DMG_AIL },
};
// 理由の文に使う名前(ゲームの言葉の表 KeywordPopups の Id)
const KW_NAME = {
  poison: 'Poison', bleed: 'Bleeding', ignite: 'Ignite', chill: 'Chill', freeze: 'Freeze', shock: 'Shock', electrocute: 'Electrocute', pin: 'Pinned',
  physical: 'Physical', fire: 'Fire', cold: 'Cold', lightning: 'Lightning', chaos: 'Chaos', hit: 'Hit',
  ailments: 'Ailments', elementalAilments: 'ElementalAilments', damagingAilments: 'DamagingAilments',
};

// ---- POE1 ----
const AIL1 = ['poison', 'bleed', 'ignite', 'chill', 'freeze', 'shock', 'scorch', 'brittle', 'sap'];
const ELEM1 = ['ignite', 'chill', 'freeze', 'shock', 'scorch', 'brittle', 'sap'];
const NONDMG1 = ['chill', 'freeze', 'shock', 'scorch', 'brittle', 'sap'];
const RULES1 = {
  ailments: AIL1, types: DTYPES,
  byHit: { ignite: ['fire'], chill: ['cold'], freeze: ['cold'], shock: ['lightning'] },
  byChance: { poison: ['physical', 'chaos'], bleed: ['physical'], scorch: ['fire'], brittle: ['cold'], sap: ['lightning'] },
  // ダメージ性状態異常は、POE1 のゲームの表に名前が無いので、まとめない
  groups: { ailments: AIL1, elementalAilments: ELEM1 },
  // 別の印の組で決まる印(どれか1つの組の印が全部そろえば、その印もそろう): 燃焼 = 発火か、火の継続ダメージ
  alias: { burn: [['ignite'], ['dot:fire']] },
};
// 理由の文に使う名前(POE1 のゲームの表: [表, Id, 列])。言葉の表(KeywordPopups)に無い物は、バフの表・キャラクター画面の数値の表・ゲーム画面の文の表から取る
const NAME_SRC1 = {
  poison: ['BuffDefinitions', 'poison', 'Name'], bleed: ['BuffDefinitions', 'bleeding', 'Name'], ignite: ['BuffDefinitions', 'ignited', 'Name'],
  chill: ['BuffDefinitions', 'chilled', 'Name'], freeze: ['BuffDefinitions', 'frozen', 'Name'], shock: ['BuffDefinitions', 'shocked', 'Name'],
  scorch: ['BuffDefinitions', 'scorched', 'Name'], brittle: ['BuffDefinitions', 'frostburn', 'Name'], sap: ['BuffDefinitions', 'sapped', 'Name'],
  physical: ['CharacterPanelStats', 'Secondary_PhysicalDamage', 'Text'], fire: ['CharacterPanelStats', 'Secondary_FireDamage', 'Text'],
  cold: ['CharacterPanelStats', 'Secondary_ColdDamage', 'Text'], lightning: ['CharacterPanelStats', 'Secondary_LightningDamage', 'Text'],
  chaos: ['CharacterPanelStats', 'Secondary_ChaosDamage', 'Text'],
  ailments: ['ClientStrings', 'TutorialPanelStatusAilments', 'Text'], elementalAilments: ['KeywordPopups', 'ElementalAilments', 'Term'],
};

// 効果の文の印([Id|文字])のうち、状態異常を表す物(ゲームの言葉の表の Id)
// (Primed は、Electrocute の溜まりが 40% 以上の敵なので、Electrocute を溜められる時だけ起きる)
const KW_AIL = {
  Poison: ['poison'], Bleeding: ['bleed'], Incision: ['bleed'], Ignite: ['ignite'], Flammability: ['ignite'],
  Chill: ['chill'], Freeze: ['freeze'], Frozen: ['freeze'], Shock: ['shock'], Electrocute: ['electrocute'], PrimedElectrocution: ['electrocute'], Pinned: ['pin'],
};
// 印の無い言葉
const PLAIN = [
  [/\bpoison(s|ed|ing)?\b/i, 'poison'], [/\bbleed(s|ing)?\b/i, 'bleed'], [/\bignit(e|es|ed|ing)\b/i, 'ignite'],
  [/\bchill(s|ed|ing)?\b/i, 'chill'], [/\bfreez(e|es|ing)\b|\bfrozen\b/i, 'freeze'], [/\bshock(s|ed|ing)?\b/i, 'shock'],
  [/\belectrocut(e|es|ed|ing|ion)\b/i, 'electrocute'], [/\bpin(s|ned|ning)?\b/i, 'pin'],
];
// POE1(Electrocute とピンは無い。焦げ・脆弱・消耗と、燃焼がある)
const PLAIN1 = [
  [/\bpoison(s|ed|ing)?\b/i, 'poison'], [/\bbleed(s|ing)?\b/i, 'bleed'], [/\bignit(e|es|ed|ing)\b/i, 'ignite'],
  [/\bchill(s|ed|ing)?\b/i, 'chill'], [/\bfreez(e|es|ing)\b|\bfrozen\b/i, 'freeze'], [/\bshock(s|ed|ing)?\b/i, 'shock'],
  [/\bscorch(es|ed|ing)?\b/i, 'scorch'], [/\bbrittle\b/i, 'brittle'], [/\bsap(s|ped|ping)?\b/i, 'sap'], [/\bburning\b/i, 'burn'],
];
// 印の無い、まとまりの言葉: [言葉, 当てはまる物(どれか1つ)]。当てはまる物が null の言葉は、条件にしない
const PLAIN_GROUP = [[/\belemental ailments?\b/i, ELEM_AIL], [/\bdamaging ailments?\b/i, DMG_AIL], [/\bailments?\b/i, AIL7]];
// POE1: 継続ダメージの言葉は、継続ダメージを持つか、その種類のダメージ性状態異常を付与できれば効く(物理は出血、火は発火、混沌は毒)
const DOT_AIL1 = { physical: ['bleed'], fire: ['ignite'], chaos: ['poison'] };
const PLAIN_GROUP1 = [
  [/\bhits and ailments\b/i, null],                                  // ヒットと状態異常の両方に効く(状態異常の条件ではない)
  [/\bnon-ailments? damage over time\b/i, ['dot']],                  // 状態異常でない継続ダメージ
  [/\bnon-ailments?\b/i, null],
  [/\bdamage over time multiplier for ailments\b/i, DMG_AIL],        // ダメージを与える状態異常だけに効く
  [/\bdamage with\s+ailments\b/i, DMG_AIL],
  [/\bnon-damaging ailments?\b/i, NONDMG1],
  [/\belemental ailments?\b/i, ELEM1],
  [/\bdamaging ailments?\b/i, DMG_AIL],
  [/\b(physical|fire|cold|lightning|chaos) damage over time\b/i, m => ['dot:' + m[1].toLowerCase(), ...(DOT_AIL1[m[1].toLowerCase()] || [])]],
  [/\bdamage over time\b/i, ['dot', ...DMG_AIL]],
  [/\bailments?\b/i, AIL1],
];
// POE1: 主語のすぐ後ろか、文の頭にある状態異常の言葉(「Supported Skills Damage and Chill Enemies」など)は、付与する動き(条件ではない)
const VERB1 = /(^\s*|[.!]\s+|\n\s*|Supported (?:Skills|Attacks|Spells)\s+(?:Damage and\s+)?)(chill|shock|ignite|freeze|poison|scorch|sap|bleed)(?=\s+enem(?:y|ies)\b)(?!\s+enem(?:y|ies)\s+as though)/gi;
// 敵の状態としての状態異常(「Bleeding Enemies」「Enemies which are Chilled」など)。ほかのスキルが付与しても効く(理由の文に使う)
// (「Shock Enemies as though」は付与する動き。「Effect of Ailments on Enemies」「Duration of Ailments on Enemies」は、このスキルが付与した物の効果)
const FOE_AFTER_DIRECT = /^\s*(?:enem(?:y|ies)|targets?|monsters?)\b(?!\s+as though)/i;
const FOE_AFTER_ON = /^\s*on (?:the |an? )?(?:enem(?:y|ies)|targets?)\b/i;
const FOE_BEFORE = /\b(?:enem(?:y|ies)|targets?)\s+(?:that|which|who)\s+(?:are|is)\s*$/i;
const FOE_NOT_BEFORE = /(non-|\b(?:effect|duration)\s+of\s+)\s*$/i;
// 「Consume [Freeze]」「Consume all [Ailments]」: 敵に付いている状態異常を消費する(ほかのスキルが付与した物も消費する)
const FOE_CONSUME = /\bconsum(?:e|es|ed|ing)\s+(?:all\s+)?$/i;

const T_ALT = '(physical|fire|cold|lightning|chaos|elemental)';
const typesOfWord = w => w === 'elemental' ? ELEMENTAL_TYPES : [w];

// 付与できなくする効果(内部の名前)
const BLOCK = {
  never_freeze: ['freeze'], never_freeze_or_chill: ['freeze', 'chill'], never_ignite: ['ignite'], never_shock: ['shock'],
  cannot_electrocute: ['electrocute'], cannot_poison: ['poison'], cannot_cause_bleeding: ['bleed'], cannot_pin: ['pin'],
  active_skill_never_freeze_shock_ignite: ['freeze', 'shock', 'ignite'], cannot_inflict_elemental_ailments: ELEM_AIL,
  cold_damage_cannot_chill: ['chill'],
  deal_no_elemental_damage: ELEMENTAL_TYPES.map(t => 'type:' + t), base_deal_no_chaos_damage: ['type:chaos'],
};
// POE1 で足す物(「cannot_inflict_status_ailments」の文は「元素系状態異常を付与できない」)
const BLOCK1 = Object.assign({}, BLOCK, {
  never_chill: ['chill'], cannot_inflict_status_ailments: ELEM1, cannot_inflict_elemental_ailments: ELEM1,
  deal_no_non_elemental_damage: ['type:physical', 'type:chaos'],
});
// 付与する効果(内部の名前): chance = 確率(毒・出血など)、via = その種類のヒットのダメージで起こせる(vias は2つ以上)、give = ダメージに関わらず起こす(地面の効果など)
const GIVE = {
  'base_chance_to_poison_on_hit_%': { chance: 'poison' }, global_poison_on_hit: { chance: 'poison' },
  display_skill_poisons_without_hit: { give: 'poison' }, display_fake_attack_hit_poison: { give: 'poison' },
  'base_chance_to_inflict_bleeding_%': { chance: 'bleed' }, global_bleed_on_hit: { chance: 'bleed' }, apply_X_incision_on_hit: { chance: 'bleed' },
  always_ignite: { give: 'ignite' }, display_fake_attack_hit_ignite: { give: 'ignite' },
  base_chaos_damage_can_ignite: { via: ['ignite', 'chaos'] },
  physical_damage_can_freeze: { via: ['freeze', 'physical'] }, chaos_damage_can_freeze: { via: ['freeze', 'chaos'] },
  support_chaotic_freeze_dots_allow_enemies_to_be_frozen_by_chaos_damage: { via: ['freeze', 'chaos'] },
  chaos_damage_can_shock: { via: ['shock', 'chaos'] },
  base_lightning_damage_can_electrocute: { via: ['electrocute', 'lightning'] },
  support_pin_physical_damage_can_pin: { via: ['pin', 'physical'] }, base_all_damage_can_pin: { via: ['pin', 'any'] },
  support_shocking_leap_create_shocked_ground_on_leap: { give: 'shock' }, support_shocking_leap_shocked_ground_duration_ms: { give: 'shock' },
  support_trigger_shocked_ground_on_mark_activate: { give: 'shock' }, 'chance_to_trigger_shocked_ground_on_mark_activated_%': { give: 'shock' },
  'support_creeping_chill_cold_damage_equal_to_%_ice_crystal_maximum_life': { give: 'chill' },
  'support_burning_runes_base_fire_damage_equal_to_%_maximum_mana': { give: 'ignite' }, ball_lightning_infused_burning_ground_interval_ms: { give: 'ignite' },
  infernal_legion_minion_burning_effect_radius: { give: 'ignite' }, 'support_minions_ignite_for_%_max_life': { give: 'ignite' }, infernal_familiar_minion_burn_radius: { give: 'ignite' },
  has_freeze_cull: { give: 'freeze' }, active_skill_show_freeze_range_from_freezing_mark: { give: 'freeze' },
};
// POE1 で足す物
const GIVE1 = Object.assign({}, GIVE, {
  'bleed_on_hit_with_attacks_%': { chance: 'bleed' }, 'chance_to_bleed_on_hit_%_chance_in_blood_stance': { chance: 'bleed' },
  'skill_buff_grants_chance_to_poison_%': { chance: 'poison' }, 'chance_to_inflict_sapped_%': { chance: 'sap' },
  all_damage_can_ignite_freeze_shock: { vias: [['ignite', 'any'], ['freeze', 'any'], ['shock', 'any']] },
  always_freeze: { give: 'freeze' }, expanding_fire_cone_final_wave_always_ignite: { give: 'ignite' },
  inflict_equivalent_chill_on_inflicting_shock_with_hits: { via: ['chill', 'lightning'] }, inflict_equivalent_shock_on_inflicting_chill_with_hits: { via: ['shock', 'cold'] },
});
// 見ていない条件(印・クリティカル・チャージ・レイジなど)のうち、行の全部をその条件だけの効果にする物(印の付いた敵だけの効果)
const UNEXAMINED_KW = new Set(['Mark']);

// ---- ゲームごとの決まり(build の間だけ、そのゲームの物にする) ----
const GAMES = {
  poe2: { rules: RULES, kwGroup: { Ailments: AIL7, ElementalAilments: ELEM_AIL, DamagingAilments: DMG_AIL }, plain: PLAIN, plainGroup: PLAIN_GROUP, verb: null,
    block: BLOCK, give: GIVE, addConv: false, plainBlockIf: false, typeGive: {}, typeDot: {} },
  poe1: { rules: RULES1, kwGroup: { Ailments: AIL1, ElementalAilments: ELEM1, DamagingAilments: DMG_AIL }, plain: PLAIN1, plainGroup: PLAIN_GROUP1, verb: VERB1,
    block: BLOCK1, give: GIVE1, addConv: true, plainBlockIf: true,
    // スキルの種類から決まる物(冷却する領域を作るスキルは冷却する。燃焼させるスキルは火の継続ダメージを持つ)
    typeGive: { NonHitChill: ['chill'], ChillingArea: ['chill'] }, typeDot: { CausesBurning: ['fire'] } },
};
let G = GAMES.poe2;
const useGame = game => { G = GAMES[game] || GAMES.poe2; return G; };

// ダメージの種類を足す効果: [元の種類 または 'all', 足す種類の配列]
function readAdd(id) {
  let m;
  // POE1: 「X のダメージの N% を Y のダメージとして追加する・Y に変換する」
  if (G.addConv && (m = id.match(new RegExp('(^|_)' + T_ALT + '_damage_%_to_(add_as|convert_to)_' + T_ALT)))) return [m[2], typesOfWord(m[4])];
  if ((m = id.match(new RegExp('non_skill_base_' + T_ALT + '_damage_%_to_gain_as_' + T_ALT)))) return [m[1], typesOfWord(m[2])];
  if ((m = id.match(new RegExp('non_skill_base_all_damage_%_to_gain_as_' + T_ALT)))) return ['all', typesOfWord(m[1])];
  // 「最大マナの N% に等しい雷ダメージを追加する」など(アークメイジ・フロストメイジ)
  if ((m = id.match(new RegExp('(^|_)gain_' + T_ALT + '_damage_%_of_')))) return ['all', typesOfWord(m[2])];
  if (/resist/.test(id)) return null;
  if ((m = id.match(new RegExp('(gain_as|gained_as|gain_%_of_damage_as|added|grant_%_added|gain_%|_as_extra|gained_as_extra)_(extra_)?' + T_ALT + '(_attack)?(_damage|_with|_per|_fire|$)')))) return ['all', typesOfWord(m[3])];
  if ((m = id.match(new RegExp('_damage_%_to_gain_as_' + T_ALT))) || (m = id.match(new RegExp('_gained_as_(extra_)?' + T_ALT)))) return ['all', typesOfWord(m[m.length - 1])];
  if (id === 'all_damage_gained_as_cold_instead') return ['all', ['cold']];
  return null;
}
// ダメージの種類が条件の効果(その種類のダメージを強める・貫通する・その種類のダメージから何かをする)
function readTypeNeed(id) {
  // 「focus fire(狙いを集める)」は、火のダメージではない
  id = id.replace(/focus_fire/g, 'focus');
  const pats = [
    '(^|_)' + T_ALT + '(_and_' + T_ALT + ')?(_attack)?_damage_\\+%(_final)?', '(reduce|ignore)_enemy_(monster_)?' + T_ALT + '(_and_' + T_ALT + ')?_resistance', T_ALT + '_penetration',
    // その種類のヒットで発動する・その種類の耐性を下げる露出・その種類のダメージを反射されない・その種類のダメージで串刺しにできる
    'on_' + T_ALT + '_hit', 'inflict_' + T_ALT + '_exposure', '(^|_)' + T_ALT + '_damage_cannot_be_reflected', '(^|_)' + T_ALT + '_damage_can_impale',
    'ignore_enemy_(monster_)?' + T_ALT + '_damage_reduction', '(^|_)' + T_ALT + '_damage_%_dealt_as_armour_break', '(^|_)' + T_ALT + '_damage_taken_as_armour_break',
    'leech_from_' + T_ALT, 'from_' + T_ALT + '_attack_damage', 'dealing_' + T_ALT + '_damage', 'dealt_as_' + T_ALT + '_damage', 'on_' + T_ALT + '_crit',
    '(^|_)' + T_ALT + '_damage_roll', 'applies_to_' + T_ALT + '_and_' + T_ALT + '_damage', 'on_' + T_ALT + '_damage_hit', '(^|_)' + T_ALT + '_attack_damage',
    'elemental_damage_\\+%', 'support_attack_skills_' + T_ALT + '_damage',
  ];
  for (const p of pats) {
    const m = id.match(new RegExp(p));
    if (!m) continue;
    const words = m.slice(1).filter(x => x && DTYPES.concat('elemental').includes(x));
    if (!words.length && /elemental_damage/.test(m[0])) words.push('elemental');
    if (words.length) return [...new Set(words.flatMap(typesOfWord))];
  }
  // 効くダメージの種類が決まっている、敵に付ける効果(衰弱は混沌のダメージ、破砕と串刺しは物理のダメージにだけ効く)。
  // ほかの種類で串刺しにする物(例: 冷気のダメージで串刺しにできる)は除く
  if (/(^|_)wither(ed)?_on_hit/.test(id)) return ['chaos'];
  if (/(^|_)crush_on_hit|(^|_)impale(_|$)/.test(id) && !/(avoid|self|_taken)/.test(id) && !new RegExp(T_ALT).test(id)) return ['physical'];
  return null;
}
// その種類のスキルジェムのレベルを上げる効果(例: 「サポートされた火のスキルのレベル +1」): その種類のダメージを与えるか、その種類のスキル(ActiveSkillType)なら効く。
// (ダメージを与えない、その種類のスキル(呪いなど)もレベルが上がるので、スキルの種類でも見る)
function readLevelNeed(id) {
  const m = id.match(new RegExp('supported_' + T_ALT + '_skill_gem_level_\\+'));
  return m ? typesOfWord(m[1]) : null;
}
const SKILL_TYPE_OF = { physical: 'Physical', fire: 'Fire', cold: 'Cold', lightning: 'Lightning', chaos: 'Chaos' };
// 悪い効果(自分のスキルの値が下がる物)。敵の値が下がる物・自分が受ける物が減る物は、良い効果なので入れない。スキルジェムのレベルが下がる物も悪い効果
const isNegativeMod = (id, v) => typeof v === 'number' && v < 0 && ((/\+%(_final)?/.test(id) && !/(taken|on_self|on_you|enemies_affected|regeneration|cost|cooldown|reservation|delay)/.test(id)) || /skill_gem_level_\+$/.test(id));
// コストやクールダウンを足す行・ライフを捧げる行は、悪い効果
const COST_TEXT = /\bcosts? an additional\b|\[Sacrifice\]|\bhave a Cooldown of\b|\bCost as \[StatGain\|Extra\]|\bcost equal to your\b|\bExtra\]? \[Ward\|Runic Ward\] Cost\b/i;
// 内部の名前を言葉に分けた時に、つながりを見るのに使わない言葉
const STOP_TOKENS = new Set(('support supported skill skills base damage chance to of on for the a x ms duration radius effect magnitude maximum minimum max min per with by is in and or as at from when if vs ' +
  'enemy enemies hit hits active buff grant granted gain gained final % + +% use used number additional allowed display level gem attack attacks spell spells melee projectile projectiles ' +
  'physical fire cold lightning chaos elemental life mana cost costs triggered trigger triggers create created you your target targets nearby area all extra').split(' '));
// 言葉の形の違い(withered と wither など)は、語尾を外してそろえる
const stem = t => t.length > 5 ? t.replace(/(ing|ed|es|s)$/, '') : t;
const idTokens = ids => new Set(ids.flatMap(id => id.split(/_|\+|%/)).filter(t => t && !STOP_TOKENS.has(t) && !/^\d+$/.test(t)).map(stem).filter(t => !STOP_TOKENS.has(t)));

// 効果の文から、状態異常の条件を読む。結果は、全部が要る組の配列(それぞれの組は、どれか1つ)
// 状態異常の言葉の形: state = 状態(「Shocked」「Frozen」「Bleeding」「Burning」など)、gerund = このスキルが付与する動き(「Shocking」「Freezing」など)、
// base = 名詞か動詞(「Shock」「Shocks」など)、noun = まとまりの名前(「Ailments」など)
const AIL_STATE_WORD = /^(bleeding|burning|brittle)$/i;
const ailForm = w => { const s = String(w || '').trim(); return AIL_STATE_WORD.test(s) || /(ed|en)$/i.test(s) ? 'state' : /ing$/i.test(s) ? 'gerund' : 'base'; };
function ailmentGroups(text, strip) {
  let t = ' ' + String(text || '') + ' ';
  const toks = [], forms = [];
  const KW_GROUP = G.kwGroup;
  const push = (tok, form) => { toks.push(tok); forms.push(form); return ' @' + (toks.length - 1) + '@ '; };
  // 印: 状態異常の印は「@番号@」に置き換え、ほかの印は文字ごと外す。
  // 「non-[Ailments]」は状態異常でない物(継続ダメージなど)を指すので、条件にしない。
  // 主語のすぐ後ろの状態異常(「Supported Skills [Ignite] Enemies」など)は、付与する動き(条件ではない)
  let nonAil = false;
  t = t.replace(/\[([^\]|]+)(\|([^\]]+))?\]/g, (all, id, x, label, off, whole) => {
    const before = whole.slice(0, off);
    if ((KW_AIL[id] || KW_GROUP[id]) && /non-\s*$/i.test(before)) { nonAil = true; return ' ~ '; }
    if (KW_AIL[id] && /(^|[.!]\s)\s*Supported Skills\s*$/.test(before)) return push('VERB', 'verb');
    // 「〜から状態異常を取り除く」は、味方(自分のミニオンなど)への効果で、敵の条件ではない
    if ((KW_AIL[id] || KW_GROUP[id]) && /\bremov(e|es|ed|ing)\b[^.]*$/i.test(before)) return push('VERB', 'verb');
    if (KW_AIL[id]) return push(KW_AIL[id], ailForm(label || id));
    if (KW_GROUP[id]) return push(KW_GROUP[id], 'noun');
    if (UNEXAMINED_KW.has(id)) return push('UNEXAMINED', 'noun');
    // 「消費する」は、敵の状態の言葉の前で使う(下の FOE_CONSUME)ので、言葉を残す
    if (id === 'Consume') return ' consume ';
    return ' ~ ';
  });
  for (const s of strip || []) if (s) t = t.split(s).join(' ~ ');
  // 印の無い、付与する動きの言葉(POE1)
  if (G.verb) t = t.replace(G.verb, (all, pre) => pre + push('VERB', 'verb'));
  // 印の無い言葉
  for (const [re, list] of G.plainGroup) t = t.replace(new RegExp(re.source, 'gi'), (...a) => {
    const v = typeof list === 'function' ? list(a) : list;
    if (!v) return ' ~ ';
    return push(v, 'noun');
  });
  for (const [re, a] of G.plain) t = t.replace(new RegExp(re.source, 'gi'), w => push([a], ailForm(w)));
  const parts = t.split(/@(\d+)@/);
  // parts: 文字, 番号, 文字, 番号, ...。続けて並んだ印(「,」「and」「or」だけで区切った物)は、どれか1つの組にする
  const groups = []; let cur = null; let unexamined = false; let listed = false;
  let verb = false, foe = false, own = false;
  for (let i = 1; i < parts.length; i += 2) {
    const tok = toks[+parts[i]], form = forms[+parts[i]];
    if (tok === 'UNEXAMINED') { unexamined = true; cur = null; continue; }
    if (tok === 'VERB') { verb = true; cur = null; continue; }
    const between = parts[i - 1], after = parts[i + 1] || '';
    // 敵の状態: 「Shocked Enemies」(状態の形 + 敵)・「[Freeze] on Enemies」・「Enemies which are Chilled」・「Consume [Freeze]」。
    // 「non-Poisoned Enemies」は、その状態異常が付いていない敵(ほかのスキルの物は要らない)。
    // 「On Shocking an Enemy」「when Freezing targets」(〜させる時)・「also Shock Enemies」(〜させる)は、このスキルが付与する動き
    if (form === 'gerund') own = true;
    else if (!FOE_NOT_BEFORE.test(between) && ((FOE_AFTER_DIRECT.test(after) && form !== 'base') || FOE_AFTER_ON.test(after) || FOE_BEFORE.test(between) || FOE_CONSUME.test(between))) foe = true;
    if (cur && /^\s*(,|,?\s*and|,?\s*or|\/)\s*$/i.test(between)) { cur.push(...tok); listed = true; }
    else { cur = [...tok]; groups.push(cur); }
  }
  const dot = nonAil && /damage over time/i.test(String(text || ''));
  // このスキルが付与する事が条件の行(「〜させる時」がある行)は、ほかのスキルが付与した物では効かない
  return { groups: groups.map(g => [...new Set(g)]), unexamined, listed, verb, nonAil, dot, foe: foe && !own };
}
// 組の配列(全部が要る・組の中はどれか)を、「どれか1つの、全部」の形(DNF)にする
function toDnf(groups) {
  let alts = [[]];
  for (const g of groups) alts = alts.flatMap(a => g.map(x => [...a, x]));
  return dedupe(alts);
}
const dedupe = alts => { const seen = new Set(); const out = []; for (const a of alts) { const u = [...new Set(a)].sort(); const k = u.join('&'); if (!seen.has(k)) { seen.add(k); out.push(u); } } return out; };
const andDnf = (a, b) => dedupe(a.flatMap(x => b.map(y => [...x, ...y])));

// 1つの表示の行(stat_text の鍵)を読む
function classifyLine(ids, text, valueOf, strip) {
  const r = { kind: 'neutral', need: null, block: [], chance: [], via: [], give: [], add: [], stats: [], listed: false, foe: false };
  const known = { block: [], chance: [], via: [], give: [], add: [], typeNeed: [], level: [], negative: false };
  for (const id of ids) {
    const v = valueOf(id);
    let k = 'neutral';
    if (G.block[id]) { known.block.push(...G.block[id]); k = 'block'; }
    else if (G.give[id]) { const g = G.give[id]; if (g.chance) known.chance.push(g.chance); if (g.via) known.via.push(g.via); if (g.vias) known.via.push(...g.vias); if (g.give) known.give.push(g.give); k = 'give'; }
    else if (readAdd(id)) { known.add.push(readAdd(id)); k = 'add'; }
    else if (isNegativeMod(id, v)) { known.negative = true; k = 'drawback'; }
    else if (readLevelNeed(id)) { known.level.push(...readLevelNeed(id)); k = 'level'; }
    else if (readTypeNeed(id)) { known.typeNeed.push(readTypeNeed(id)); k = 'type'; }
    else if (/reflected_to_self/.test(id)) { known.negative = true; k = 'drawback'; }
    r.stats.push(id + '=' + v + ':' + k);
  }
  // 自分(使う人)に掛かる状態異常の行(例: 自分の発火の持続時間が短くなる)は、敵の条件ではない
  const self = ids.some(id => /(^|_)on_self(_|$)|_on_you(_|$)|(^|_)self_/.test(id));
  const ail = self ? { groups: [], unexamined: false, listed: false, verb: false, nonAil: false, dot: false, foe: false } : ailmentGroups(text, strip);
  r.listed = ail.listed; r.verb = ail.verb; r.nonAil = ail.nonAil; r.foe = ail.foe;
  r.block = known.block; r.chance = known.chance; r.via = known.via; r.give = known.give;
  // 「Supported [Attack|Attacks] cannot ...」のように、止める物が決まった種類のスキルだけの時は、その種類(ActiveSkillType の名前)を覚える
  if (known.block.length) {
    r.kind = 'block';
    const m = String(text || '').match(/^\s*Supported \[(Attack|Spell)\|[^\]]*\]/) || (G.plainBlockIf && String(text || '').match(/^\s*Supported (Attack|Spell)s\b/));
    if (m) r.blockIf = m[1];
    return r;
  }
  if (COST_TEXT.test(String(text || ''))) { r.kind = 'drawback'; return r; }
  if (known.chance.length || known.via.length || known.give.length) {
    if (known.give.length) { r.kind = 'neutral'; return r; }
    const alts = [];
    for (const a of known.chance) alts.push([a]);
    for (const [a, t] of known.via) alts.push([t === 'any' ? 'hit' : 'hit:' + t, 'can:' + a]);
    r.kind = 'need'; r.need = dedupe(alts); return r;
  }
  const ailDnf = ail.groups.length ? toDnf(ail.groups) : null;
  // ダメージの種類の条件(レベルを上げる効果は、その種類のスキル(st:)でもよい)
  const typeAltsOf = () => { const a = [...known.typeNeed.flat().map(t => ['type:' + t]), ...known.level.flatMap(t => [['type:' + t], ['st:' + SKILL_TYPE_OF[t]]])]; return a.length ? dedupe(a) : null; };
  if (known.add.length) {
    // 足す効果。状態異常の条件が付いた物(例: 発火した敵に)は、その条件が満たされた時だけ足す
    r.add = known.add.map(([from, to]) => [from, to, ailDnf]);
    const fromAlts = dedupe(known.add.flatMap(([from]) => from === 'all' ? [['dmg']] : typesOfWord(from).map(t => ['type:' + t])));
    r.kind = 'need'; r.need = ailDnf ? andDnf(fromAlts, ailDnf) : fromAlts; return r;
  }
  if (ail.unexamined) { r.kind = known.negative ? 'drawback' : 'neutral'; return r; }
  // 状態異常でない継続ダメージに効く行は、スキルが継続ダメージを持つ時だけ効く
  if (!ailDnf && ail.dot) { r.kind = known.negative ? 'drawback' : 'need'; if (r.kind === 'need') r.need = [['dot']]; return r; }
  if (ailDnf) {
    if (known.negative) { r.kind = 'drawback'; return r; }
    r.kind = 'need';
    const typeAlts = typeAltsOf();
    r.need = typeAlts ? andDnf(ailDnf, typeAlts) : ailDnf;
    return r;
  }
  if (known.negative) { r.kind = 'drawback'; return r; }
  if (known.typeNeed.length || known.level.length) { r.kind = 'need'; r.need = typeAltsOf(); return r; }
  return r;
}

// GrantedEffect の効果を、表示の行ごとに読む
function statSetsOf(v) {
  const out = [];
  for (const ss of (v && v.stat_sets) || []) {
    const st = ss.static || {};
    const lv = ss.per_level || {}; const keys = Object.keys(lv); const first = lv[keys[0]] || {};
    const valueOf = id => {
      const s = (st.stats || []).find(x => x.id === id);
      if (s && typeof s.value === 'number') return s.value;
      const p = (first.stats || []).find(x => x && x.id === id);
      return p ? p.value : (s ? s.value : undefined);
    };
    // id の無い値(POE2 1.0 の skills.json にある {"type":"float"} など)は入れない
    const ids = new Set((st.stats || []).filter(s => s && s.id).map(s => s.id));
    for (const s of first.stats || []) if (s && s.id) ids.add(s.id);
    out.push({ set: ss.id, ids: [...ids], valueOf, text: st.stat_text || {}, label: ss.label });
  }
  return out;
}

// POE1 のジェムの値(RePoE の gems.json)を、POE2 の値と同じ形(効果のまとまりが1つ)にする。
// 値と文は、全部のレベルで同じ物と、詳細に出すレベル(20。ジェムの最高レベルが低い物は、その最高レベル)以下で一番高いレベルの物
// (レベルごとの値は、全部のレベルで同じ値の並びと同じ順)。空の文(表示しない値)は入れない
function poe1Def(v, maxLv) {
  if (!v) return null;
  const st = v.static || {}, pl = v.per_level || {};
  const lvs = Object.keys(pl).map(Number).filter(n => !isNaN(n)).sort((a, b) => a - b);
  const low = lvs.filter(n => n <= Math.min(20, maxLv > 0 ? maxLv : 20));
  const lv = low.length ? low[low.length - 1] : lvs[0];
  const L = (lv !== undefined && pl[String(lv)]) || {};
  const stats = [];
  (st.stats || []).forEach((s, i) => {
    if (!s || !s.id) return;
    const p = (L.stats || [])[i];
    stats.push({ id: s.id, value: typeof s.value === 'number' ? s.value : (p && typeof p.value === 'number' ? p.value : s.value) });
  });
  const text = {};
  for (const src of [st.stat_text || {}, L.stat_text || {}]) for (const [k, t] of Object.entries(src)) if (String(Array.isArray(t) ? t.join('') : t).trim()) text[k] = t;
  return { active_skill: v.active_skill, stat_sets: [{ id: '', static: { stats, stat_text: text }, per_level: {} }] };
}

// サポートの事実。need が null の物は赤字にしない。need は「どれか1つの組が満たされれば効果がある」(組の中は全部)
// foe: 条件の行に、敵の状態としての状態異常がある(ほかのスキルが付与しても効く。理由の文に使う)
function supportFacts(v, moreGes, names) {
  // blockIf: 止める物のうち、決まった種類のスキルだけで止める物(止める物 → 種類)
  const f = { need: null, block: new Set(), blockIf: new Map(), chance: new Set(), via: [], give: new Set(), add: [], dot: new Set(), lines: [], foe: false };
  const strip = names || [];
  // サポートが自分で与える継続ダメージ(例: ディケイの混沌・極寒の絆の冷気)。ほかのサポートの判定に入れる(赤字が減る側)。ミニオンの物は入れない
  for (const set of statSetsOf(v)) for (const id of set.ids) {
    let m;
    if (/minion/.test(id)) continue;
    if ((m = id.match(new RegExp('(^|_)' + T_ALT + '_damage_to_deal_per_(minute|second)'))) || (m = id.match(new RegExp('(^|_)deal_' + T_ALT + '_damage_per_(minute|second)')))) typesOfWord(m[2]).forEach(t => f.dot.add(t));
  }
  let neutral = false; const needs = [];
  for (const set of statSetsOf(v)) {
    for (const [key, text] of Object.entries(set.text)) {
      const ids = key.split('\n');
      const tx = Array.isArray(text) ? text.join(' / ') : String(text);
      const r = classifyLine(ids, tx, set.valueOf, strip);
      r.block.forEach(x => { if (r.blockIf && !f.block.has(x)) f.blockIf.set(x, r.blockIf); else { f.block.add(x); f.blockIf.delete(x); } });
      r.chance.forEach(x => f.chance.add(x)); f.via.push(...r.via); r.give.forEach(x => f.give.add(x)); f.add.push(...r.add);
      f.lines.push({ key, ids, text: tx, kind: r.kind, need: r.need, stats: r.stats, listed: r.listed, verb: r.verb, nonAil: r.nonAil, foe: r.foe });
    }
  }
  // 条件の行と同じ仕組みの言葉(内部の名前)を持つ、赤字にしない行は、その条件の行の付け足し(例: 「血の結晶は 20 個まで」)として扱う。
  // ただし、サポート自身の名前の言葉(例: ルースレス)だけでつながる時は、条件の行が仕組みを起こす行(例: 「物理ダメージの 15% のアーマー破壊」)の時か、
  // 赤字にしない行が持続時間・数・範囲などの決まりの行の時だけ、付け足しにする。条件の行が、仕組みの効果の1つ(「N% 多い」などの値の行)の時は、
  // ほかの効果の行はそれだけで効果がある(例: 「ルースレスブローは近接ダメージが 98% 多い」は、状態異常のダメージの行と名前が同じでも、状態異常は要らない)
  const nameTok = new Set(strip.flatMap(n => String(n).toLowerCase().split(/[^a-z]+/)).filter(t => t && !STOP_TOKENS.has(t)).map(stem).filter(t => !STOP_TOKENS.has(t)));
  const PARAM = /(duration|_ms($|_)|count|radius|maximum|(^|_)max(_|$)|limit|threshold|stacks?($|_))/;
  const needLines = f.lines.filter(l => l.kind === 'need');
  for (const l of f.lines) {
    if (l.kind !== 'neutral' || !needLines.length) continue;
    const tk = idTokens(l.ids), param = l.ids.some(id => PARAM.test(id));
    const shared = n => { const effect = n.ids.some(id => /\+%/.test(id)); return [...idTokens(n.ids)].filter(t => tk.has(t) && (param || !effect || !nameTok.has(t))); };
    const by = needLines.filter(n => shared(n).length);
    if (by.length) { l.kind = 'qualifier'; l.need = dedupe(by.flatMap(n => n.need)); l.by = [...new Set(by.flatMap(shared))]; }
  }
  for (const l of f.lines) {
    if (l.kind === 'neutral') neutral = true;
    if (l.kind === 'need') { needs.push(...l.need); if (l.foe) f.foe = true; }
  }
  // サポートが一緒に与えるスキルが起こす物も、ほかのサポートの判定に入れる(赤字が減る側)
  for (const g of moreGes || []) {
    const pf = partFacts(g);
    pf.chance.forEach(x => f.chance.add(x)); pf.give.forEach(x => f.give.add(x)); f.via.push(...pf.via);
  }
  if (!neutral && needs.length) f.need = dedupe(needs);
  return f;
}
// サポートが足すスキルの種類(DB の added)から決まる、スキルが新しく与えるダメージと状態異常(赤字が減る側)。
// 継続ダメージの種類(DamageOverTime)は、種類の分からない継続ダメージ。燃焼(CausesBurning)は火の継続ダメージ。
// ダメージの種類(Damage。POE2 1.0 からは Hit)は、一緒に足す元素などの種類のヒット(無い時は、継続ダメージを足さない時だけ、種類の分からないダメージ)。
// 冷却する領域(NonHitChill・ChillingArea)は、冷却を付与する
function addedFacts(added) {
  const a = new Set(added || []), o = { hit: [], dot: [], dotUnknown: false, unknown: false, give: [] };
  const el = ['Physical', 'Fire', 'Cold', 'Lightning', 'Chaos'].filter(t => a.has(t)).map(t => t.toLowerCase());
  if (a.has('DamageOverTime')) o.dotUnknown = true;
  if (a.has('CausesBurning')) o.dot.push('fire');
  if (hasHitType(a) || a.has('Attack')) { if (el.length) o.hit.push(...el); else if (!a.has('DamageOverTime')) o.unknown = true; }
  if (a.has('NonHitChill') || a.has('ChillingArea')) o.give.push('chill');
  return o;
}
// サポートが足す継続ダメージ(DamageOverTime)の種類が、サポート自身の値か、サポートが与えるスキル(例: POE2 のコラプティングクライの
// Corrupted Cry は物理の継続ダメージ)の値で分かる時は、種類の分からない継続ダメージにせず、その種類にする
function addedFactsOf(added, f, moreDefs) {
  const af = addedFacts(added);
  if (af.dotUnknown) {
    const known = new Set([...af.dot, ...(f.dot || []), ...(moreDefs || []).flatMap(d => [...partFacts(d).dot])]);
    if (known.size) { af.dotUnknown = false; known.forEach(t => { if (!af.dot.includes(t)) af.dot.push(t); }); }
  }
  return af;
}

// スキルの効果の文の「敵を〜状態にする」(文の頭・「]」の後ろ・「but」の後ろの、3人称の動詞 + enemies/targets。
// 例:「[Poison|Poisons] enemies as though dealing [Chaos|Chaos] damage equal to …」「Does not [Hit], but [Chill|Chills] enemies as though …」)は、
// 付与する事実(値の名前が別の物を表す値を使うスキルがある。例: POE2 のデコンポーズの毒の雲は、死体爆発の混沌ダメージの値で毒を表す)
const SKILL_VERB = /(?:^|\n\s*|\]\s+|\bbut\s+)(?:\[[^\]|]*\|)?(poisons|ignites|shocks|chills|freezes|electrocutes|pins|bleeds|scorches|saps)\]?\s+(?:enem(?:y|ies)|targets?)\b/gi;
const VERB_AIL = { poisons: 'poison', ignites: 'ignite', shocks: 'shock', chills: 'chill', freezes: 'freeze', electrocutes: 'electrocute', pins: 'pin', bleeds: 'bleed', scorches: 'scorch', saps: 'sap' };
// 種類の言葉の無い継続ダメージの値(「…damage_per_minute」など)と、腐食の地面・雲を作る値(見た目・半径の値は除く)。
// 種類は、値の名前の種類の言葉。無い時は、スキルのダメージの種類の印(Fire など)。印も無い時は、種類の分からない継続ダメージ
const DOT_UNTYPED = /damage_per_(minute|second)|(^|_)caustic_(ground|cloud)|(creates|drop)_caustic/;
const DOT_UNTYPED_NOT = /as_though|art_variation|radius/;

// スキル(GrantedEffect 1つ)の事実: hit = ヒットのダメージの種類、dot = 継続ダメージの種類。
// unknown = ダメージを与えるのに種類が分からない(全部の種類として見る)、noDamage = ダメージを与えない
// 効果のまとまり(stat_set)ごとに見て、どれか1つでもダメージを与えれば、そのダメージの種類を持つ。
// ダメージを与えないのは、全部のまとまりに base_deal_no_damage がある物と、ダメージの種類(Damage・Attack)も値も無い物
function partFacts(v) {
  const f = { hit: new Set(), dot: new Set(), dotUnknown: false, block: new Set(), chance: new Set(), via: [], give: new Set(), unknown: false, noDamage: false };
  if (!v) { f.unknown = true; return f; }
  const types = new Set((v.active_skill && v.active_skill.types) || []);
  const skillTypes = ['Physical', 'Fire', 'Cold', 'Lightning', 'Chaos'].filter(t => types.has(t)).map(t => t.toLowerCase());
  let anyDamageSet = false, anySet = false;
  for (const set of statSetsOf(v)) {
    anySet = true;
    const s = { hit: new Set(), dot: new Set(), dotUnknown: false, conv: 0, hitStat: false, dotStat: false, noDamage: false };
    for (const id of set.ids) {
      const val = set.valueOf(id);
      if (id === 'base_deal_no_damage') { s.noDamage = true; continue; }
      // 「non_skill」の付いた変換・追加の値は、スキルの元のダメージではないダメージ(このスキルが強化するほかのスキルなど)に効く値で、
      // このスキルのダメージの種類を表さない(例: POE2 のアイスティップアローの、強化したアタックの変換)
      if (/non_skill/.test(id) && /convert|gain_as|_as_/.test(id)) continue;
      if (G.block[id]) G.block[id].forEach(x => f.block.add(x));
      if (G.give[id]) { const g = G.give[id]; if (g.chance) f.chance.add(g.chance); if (g.via) f.via.push(g.via); if (g.vias) f.via.push(...g.vias); if (g.give) f.give.add(g.give); }
      let m;
      if ((m = id.match(new RegExp('(^|_)' + T_ALT + '_damage_to_deal_per_(minute|second)')))) { typesOfWord(m[2]).forEach(t => s.dot.add(t)); s.dotStat = true; }
      else if (DOT_UNTYPED.test(id) && !DOT_UNTYPED_NOT.test(id)) {
        s.dotStat = true;
        const w = id.match(new RegExp('(^|_)' + T_ALT + '(_|$)'));
        if (w) typesOfWord(w[2]).forEach(t => s.dot.add(t));
        else if (skillTypes.length) skillTypes.forEach(t => s.dot.add(t));
        else s.dotUnknown = true;
      }
      else if ((m = id.match(new RegExp('(spell|secondary|attack|main_hand_weapon|off_hand_weapon|off_hand|global)_(minimum|maximum)_(base_|added_)?' + T_ALT + '_damage')))) { s.hit.add(m[4]); s.hitStat = true; }
      else if ((m = id.match(new RegExp('_(minimum|maximum)_(added_)?' + T_ALT + '_damage')))) { typesOfWord(m[3]).forEach(t => s.hit.add(t)); s.hitStat = true; }
      else if ((m = id.match(new RegExp('physical_damage_%_to_convert_to_' + T_ALT))) || (m = id.match(new RegExp('physical_to_' + T_ALT + '_convert')))) { typesOfWord(m[1]).forEach(t => s.hit.add(t)); if (typeof val === 'number') s.conv += val; }
      else if ((m = id.match(new RegExp('(gain_as|gained_as|as_extra|to_gain_as|_as)_' + T_ALT + '(_|$)')))) { typesOfWord(m[2]).forEach(t => s.hit.add(t)); }
      else if ((m = id.match(new RegExp('corpse_explosion_monster_life_permillage_' + T_ALT)))) { s.hit.add(m[1]); s.hitStat = true; }
      else if ((m = id.match(new RegExp('(^|_)' + T_ALT + '_damage_equal_to')))) { typesOfWord(m[2]).forEach(t => s.hit.add(t)); s.hitStat = true; }
      else if ((m = id.match(new RegExp('dealt_as_' + T_ALT + '_damage')))) { typesOfWord(m[1]).forEach(t => s.hit.add(t)); s.hitStat = true; }
      else if (id === 'element_to_gain_as' || /random_element/.test(id)) { ELEMENTAL_TYPES.forEach(t => s.hit.add(t)); }
    }
    // 効果の文の「敵を〜状態にする」
    for (const t of Object.values(set.text || {})) for (const mm of String(t).matchAll(SKILL_VERB)) { const a = VERB_AIL[mm[1].toLowerCase()]; if (G.rules.ailments.includes(a)) f.give.add(a); }
    if (s.noDamage && !s.hitStat && !s.dotStat) continue;   // このまとまりは、ダメージを与えない
    // アタックは、武器の物理ダメージ(このまとまりで 100% 変換する物は除く)。スキルの種類の印(Fire など)は、全部のまとまりに入れる
    if (types.has('Attack') && s.conv < 100) s.hit.add('physical');
    if (s.hit.size || s.hitStat || types.has('Attack') || hasHitType(types)) skillTypes.forEach(t => s.hit.add(t));
    if (!s.hit.size && !s.dot.size && !s.dotUnknown && !(hasHitType(types) || s.hitStat || s.dotStat)) continue;
    anyDamageSet = true;
    s.hit.forEach(t => f.hit.add(t)); s.dot.forEach(t => f.dot.add(t)); if (s.dotUnknown) f.dotUnknown = true;
  }
  if (!anySet) { skillTypes.forEach(t => f.hit.add(t)); if (types.has('Attack')) f.hit.add('physical'); anyDamageSet = f.hit.size > 0 || hasHitType(types); }
  // スキルの種類から決まる物(POE1)
  for (const [t, list] of Object.entries(G.typeGive)) if (types.has(t)) list.forEach(x => f.give.add(x));
  for (const [t, list] of Object.entries(G.typeDot)) if (types.has(t)) { list.forEach(x => f.dot.add(x)); anyDamageSet = true; }
  // 継続ダメージの種類の印(DamageOverTime)があるのに、継続ダメージの値が無い物は、スキルのダメージの種類の印の継続ダメージ
  // (印が無い時は、種類の分からない継続ダメージ)として見る
  if (types.has('DamageOverTime') && !f.dot.size && !f.dotUnknown) { if (skillTypes.length) skillTypes.forEach(t => f.dot.add(t)); else f.dotUnknown = true; anyDamageSet = true; }
  if (!anyDamageSet) { f.hit.clear(); f.dot.clear(); f.dotUnknown = false; f.noDamage = true; return f; }
  if (!f.hit.size && !f.dot.size && !f.dotUnknown) f.unknown = true;
  return f;
}

// ---- DB に入れる形 ----
// 同じ中身の [状態異常, 種類] を1つにする
const uniqPairs = list => { const seen = new Set(), out = []; for (const x of list) { const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); out.push(x); } } return out; };
// 足す効果の元の種類は、'all' か、種類の配列にする(元素は火・冷気・雷)
const addOut = list => uniqPairs(list.map(([from, to, cond]) => [from === 'all' ? 'all' : typesOfWord(from), to, cond || null]));
function supOut(f, af) {
  const o = {};
  if (f.need) o.need = f.need;
  if (f.need && f.foe) o.foe = 1;
  if (f.block.size) o.block = [...f.block];
  if (f.blockIf.size) o.blockIf = [...f.blockIf];
  if (f.chance.size) o.chance = [...f.chance];
  if (f.via.length) o.via = uniqPairs(f.via);
  const give = new Set([...f.give, ...((af && af.give) || [])]);
  if (give.size) o.give = [...give];
  if (f.add.length) o.add = addOut(f.add);
  // サポートが足すスキルの種類と、サポートが自分で与える継続ダメージから決まる、新しいダメージ
  if (af && af.hit.length) o.hit = [...new Set(af.hit)];
  const dot = new Set([...(f.dot || []), ...((af && af.dot) || [])]);
  if (dot.size) o.dot = [...dot];
  if (af && af.dotUnknown) o.dotUnknown = 1;
  if (af && af.unknown) o.unknown = 1;
  return o;
}
function geOut(f) {
  const o = {};
  if (f.hit.size) o.hit = [...f.hit];
  if (f.dot.size) o.dot = [...f.dot];
  if (f.dotUnknown) o.dotUnknown = 1;
  if (f.unknown) o.unknown = 1;
  if (f.noDamage) o.noDamage = 1;
  if (f.block.size) o.block = [...f.block];
  if (f.chance.size) o.chance = [...f.chance];
  if (f.via.length) o.via = uniqPairs(f.via);
  if (f.give.size) o.give = [...f.give];
  return o;
}
// 表(CSV)を「列の名前 → 値」の形で読む
function csvObjects(t) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const h = rows[0] || [];
  return rows.slice(1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
}
// 「[Fire|火]」のような書き方を「火」にする
const plain = s => String(s || '').replace(/\[([^\]|]*)\|([^\]]*)\]/g, '$2').replace(/\[([^\]]*)\]/g, '$1').trim();
const errText = e => (e && e.message) || String(e);
// red.warn の文(ページがフィルターの段の下の状態の欄に出す)。同じ種類(「: 」の前)の知らせが 4 つ以上ある時は、数と初めの 3 つにまとめる(欄が長くならないように)
function warnText(list) {
  const groups = new Map();
  for (const w of list) {
    const i = w.indexOf(': '), k = i < 0 ? w : w.slice(0, i), v = i < 0 ? '' : w.slice(i + 2);
    if (!groups.has(k)) groups.set(k, []);
    if (v) groups.get(k).push(v);
  }
  return [...groups].map(([k, vs]) => !vs.length ? k : vs.length > 3 ? k + ': ' + vs.length + ' 個(' + vs.slice(0, 3).join('、') + ' など)' : vs.map(v => k + ': ' + v).join(' / ')).join(' / ');
}

// DB の red を作る
async function build(game, db, getText) {
  if (!GAMES[game]) return null;
  const prev = G; G = GAMES[game];
  try { return game === 'poe1' ? await build1(db, getText) : await build2(db, getText); } finally { G = prev; }
}

// POE2
async function build2(db, getText) {
  const defs = (db.numbers && db.numbers.defs) || {};
  const red = { rules: G.rules, names: {}, sup: {}, ge: {}, partGe: {}, warn: '' };
  const warn = [];
  // 理由の文に使う名前(ゲームの言葉の表)
  try {
    const rows = csvObjects(await getText(DAT + 'poe2/heuristics/csv/KeywordPopups.csv'));
    const byId = new Map(rows.map(r => [r.Id, r]));
    for (const [k, id] of Object.entries(KW_NAME)) { const r = byId.get(id), t = r ? plain(r['Term (Japanese)']) : ''; if (t) red.names[k] = t; else warn.push('名前が無い: ' + id); }
  } catch (e) { warn.push('KeywordPopups を読めない: ' + errText(e)); }
  // サポート(一緒に与えるスキルの名前と、サポート自身の名前は、文から外して読む)
  const nameOfGe = g => (defs[g] && defs[g].active_skill && defs[g].active_skill.display_name) || '';
  for (const s of db.supports) {
    if (!defs[s.ge]) { warn.push('サポートの値が無い: ' + s.id); continue; }
    const f = supportFacts(defs[s.ge], (s.more || []).map(g => defs[g]).filter(Boolean), [...(s.more || []).map(nameOfGe), s.en].filter(Boolean));
    const o = supOut(f, addedFactsOf(s.added, f, (s.more || []).map(g => defs[g]).filter(Boolean)));
    if (Object.keys(o).length) red.sup[s.id] = o;
  }
  // メインスキルの部分(DB の parts と同じ並び)の GrantedEffect と、その事実。
  // 部分があるスキルは、[ge, 2つ目以降のスキル(サポートでない物)] から、サポートを付けられない物(noSupGe)を除いた並び。
  // 数か種類が DB の parts と合わない時は入れない(ページは、そのスキルを赤字にしない)
  const key = t => [...new Set(t || [])].sort().join(',');
  for (const m of db.skills) {
    if (m.cannotSupport) continue;
    let list = [m.ge];
    if (m.parts) {
      list = [m.ge, ...(m.more || []).filter(g => defs[g] && defs[g].active_skill)].filter(g => !(m.noSupGe || []).includes(g));
      const same = list.length === m.parts.length && m.parts.every((p, i) => defs[list[i]] && key([...(p.types || [])]) === key(defs[list[i]].active_skill.types));
      if (!same) { warn.push('部分を結び付けられない: ' + m.id); continue; }
      red.partGe[m.id] = list;
    }
    for (const g of list) if (g && defs[g] && !red.ge[g]) red.ge[g] = geOut(partFacts(defs[g]));
  }
  red.warn = warnText(warn);
  return red;
}

// POE1(ジェムの値と文は、RePoE の gems.json(英語)。DB の numbers.gems は日本語の文なので、文から条件を読めない)
async function build1(db, getText) {
  const N = db.numbers || {};
  const red = { rules: G.rules, names: {}, sup: {}, ge: {}, partGe: {}, warn: '' };
  const warn = [];
  // 理由の文に使う名前(POE1 のゲームの表)
  const tables = new Map();
  for (const [k, [table, id, col]] of Object.entries(NAME_SRC1)) {
    try {
      if (!tables.has(table)) tables.set(table, new Map(csvObjects(await getText(DAT + 'poe/heuristics/csv/' + table + '.csv')).map(r => [r.Id, r])));
      const r = tables.get(table).get(id), t = r ? plain(r[col + ' (Japanese)']) : '';
      if (t) red.names[k] = t; else warn.push('名前が無い: ' + table + ' ' + id);
    } catch (e) { warn.push(table + ' を読めない: ' + errText(e)); tables.set(table, new Map()); }
  }
  let gems = null;
  try { gems = JSON.parse(await getText(REPOE1 + 'gems.json')); } catch (e) { warn.push('gems.json を読めない: ' + errText(e)); }
  if (!gems) { red.warn = warnText(warn); return red; }
  const def = (k, lv) => poe1Def(gems[k], lv);
  // サポート(一緒に与えるスキルの名前と、サポート自身の名前は、文から外して読む)
  for (const s of db.supports) {
    const k = (N.gemKey || {})[s.id], v = k && gems[k];
    if (!v) { warn.push('サポートの値が無い: ' + s.id); continue; }
    const sec = v.secondary_granted_effect, more = sec && gems[sec] && gems[sec].active_skill ? [sec] : [];
    const f = supportFacts(def(k, s.max), more.map(g => def(g, s.max)), [...more.map(g => gems[g].active_skill.display_name), s.en].filter(Boolean));
    const o = supOut(f, addedFactsOf(s.added, f, more.map(g => def(g, s.max)).filter(Boolean)));
    if (Object.keys(o).length) red.sup[s.id] = o;
  }
  // メインスキルの部分(DB の parts と同じ並び)の GrantedEffect と、その事実(POE1 の DB の skills には ge が無いので、全部のスキルに partGe を入れる)。
  // 部分は、DB の numbers.units(サポートを付けられない物を除く)から、スキルの種類が同じ物を結び付ける(並びが DB の parts と違う物がある: ヴァールのスキル)。
  // 結び付けられない時は入れない(ページは、そのスキルを赤字にしない)
  const key = t => [...new Set(t || [])].sort().join(',');
  for (const m of db.skills) {
    if (m.cannotSupport || m.noSupport) continue;
    const units = ((N.units || {})[m.id] || []).filter(u => u.ok !== false && gems[u.ge] && gems[u.ge].active_skill);
    let list = null;
    if (m.parts) {
      const used = new Set();
      list = m.parts.map(p => { const u = units.find(x => !used.has(x) && key([...(p.types || [])]) === key(gems[x.ge].active_skill.types)); if (u) used.add(u); return u ? u.ge : null; });
      if (list.some(g => !g)) list = null;
    } else if (units.length === 1) list = [units[0].ge];
    if (!list) { warn.push('部分を結び付けられない: ' + m.id); continue; }
    red.partGe[m.id] = list;
    for (const g of list) if (!red.ge[g]) { const u = units.find(x => x.ge === g); red.ge[g] = geOut(partFacts(def(g, (u && u.lv) || m.max))); }
  }
  red.warn = warnText(warn);
  return red;
}

const api = { build, warnText, supportFacts, partFacts, classifyLine, ailmentGroups, statSetsOf, poe1Def, addedFacts, useGame, RULES, RULES1, AILMENTS, AIL1, DTYPES };
if (typeof module === 'object' && module && module.exports) module.exports = api; else root.SYNERGY_RED = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
