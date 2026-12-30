// Synergy Checker の DB を作る道具(2026-12-09)。
// ゲームの公開データを読み、logic.js(ページのデータを作る部分を写した物)で、ページと同じ値を作って、ゲームごとに1つの DB のファイルに書き出す。
// データの読み方は2つ:
//   --root: 指定した手元のデータのフォルダにある、取得元の写しを読む。ネットにはつながない
//     (ページが読みに行くアドレスを、手元の同じファイルに読み替える)。
//   --net: 取得元(RePoE・PoB のデータなどの公開サイト)から直接読む。GitHub の上で DB を作り直す時に使う。
//     読んだファイルは、指定したフォルダに、手元のデータのフォルダと同じ並びで置く(後で --root を付けて確かめる時に、同じデータを読むため)。
//   PoB の Version(タグ)ごとのファイル(Global.lua)は、--net の時は取得して「pob-poe2-at\<タグ>\…」に置く。
//     手元のデータのフォルダには、この形では無いので、PoB の git の置き場所(pob-poe2・pob-poe1)から、そのタグの物を git で読む(2026-12-12)。
// 動かし方(Node 22 以上。この PC では、VS Code の Code.exe を、環境変数 ELECTRON_RUN_AS_NODE=1 を付けて Node として使う):
//   node build_db.js <出力のフォルダ> [verify] (--net <取得したデータを置くフォルダ> | --root <手元のデータのフォルダ>)
//   --net か --root のどちらかを、必ず付ける(verify の時も。どちらも無い時は、使い方を表示して止まる)
//   verify を付けると、書き出した DB だけから、元のデータと同じ物が作れるかを見比べる(違いがあれば失敗にする)
// 終わりの番号: 0 = 書き出した(知らせなし)・確かめで違いなし
//   1 = 失敗(--net で、通信の失敗で読めないデータがあった時は、DB を書き出さない)
//   3 = 書き出したが、一部のデータを読めなかった等の知らせがある(知らせの文は、最後に表示する。
//       そのうち、ページが表示する知らせ(状態の欄・詳細の下・数値の欄)は、DB の中にも入っている)
// --net の時、環境変数 GITHUB_TOKEN があれば、GitHub のファイルの置き場所(raw・media)を読む時に付ける(GitHub の読み込みの回数の上限を避けるため)
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

