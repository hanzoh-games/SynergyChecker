// DB の確かめ(build_db.js と同じ準備で、logic.js の後に読み込む)。
// 1. DB のファイルを読み直し、DB だけから、ページと同じ物(一覧・付けられるサポート・詳細・数値の変化)が作れるかを、
//    元のデータから作った物と全部見比べる。
// 2. 数値の変化は、サポートを付けない時・1つ付けた全部の組・いくつか付けた組で見比べる。
// 動かし方: node build_db.js <DB のフォルダ> verify [--root <データのフォルダ>](違いがあると失敗にして、終わりの番号を 1 にする)
__DB.done = (async () => {
  const { fs, path, OUT } = __DB;
  const reviver = (k, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? ('__map' in v ? new Map(v.__map) : '__set' in v ? new Set(v.__set) : '__big' in v ? BigInt(v.__big) : v) : v;
  const report = [];
  let totalDiff = 0;
  for (const game of ['poe2', 'poe1']) {
    // 元のデータから作った物(ページと同じ)
    state.game = game;
    await loadGame(game);
    const d = state.data, c = cache[game];
    const det = c.details = await (game === 'poe1' ? loadDetailsPoe1() : loadDetailsPoe2());
    if (det.badge) for (const s of d.supports) s.badge = det.badge(s) || '';
    c.calc = await loadCalc(SOURCES[game]);
    for (let i = 0; i < 600; i++) { if (!d.skills.some(s => { const fx = det.effects(s); return fx && fx.loading; })) break; await new Promise(r => setTimeout(r, 100)); }

    // DB から作り直した物
    const jsonText = fs.readFileSync(path.join(OUT, game + '.json'), 'utf8');
    const db = JSON.parse(jsonText, reviver);
    const N = db.numbers, ui = N.ui, calc = N.calc;
    const toPart = p => ({ types: new Set(p.types || []), minionTypes: new Set(p.minionTypes || []) });
    const skills = db.skills.map(r => {
      const x = { ...r, types: new Set(r.types || []), minionTypes: new Set(r.minionTypes || []) };
      if (r.parts) x.parts = r.parts.map(toPart);
      if (game === 'poe2') { x.def = N.defs[r.ge]; x.more = (r.more || []).map(ge => [ge, N.defs[ge]]); }
      return x;
    });
    const supports = db.supports.map(r => {
      const x = { ...r, allowed: r.allowed || [], excluded: r.excluded || [], added: r.added || [], addedMinion: r.addedMinion || [] };
      if (game === 'poe2') { x.def = N.defs[r.ge]; x.more = (r.more || []).map(ge => [ge, N.defs[ge]]); }
      return x;
    });
    const supById = new Map(supports.map(s => [s.id, s]));
    const linesOf = (id, ids) => {
      const g = N.supLines[id] || [];
      const sets = game === 'poe2' ? g : [g];
      return sets.flatMap(list => list.filter(x => x.ids.some(k => ids.has(k))).flatMap(x => x.lines));
    };
    // DB だけで数値を出す(ページの関数をそのまま使い、元のデータでしか作れない所(効果の文・名前・レベル)を DB の値にする)
    let dbNumbers;
    if (game === 'poe2') {
      const dtDB = { ui, tr: { label: l => Array.isArray(l) ? (N.labelTexts[l[0]] || l[1] || l[0] || '') : '' },
        txt: { name: id => N.skillNames[id] || '' }, req: { maxLevel: t => N.maxLevels[t] || 0 } };
      dbNumbers = (m, sups) => {
        if (!m.def || !ui) return null;   // ページの poe2Numbers と同じ(数値の名前の表を読めなかった時は、数値を出さない)
        const ready = !!sups.length && !!calc && !calc.error, info = ready ? rowInfo(ui, calc) : null;
        const items = ready ? sups.map(s => { const it = poe2SupportItem(s, calc, dtDB); if (it) it.lines = ids => linesOf(s.id, ids); return it; }).filter(Boolean) : null;
        return unitsResult(poe2Units(m, dtDB).map(u => poe2Unit(u, ui, dtDB, sups, items, calc, info)), items);
      };
    } else {
      const dDB = {
        ui,
        effects: m => (db.details[m.id] || {}).fx || null,
        calcUnits: m => N.units[m.id] ? N.units[m.id].map(u => ({ g: N.gems[u.ge], lv: u.lv, tag: u.tag, ok: u.ok })) : null,
        gemOf: s => N.gems[N.gemKey[s.id]] || null,
      };
      dbNumbers = (m, sups) => {
        if (!ui) return null;   // ページの poe1Numbers と同じ(数値の名前の表を読めなかった時は、数値を出さない)
        const units = dDB.calcUnits(m);
        if (!units) return poe1Numbers(m, sups, calc, dDB);
        const ready = !!sups.length && !!calc && !calc.error, info = ready ? rowInfo(ui, calc) : null;
        const items = ready ? sups.map(s => { const it = poe1SupportItem(s, calc, dDB); if (it) it.lines = ids => linesOf(s.id, ids); return it; }).filter(Boolean) : null;
        return unitsResult(units.map(u => poe1Unit(u, ui, sups, items, calc, info)), items);
      };
    }
    const norm = r => JSON.stringify(r ? { rows: r.rows, ast: r.ast ? [...r.ast.entries()].map(([s, l]) => [s.id, l]) : null } : null);
    const live = (m, sups) => det.numbers(m, sups, c.calc);
    const liveSkill = new Map(d.skills.map(s => [s.id, s])), liveSup = new Map(d.supports.map(s => [s.id, s]));

    let diff = 0, n = 0;
    const bad = [];
    const check = (label, a, b) => { n++; if (a !== b) { diff++; if (bad.length < 5) bad.push(label); } };
    // 一覧・付けられるサポート・詳細
    check('スキルの数', String(d.skills.length), String(skills.length));
    check('サポートの数', String(d.supports.length), String(supports.length));
    for (const s of d.skills) check('付けられるサポート ' + s.id, JSON.stringify(d.supports.filter(x => canSupport(x, s)).map(x => x.id)),
      JSON.stringify(supports.filter(x => canSupport(x, skills.find(y => y.id === s.id))).map(x => x.id)));
    for (const x of [...d.skills, ...d.supports]) check('詳細 ' + x.id, JSON.stringify({ text: det.text(x) || '', fx: det.effects(x) || null }), JSON.stringify(db.details[x.id]));
    const detailChecks = n;
    // 数値の変化
    let pairs = 0, multi = 0;
    for (const m of skills) {
      const lm = liveSkill.get(m.id);
      check('数値(サポートなし) ' + m.id, norm(live(lm, [])), norm(dbNumbers(m, [])));
      if (m.noSupport || m.cannotSupport) continue;
      const fit = (db.fits[m.id] || []).map(id => supById.get(id));
      for (const s of fit) { pairs++; check('数値 ' + m.id + ' + ' + s.id, norm(live(lm, [liveSup.get(s.id)])), norm(dbNumbers(m, [s]))); }
      // いくつか付けた組: 付けられるサポートを前から順に、一緒に付けられる物だけを 5 個まで足していく
      const chosen = [];
      for (const s of fit) {
        if (chosen.length >= 5) break;
        const next = [...chosen, s];
        if (!allFit(m, next)) continue;
        chosen.push(s);
        if (chosen.length >= 2) { multi++; check('数値 ' + m.id + ' + ' + chosen.map(x => x.id).join(','), norm(live(lm, chosen.map(x => liveSup.get(x.id)))), norm(dbNumbers(m, chosen))); }
      }
    }
    const numberChecks = n - detailChecks;
    // 一部の表を読めなかった時の知らせ: 元のデータで、全部の詳細と数値を作った後に出る文と同じか
    check('知らせ detailWarn', (det.warn && det.warn()) || '', db.meta.detailWarn);
    check('知らせ fxError', det.fxError || '', db.meta.fxError);
    // ページが読む形(.js): 読み込んだ時に渡るゲームの名前と文字列が、.json の中身と同じか
    let got = null;
    new Function('SYNERGY_DB_LOAD', fs.readFileSync(path.join(OUT, game + '.js'), 'utf8'))((g, x) => { got = { g, x }; });
    check('ページが読む形 ' + game + '.js', 'true', String(!!got && got.g === game && got.x === jsonText));
    totalDiff += diff;
    report.push(`${game}: 見比べた数 ${n}(一覧・付けられるサポート・詳細 ${detailChecks}、数値 ${numberChecks}: サポートなし ${skills.length}・1個の組 ${pairs}・2〜5個の組 ${multi}、`
      + `知らせとページが読む形 ${n - detailChecks - numberChecks})、違い ${diff}` + `\n  知らせ: 「${db.meta.detailWarn}」「${db.meta.fxError}」` + (bad.length ? '\n  違いの例: ' + bad.join(' / ') : ''));
  }
  console.log(report.join('\n'));
  if (totalDiff) throw new Error('DB と元のデータの間に、違いが ' + totalDiff + ' 件あります(上の「違いの例」)');
})();
