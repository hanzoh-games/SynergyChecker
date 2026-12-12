// Synergy Checker の DB を書き出す(build_db.js が、logic.js の後に読み込む)。中身の説明は DBの仕様.md。
__DB.done = (async () => {
  const { fs, path, OUT, readFiles, ROOT } = __DB;
  fs.mkdirSync(OUT, { recursive: true });
  // JSON にする時の形: Map → { __map: [[鍵, 値], …] }、Set → { __set: […] }、BigInt → { __big: "…" }。関数は入れない
  const replacer = (k, v) => v instanceof Map ? { __map: [...v.entries()] } : v instanceof Set ? { __set: [...v] }
    : typeof v === 'bigint' ? { __big: v.toString() } : typeof v === 'function' ? undefined : v;
  const pick = (o, keys) => { const r = {}; for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== '') r[k] = o[k]; return r; };
  const SKILL_KEYS = ['id', 'ids', 'en', 'ja', 'tags', 'color', 'asc', 'ascList', 'note', 'types', 'minionTypes', 'parts', 'cannotSupport', 'noSupport',
    'supOk', 'noSupGe', 'tier', 'minLv', 'expType', 'desc', 'level', 'dkey', 'max', 'ge', 'asid'];
  const SUP_KEYS = ['id', 'en', 'ja', 'tags', 'color', 'sup', 'desc', 'allowed', 'excluded', 'added', 'addedMinion', 'tier', 'minLv', 'lineage', 'badge',
    'fam', 'famNames', 'ge', 'dkey', 'max'];
  const sameKeys = (a, b) => a.length === b.length && a.every((k, i) => k === b[i]);
  // 効果の文を、値の id のまとまりごとに分ける(数値に入らない効果の文を、表示する時に id で選べるようにする)
  const lineGroups = call => {
    const groups = [];
    call(keys => { groups.push(keys.slice()); return false; });
    return groups.map(g => ({ ids: g, lines: call(keys => sameKeys(keys, g)) })).filter(x => x.lines.length);
  };
  const readText = p => { try { return fs.readFileSync(p, 'utf8').trim(); } catch (e) { return ''; } };

  // 2つのゲームの DB を全部作ってから、まとめて書き出す(途中で失敗した時に、片方だけ新しくならないため)
  const summary = [], outputs = [];
  for (const game of ['poe2', 'poe1']) {
    const before = new Set(readFiles.keys());
    state.game = game;
    await loadGame(game);
    const d = state.data, c = cache[game];
    const det = c.details = await (game === 'poe1' ? loadDetailsPoe1() : loadDetailsPoe2());
    if (det.badge) for (const s of d.supports) s.badge = det.badge(s) || '';
    c.calc = await loadCalc(SOURCES[game]);
    // POE1 のジェムでないアセンダンシーのスキルの効果は、後から読み込まれるので、読み終わるまで待つ
    for (let i = 0; i < 600; i++) {
      if (!d.skills.some(s => { const fx = det.effects(s); return fx && fx.loading; })) break;
      await new Promise(r => setTimeout(r, 100));
    }

    const db = { meta: {}, tags: {}, filters: d.filterDefs, skills: [], supports: [], fits: {}, details: {}, search: {},
      numbers: { ui: det.ui, calc: c.calc } };
    for (const t of new Set([...d.skills, ...d.supports].flatMap(x => x.tags || []).concat(['lineage']))) { const n = d.tagName(t); if (n) db.tags[t] = n; }
    for (const s of d.skills) db.skills.push(pick(s, SKILL_KEYS));
    for (const s of d.supports) db.supports.push(pick(s, SUP_KEYS));
    // 付けられるサポート(スキルごと。ゲームでサポートを付けられないスキルは空)
    for (const s of d.skills) db.fits[s.id] = d.supports.filter(x => canSupport(x, s)).map(x => x.id);
    // 詳細(説明の文・数値の欄・効果の文・装備条件)と、サポート内容の検索に使う文
    for (const x of [...d.skills, ...d.supports]) {
      const fx = det.effects(x);
      db.details[x.id] = { text: det.text(x) || '', fx: fx || null };
    }
    for (const s of d.supports) db.search[s.id] = supSearchText(s);

    if (game === 'poe2') {
      const dt = det.dt, defs = {}, levels = {}, labels = {}, supLines = {};
      const addDef = (ge, def) => { if (ge && def && !defs[ge]) defs[ge] = def; };
      for (const x of [...d.skills, ...d.supports]) {
        addDef(x.ge, x.def);
        for (const [ge, def] of x.more || []) addDef(ge, def);
        if (x.def) levels[x.id] = poe2Level(x, dt);
      }
      for (const [ge, def] of Object.entries(defs)) labels[ge] = { heading: def.active_skill ? poe2Heading(dt, def) : '', sets: (def.stat_sets || []).map(ss => setLabel(dt, ss.label)) };
      for (const s of d.supports) {
        if (!s.def) continue;
        const slv = levels[s.id].lv;
        supLines[s.id] = (s.def.stat_sets || []).map(ss => lineGroups(keep => poe2SetLines(dt, ss, slv, keep)));
      }
      for (const x of [...d.skills, ...d.supports]) { const r = db[x.def && x.def.support_gem ? 'supports' : 'skills'].find(y => y.id === x.id); if (r) r.more = (x.more || []).map(m => m[0]); }
      // ページの数値の計算(poe2Level・poe2Heading・setLabel)が使う値: 効果のまとまりの名前、スキルの日本語名、経験値の種類ごとの最高レベル
      const labelTexts = {}, skillNames = {}, maxLevels = {};
      for (const def of Object.values(defs)) {
        for (const ss of def.stat_sets || []) if (Array.isArray(ss.label) && ss.label[0] != null) labelTexts[ss.label[0]] = dt.tr ? dt.tr.label(ss.label) : (ss.label[1] || ss.label[0] || '');
        if (def.active_skill && dt.txt) { const n = dt.txt.name(def.active_skill.id); if (n) skillNames[def.active_skill.id] = n; }
      }
      for (const s of d.skills) if (s.expType != null && dt.req) maxLevels[s.expType] = dt.req.maxLevel(s.expType);
      Object.assign(db.numbers, { defs, levels, labels, supLines, labelTexts, skillNames, maxLevels });
    } else {
      const gems = {}, units = {}, supLines = {}, gemKey = {};
      const addGem = g => { if (g && g._ge && !gems[g._ge]) gems[g._ge] = g; };
      for (const x of [...d.skills, ...d.supports]) { const g = det.gemOf(x); if (g) { addGem(g); gemKey[x.id] = g._ge; } }
      for (const s of d.skills) {
        const us = det.calcUnits(s);
        if (us) { units[s.id] = us.map(u => ({ ge: u.g._ge, lv: u.lv, tag: u.tag, ok: u.ok })); us.forEach(u => addGem(u.g)); }
      }
      for (const s of d.supports) {
        const sg = det.gemOf(s);
        if (!sg) continue;
        const slv = poe1Level(sg, null, s.max);
        supLines[s.id] = lineGroups(keep => poe1Lines(sg, slv, keep));
      }
      Object.assign(db.numbers, { gems, gemKey, units, supLines });
    }
    // 赤字(付けても効果が無いサポート)の判定に使う事実(red_db.js)。上の DB の中身と、手元の公開データの表から作る。
    // 作れなかった時は入れない(ページは赤字を表示せず、状態の欄に知らせる)。一部の表を読めなかった時は red.warn(ページが状態の欄に出す)
    let redError = '';
    try { db.red = await SYNERGY_RED.build(game, db, getText); } catch (e) { redError = String(e && e.stack || e); }
    // 一部の表を読めなかった時の知らせ(今のページが詳細の下に出す文。2026-12-09 Synergy Checker のセッションの頼み)。
    // 数値の名前が見つからなかった物は、詳細と数値の値を作る間に集まるため、全部を作った後に読む。読めた時は空の文字
    const detailWarn = (det.warn && det.warn()) || '', fxError = det.fxError || '';

    // DB の情報: ゲームの Version・読んだファイル(データのフォルダからの相対の名前)。
    // 同じデータからは、毎回まったく同じ DB ができるように、作った日時と取得元のコミットは入れない
    // (GitHub の上で作り直す時に、DB の中身が変わった時だけ記録するため。2026-12-10 Synergy Checker のセッションの頼み)
    // 読んだファイルのうち、このゲームの物(と、両方のゲームで使う物)
    const gameOfFile = f => /\/current\/poe2\/|\/repoe-poe2\/|\/pob-data\/poe2\/|\/repoe-pob-data-pages\/poe2\/|\/pob-poe2-at\/|\/go-pob-data\/data\/[0-2]\./.test(f) ? 'poe2'
      : /\/current\/poe\/|\/repoe-poe1\/|\/pob-data\/poe1\/|\/repoe-pob-data-pages\/poe1\/|\/pob-poe1-at\/|\/ggg-skilltree-export\/|\/go-pob-data\/data\/([3-9]|\d\d)\./.test(f) ? 'poe1' : 'both';
    const files = [...readFiles.keys()].filter(f => gameOfFile(f) === game || gameOfFile(f) === 'both');
    const ver = game === 'poe2' ? readText(ROOT + '/repoe-poe2/version.txt') : readText(ROOT + '/repoe-poe1/version.txt');
    let pobVer = '';
    try { pobVer = await pobVersion(game); } catch (e) { pobVer = ''; }
    db.meta = { game, dbFormat: 1, gameVersion: ver, datVersion: readText(ROOT + '/repoe-dat-export/' + (game === 'poe2' ? 'version2.txt' : 'version.txt')),
      // builder: DB を作った道具。手元の場所(ユーザー名が入る)は入れない(DB は GitHub に置くと公開されるため。2026-12-09)
      goPobDataVersion: pobVer, builder: 'build_db.js',
      files: files.map(f => f.replace(ROOT + '/', '')).sort(), warn: d.ascWarn || '', detailWarn, fxError };
    // 知らせ(build_db.js が、終わりの番号を 3 にする)。ページが表示する知らせの元になる値を、全部見る:
    // 状態の欄(meta.warn・red.warn・赤字の事実が無い)、詳細の下(detailWarn・fxError・詳細ごとの fx.error)、数値の欄(numbers.calc の error・warn)
    const calc = db.numbers.calc || {};
    for (const [name, w] of [['warn', db.meta.warn], ['detailWarn', detailWarn], ['fxError', fxError], ['red.warn', db.red && db.red.warn],
      ['calc.error', calc.error], ['calc.warn', calc.warn]]) if (w) __DB.warnings.push(`${game} ${name}: ${w}`);
    if (!db.red) __DB.warnings.push(`${game}: 赤字の事実を作れませんでした(${redError.split('\n')[0]})`);
    const fxBad = Object.entries(db.details).filter(([, v]) => v && v.fx && v.fx.error);
    if (fxBad.length) __DB.warnings.push(`${game}: 効果の数値を読み込めなかった詳細が ${fxBad.length} 個あります(${fxBad.slice(0, 3).map(([id, v]) => id + ': ' + v.fx.error).join('、')})`);

    const fitPairs = Object.values(db.fits).reduce((a, l) => a + l.length, 0);
    outputs.push({ game, text: JSON.stringify(db, replacer),
      line: `${game}: スキル ${db.skills.length}・サポート ${db.supports.length}・付けられる組 ${fitPairs}・詳細 ${Object.keys(db.details).length}`,
      redLine: db.red ? `\n  赤字の事実: サポート ${Object.keys(db.red.sup).length}・スキル ${Object.keys(db.red.ge).length}・部分 ${Object.keys(db.red.partGe).length}・知らせ「${db.red.warn}」` : `\n  赤字の事実を作れませんでした: ${redError}`,
      warnLine: `・知らせ「${detailWarn}」「${fxError}」` });
  }
  // 通信の失敗で読めなかったデータがある時(--net)は、DB を書き出さない(一部が欠けた DB を公開しないため)
  const failed = __DB.fetchErrors();
  if (failed.length) throw new Error('データを読み込めなかったため、DB を書き出していません: ' + failed.join(' / '));
  const mb = f => (fs.statSync(f).size / 1048576).toFixed(1) + 'MB';
  for (const o of outputs) {
    const out = path.join(OUT, o.game + '.json');
    fs.writeFileSync(out, o.text);
    // ページが読む形(.js): script で読み込むと SYNERGY_DB_LOAD(ゲーム, DB の JSON の文字列) が呼ばれる。
    // ダブルクリックで開いたページ(file://)は、ブラウザの決まりで手元の .json を fetch で読めないため、この形にする。GitHub に置いた後も同じ形で読む。
    // 中身は .json と同じ文字列(大きいデータは、JS の物として書くより、文字列を JSON.parse する方が速いため。2026-12-09 Synergy Checker のセッションの頼み)
    const outJs = path.join(OUT, o.game + '.js');
    fs.writeFileSync(outJs, 'SYNERGY_DB_LOAD(' + JSON.stringify(o.game) + ',' + JSON.stringify(o.text) + ');\n');
    summary.push(`${o.line}・大きさ ${mb(out)}(ページが読む形 ${mb(outJs)})${o.warnLine} → ${out}${o.redLine}`);
  }
  console.log(summary.join('\n'));
})();