const HERE = __dirname;
const startedAt = Date.now();
// 命令の欄: 出力のフォルダ・verify と、--net か --root のフォルダ
const args = process.argv.slice(2), plainArgs = [];
let NET = false, rootArg = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--net' || args[i] === '--root') {
    if (rootArg !== null) { console.error('失敗: --net と --root は、どちらか1つだけを付けてください'); process.exit(1); }
    if (!args[i + 1]) { console.error('失敗: ' + args[i] + ' の後に、フォルダを書いてください'); process.exit(1); }
    NET = args[i] === '--net';
    rootArg = args[++i];
  } else plainArgs.push(args[i]);
}
const OUT = plainArgs[0] || path.join(HERE, 'out');
const VERIFY = plainArgs[1] === 'verify';
// データのフォルダは、--net か --root で必ず指定する(どちらも無い時は、使い方を表示して止まる。終わりの番号 1)
if (rootArg === null) {
  console.error('失敗: --net か --root で、データのフォルダを指定してください');
  console.error('使い方: node build_db.js <出力のフォルダ> [verify] (--net <取得したデータを置くフォルダ> | --root <手元のデータのフォルダ>)');
  process.exit(1);
}
// データのフォルダ(区切りは「/」にそろえる。DB の meta.files には、このフォルダからの相対の名前を入れる)
const ROOT = path.resolve(rootArg).replace(/\\/g, '/');
const TOKEN = process.env.GITHUB_TOKEN || '';
// ページが読むアドレス → データのフォルダの中の同じファイル(長い物から順に当てる)。
// 4つ目は、手元のデータに無い時に、そのタグの物を git で読む置き場所(PoB の Version ごとのファイルだけ)
const URL_MAP = [
  // ゲームの Version の記録(logic.js の pobVersion が、go-pob-data のゲームの Version のフォルダを使うかを決めるのに読む。2026-12-12)
  ['https://raw.githubusercontent.com/repoe-fork/repoe-fork.github.io/master/version.txt', ROOT + '/repoe-poe1/version.txt', 'repoe-poe1'],
  ['https://raw.githubusercontent.com/repoe-fork/poe2/master/version.txt', ROOT + '/repoe-poe2/version.txt', 'repoe-poe2'],
  // PoB のデータの公開ページの一覧のページ(タイトルに、書き出した PoB の Version がある)。git の置き場所には入っていないので、
  // 取得の道具(update_poedata.sh)が別のフォルダに置く(2026-12-12)
  ['https://repoe-fork.github.io/pob-data/poe1/index.html', ROOT + '/repoe-pob-data-pages/poe1/index.html', 'repoe-pob-data-pages'],
  ['https://repoe-fork.github.io/pob-data/poe2/index.html', ROOT + '/repoe-pob-data-pages/poe2/index.html', 'repoe-pob-data-pages'],
  ['https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/', ROOT + '/pob-poe2-at/', 'pob-poe2', 'pob-poe2'],
  ['https://raw.githubusercontent.com/PathOfBuildingCommunity/PathOfBuilding/', ROOT + '/pob-poe1-at/', 'pob-poe1', 'pob-poe1'],
  ['https://repoe-fork.github.io/pob-data/', ROOT + '/repoe-pob-data/pob-data/', 'repoe-pob-data'],
  ['https://repoe-fork.github.io/poe2/', ROOT + '/repoe-poe2/data/', 'repoe-poe2'],
  ['https://repoe-fork.github.io/', ROOT + '/repoe-poe1/data/', 'repoe-poe1'],
  ['https://raw.githubusercontent.com/repoe-fork/dat-export/develop/current/', ROOT + '/repoe-dat-export/current/', 'repoe-dat-export'],
  ['https://raw.githubusercontent.com/grindinggear/skilltree-export/master/', ROOT + '/ggg-skilltree-export/', 'ggg-skilltree-export'],
  ['https://data.pob.gg/data/', ROOT + '/go-pob-data/data/', 'go-pob-data'],
  ['https://raw.githubusercontent.com/Vilsol/go-pob-data/main/data/', ROOT + '/go-pob-data/data/', 'go-pob-data'],
  ['https://media.githubusercontent.com/media/Vilsol/go-pob-data/main/data/', ROOT + '/go-pob-data/data/', 'go-pob-data'],
];
// --net の時に、先に読む Version の記録(export.js が DB の meta に入れる。ページが読むアドレスには無いため、取得元の置き場所から読む)
const VERSION_FILES = [
  ['https://raw.githubusercontent.com/repoe-fork/repoe-fork.github.io/master/version.txt', 'repoe-poe1/version.txt'],
  ['https://raw.githubusercontent.com/repoe-fork/poe2/master/version.txt', 'repoe-poe2/version.txt'],
  ['https://raw.githubusercontent.com/repoe-fork/dat-export/develop/version.txt', 'repoe-dat-export/version.txt'],
  ['https://raw.githubusercontent.com/repoe-fork/dat-export/develop/version2.txt', 'repoe-dat-export/version2.txt'],
];
const readFiles = new Map();   // 読んだファイル → 取得元のフォルダ名
const missing = new Set();     // 読めなかったアドレス(別のアドレスで読めた物も入る)
// 取得元に無かったファイル(404 など。最後まで別のアドレスでも読めなかった物は、知らせにする。
// ページの作りは、一部の表が無くても知らせを出さずに進む所があるため)と、読み替えの表に無いアドレス(読まない)
const notFound = new Set(), unknownUrls = new Set();
const netErrors = new Map();   // --net で、通信の失敗で読めなかったファイル → アドレスと理由(別のアドレスで読めたら消す)
const netDone = new Set();     // --net で、この回に取得し終えたファイル(同じファイルは1回だけ取得する)
const netTries = new Map();    // アドレス → 取得の結果(同じアドレスを同時に読む時は、1回の取得を分け合う)
let netBytes = 0, netCount = 0;
const realFetch = globalThis.fetch;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function localOf(url) {
  for (const [p, dir, repo, gitDir] of URL_MAP) if (url.startsWith(p)) {
    const rest = decodeURIComponent(url.slice(p.length).split('?')[0]);
    return { file: dir + rest, repo, git: gitDir ? { dir: ROOT + '/' + gitDir, rest } : null };
  }
  return null;
}
// 手元のデータに無い PoB の Version ごとのファイルを、PoB の git の置き場所から、そのタグの物で読む(「v0.25.0/src/Data/Global.lua」の形)。
// 読めない時(タグやファイルが無い・git の置き場所が無い)は null
function gitShow(g) {
  const i = g.rest.indexOf('/'), ref = g.rest.slice(0, i), file = g.rest.slice(i + 1);
  if (i < 0 || !/^v\d+(?:\.\d+)+$/.test(ref) || !/^[\w.\/-]+$/.test(file) || file.split('/').includes('..') || !fs.existsSync(g.dir + '/.git')) return null;
  try {
    return execFileSync('git', ['-C', g.dir, 'show', ref + ':' + file], { maxBuffer: 256 * 1048576, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e) { return null; }
}
// 取得元から1つのファイルを取得して、データのフォルダに置く。通信の失敗・混雑(5xx・429 など)は、間を空けて5回まで試す。
// 無い(404・410)時は、試し直さない(ページと同じく、次のアドレスを読みに行くことがあるため)
async function download(url, file) {
  const host = new URL(url).hostname;
  const headers = {};
  if (TOKEN && (host === 'raw.githubusercontent.com' || host === 'media.githubusercontent.com')) headers.Authorization = 'token ' + TOKEN;
  let reason = '';
  for (let i = 0; i < 5; i++) {
    if (i) await sleep(3000 * 2 ** (i - 1));
    try {
      const r = await realFetch(url, { headers, signal: AbortSignal.timeout(300000) });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, buf);
        netDone.add(file);
        netBytes += buf.length; netCount++;
        return { ok: true, status: 200 };
      }
      if (r.status === 404 || r.status === 410) { if (!netDone.has(file)) fs.rmSync(file, { force: true }); return { ok: false, status: r.status }; }
      reason = 'HTTP ' + r.status;
    } catch (e) {
      reason = e && e.name === 'TimeoutError' ? '時間切れ' : String((e && e.cause && (e.cause.code || e.cause.message)) || (e && e.message) || e);
    }
  }
  // 前の回に置いたファイルが残っていても、使わない(後の確かめで、古いデータを読まないため)
  if (!netDone.has(file)) fs.rmSync(file, { force: true });
  return { ok: false, status: 503, error: reason };
}
globalThis.fetch = async (input) => {
  const url = String(input && input.url || input);
  const loc = localOf(url);
  if (!loc) { missing.add(url); unknownUrls.add(url); return new Response('', { status: 404 }); }
  if (NET && !netDone.has(loc.file)) {
    if (!netTries.has(url)) netTries.set(url, download(url, loc.file));
    const r = await netTries.get(url);
    if (!r.ok && !netDone.has(loc.file)) {
      if (r.error) netErrors.set(loc.file, url + '(' + r.error + ')'); else notFound.add(loc.file);
      missing.add(url);
      return new Response('', { status: r.status });
    }
    netErrors.delete(loc.file);
  }
  if (!fs.existsSync(loc.file)) {
    const buf = !NET && loc.git ? gitShow(loc.git) : null;
    if (!buf) { missing.add(url); notFound.add(loc.file); return new Response('', { status: 404 }); }
    readFiles.set(loc.file, loc.repo);
    return new Response(buf, { status: 200 });
  }
  readFiles.set(loc.file, loc.repo);
  return new Response(fs.readFileSync(loc.file), { status: 200 });
};
// brotli の部品(ページはネットから読む)の代わりに、Node の zlib を使う
globalThis.__importBrotli = async () => ({
  BrotliDecode: (i8) => { const b = zlib.brotliDecompressSync(Buffer.from(i8.buffer, i8.byteOffset, i8.length)); return new Int8Array(b.buffer, b.byteOffset, b.length); },
});

// 画面の部品の代わり(どの呼び出しにも、何もしない物を返す)。DB を作るのに画面は使わない
function makeStub() {
  const p = new Proxy(function () {}, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => '';
      if (k === Symbol.iterator) return function* () {};
      if (k === 'then') return undefined;
      if (k === 'length') return 0;
      if (['value', 'textContent', 'innerHTML', 'className', 'id', 'innerText'].includes(k)) return '';
      if (k === 'hidden') return true;
      if (k === 'checked') return false;
      if (typeof k === 'string' && /^(offset|client|scroll|inner|outer)(Width|Height|Top|Left)$/.test(k)) return 0;
      if (k === 'toString' || k === 'valueOf') return () => '';
      return p;
    },
    set() { return true; },
    apply() { return p; },
    construct() { return p; },
    has() { return true; },
  });
  return p;
}
const STUB = makeStub();
globalThis.window = globalThis;
globalThis.document = STUB;
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.innerWidth = 1280; globalThis.innerHeight = 800;
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);
globalThis.getComputedStyle = () => STUB;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

const logic = fs.readFileSync(path.join(HERE, 'logic.js'), 'utf8');
// verify を付けると、書き出した DB の確かめ(verify.js)を行う
const exporter = fs.readFileSync(path.join(HERE, VERIFY ? 'verify.js' : 'export.js'), 'utf8');
// 赤字(付けても効果が無いサポート)の判定に使う事実を作る部品(Synergy Checker のセッションが作った物)。SYNERGY_RED が使えるようになる
const red = fs.readFileSync(path.join(HERE, 'red_db.js'), 'utf8');
// warnings: export.js が入れる知らせ(終わりの番号を 3 にする)。fetchErrors: --net で、通信の失敗で読めなかったデータ(export.js は、あれば DB を書き出さない)
globalThis.__DB = { OUT, readFiles, missing, ROOT, fs, path, done: null, warnings: [], fetchErrors: () => [...netErrors.values()] };

// かかった時間・使ったメモリの最大・取得した量と、読めなかったアドレスを表示する
function finish() {
  const sec = Math.round((Date.now() - startedAt) / 1000), mem = Math.round(process.resourceUsage().maxRSS / 1024);
  console.log(`かかった時間 ${sec} 秒・使ったメモリの最大 ${mem}MB` + (NET ? `・取得したファイル ${netCount} 個(${(netBytes / 1048576).toFixed(1)}MB)` : ''));
  if (missing.size) console.log(`読めなかったアドレス ${missing.size} 件(別のアドレスで読めた物も入る): ` + [...missing].slice(0, 5).join(' / '));
}
(async () => {
  if (NET) {
    for (const [url, rel] of VERSION_FILES) {
      const file = ROOT + '/' + rel, r = await download(url, file);
      if (r.error) netErrors.set(file, url + '(' + r.error + ')'); else if (!r.ok) notFound.add(file);
    }
  }
  (0, eval)(logic + '\n;\n' + red + '\n;\n' + exporter);
  await globalThis.__DB.done;
})().then(
  () => {
    finish();
    const w = globalThis.__DB.warnings;
    // go-pob-data の Version のファイルの一覧(manifest.json)が無いのは、知らせにしない。logic.js の pobVersion が先に試す、
    // ゲームの Version のフォルダは、go-pob-data がまだ作っていない時がある(その時は、一覧の Version を使う。2026-12-12)。
    // 一覧の Version の物が無い時は、効果の文の型を読めないので、別の知らせ(detailWarn・fxError)になる。
    // RePoE の POE2 の日本語の skills.json(効果の文の日本語)が無いのも、知らせにしない。取得元に無い時期があった(2026-05-30 から 12-22 まで)。
    // 無い時は、logic.js が今までどおり英語の文で補う(2026-12-22)
    const gone = [...notFound].filter(f => !readFiles.has(f)).map(f => f.replace(ROOT + '/', ''))
      .filter(f => !/^go-pob-data\/data\/[^/]+\/manifest\.json$/.test(f) && f !== 'repoe-poe2/data/Japanese/skills.json').sort();
    if (gone.length) w.push('取得元に無かったファイル ' + gone.length + ' 個: ' + gone.join('、'));
    if (unknownUrls.size) w.push('読み替えの表に無いため、読まなかったアドレス ' + unknownUrls.size + ' 個: ' + [...unknownUrls].join('、'));
    if (w.length) { console.log('知らせがあります(DB は書き出しました):\n  ' + w.join('\n  ')); process.exit(3); }
    console.log('終わり'); process.exit(0);
  },
  (e) => { finish(); console.error('失敗: ' + (e && e.stack || e)); process.exit(1); });
