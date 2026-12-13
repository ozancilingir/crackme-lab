#!/usr/bin/env node
/*
 * CrackMe Lab - Otomatik Build Script'i
 * Kullanım:  node build.mjs      (Windows'ta: build.cmd, Linux/macOS: ./build.sh)
 *
 * 1) solutions/src/level1..8.c dosyalarını derler  -> challenges/
 *    (Seviye 7 ve 8 -s ile strip edilir)
 * 2) Her binary'yi otomatik test eder (doğru / yanlış girdi, tuzak girdisi, patch simülasyonu)
 * 3) Flag'lerin binary ve web klasöründe düz metin olarak bulunmadığını kontrol eder
 * 4) Flag'lerin SHA-256 hash'lerini web/data/config.json dosyasına yazar
 * Hiçbir flag ekrana yazdırılmaz.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'solutions', 'src');
const OUT = path.join(ROOT, 'challenges');
const TMP = path.join(ROOT, '.build-tmp');
const WEB_DATA = path.join(ROOT, 'web', 'data');
const ROOT_DATA = path.join(ROOT, 'data');
const IS_WIN = process.platform === 'win32';
const EXT = IS_WIN ? '.exe' : '';

const renk = (k, s) => (process.stdout.isTTY ? `\x1b[${k}m${s}\x1b[0m` : s);
const ok = (s) => console.log(renk(32, '  [OK] ') + s);
const hata = (s) => console.log(renk(31, '  [HATA] ') + s);
const bilgi = (s) => console.log(renk(36, '==> ') + s);

function derleyiciBul() {
  for (const cc of [process.env.CC, 'gcc', 'clang', 'cc'].filter(Boolean)) {
    const r = spawnSync(cc, ['--version'], { encoding: 'utf8', shell: false });
    if (r.status === 0) return { cc, surum: r.stdout.split(/\r?\n/)[0] };
  }
  return null;
}

const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');

// --- Seviye tanımları (flag'ler solutions/flags.json'dan okunur) ---
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1).map((n) => ({
  n,
  strip: n >= 7,
  // Seviye 5 seri numarası, panel kullanıcı adı "ghidra" içindir
  stdinFor: (flag) => (n === 5 ? `ghidra\n${flag}\n` : `${flag}\n`),
  stdinWrong: () => (n === 5 ? `ghidra\n0000-0000\n` : `yanlis_sifre_123\n`),
  checkPlain: n >= 2, // seviye 1 bilerek düz metin içerir
}));

function main() {
  console.log(renk(35, '\n  CrackMe Lab Build  |  ' + os.type() + ' ' + os.arch() + '\n'));

  const derleyici = derleyiciBul();
  if (!derleyici) {
    hata('C derleyicisi bulunamadı!');
    console.log(IS_WIN
      ? '  Kurulum önerisi:  winget install -e --id BrechtSanders.WinLibs.POSIX.UCRT'
      : '  Kurulum önerisi:  sudo apt install -y build-essential   (veya: xcode-select --install)');
    process.exit(1);
  }
  bilgi(`Derleyici: ${derleyici.cc}  (${derleyici.surum})`);

  const flagsPath = path.join(ROOT, 'solutions', 'flags.json');
  const flags = JSON.parse(fs.readFileSync(flagsPath, 'utf8'));

  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(TMP, { recursive: true });
  fs.mkdirSync(WEB_DATA, { recursive: true });
  fs.mkdirSync(ROOT_DATA, { recursive: true });
  for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f), { force: true });

  let hataSayisi = 0;
  const config = {
    generatedAt: new Date().toISOString(),
    compiler: derleyici.surum,
    platform: `${process.platform}-${process.arch}`,
    hashAlgorithm: 'SHA-256',
    levels: [],
  };

  bilgi('Derleme');
  for (const L of LEVELS) {
    const src = path.join(SRC, `level${L.n}.c`);
    const exeName = `level${L.n}${EXT}`;
    const exe = path.join(OUT, exeName);
    const args = ['-O0', '-std=c99', '-Wall', '-Wextra', src, '-o', exe];
    if (L.strip) args.splice(2, 0, '-s');
    const r = spawnSync(derleyici.cc, args, { encoding: 'utf8' });
    if (r.status !== 0 || !fs.existsSync(exe)) {
      hata(`level${L.n}.c derlenemedi:\n${r.stderr}`);
      hataSayisi++;
      continue;
    }
    if (r.stderr && r.stderr.trim()) console.log(renk(33, `  [UYARI] level${L.n}: ${r.stderr.trim()}`));
    ok(`level${L.n}.c -> challenges/${exeName}${L.strip ? '  (stripped)' : ''}`);
    config.levels.push({ id: L.n, file: `challenges/${exeName}`, stripped: L.strip, sha256: sha256(flags[String(L.n)]) });
  }

  bilgi('Otomatik testler');
  const calistir = (exe, input) => spawnSync(exe, [], { input, encoding: 'utf8', timeout: 10000 });
  for (const L of LEVELS) {
    const exe = path.join(OUT, `level${L.n}${EXT}`);
    if (!fs.existsSync(exe)) continue;
    const flag = flags[String(L.n)];
    const testler = [];

    // Yanlış girdi reddedilmeli
    testler.push(['yanlış girdi reddediliyor', calistir(exe, L.stdinWrong()).status === 1]);

    if (L.n === 6) {
      // Normal binary doğru flag ile bile açılmamalı; patch simülasyonu flag'i üretmeli
      testler.push(['şifreyle açılmıyor (patch gerekli)', calistir(exe, `${flag}\n`).status === 1]);
      const simExe = path.join(TMP, `level6_selftest${EXT}`);
      const r = spawnSync(derleyici.cc, ['-O0', '-DLAB_SELFTEST', path.join(SRC, 'level6.c'), '-o', simExe], { encoding: 'utf8' });
      const out = r.status === 0 ? calistir(simExe, 'x\n') : { stdout: '' };
      testler.push(['patch simülasyonu doğru flag üretiyor', out.status === 0 && out.stdout.includes(flag)]);
    } else {
      testler.push(['doğru girdi kabul ediliyor', calistir(exe, L.stdinFor(flag)).status === 0]);
    }
    if (L.n === 5) {
      // keygen başka bir kullanıcı adıyla yanlış seri reddetmeli
      testler.push(['başka kullanıcıda aynı seri reddediliyor', calistir(exe, `analist\n${flag}\n`).status === 1]);
    }
    if (L.n === 7) {
      const bin = fs.readFileSync(exe, 'latin1');
      const tuzak = bin.match(/FLAG\{[a-z_]+\}/);
      testler.push(['bal küpü flag reddediliyor', !!tuzak && tuzak[0] !== flag && calistir(exe, `${tuzak[0]}\n`).status === 1]);
    }
    if (L.checkPlain) {
      const bin = fs.readFileSync(exe);
      testler.push(['flag binary içinde düz metin değil', !bin.includes(Buffer.from(flag, 'utf8'))]);
    }

    const basarisiz = testler.filter(([, s]) => !s);
    if (basarisiz.length) {
      hataSayisi += basarisiz.length;
      hata(`level${L.n}: ` + basarisiz.map(([a]) => a).join(', '));
    } else {
      ok(`level${L.n}: ${testler.length} test geçti`);
    }
  }

  bilgi('Web konfigürasyonu');
  const cfgPath = path.join(WEB_DATA, 'config.json');
  fs.writeFileSync(cfgPath, JSON.stringify(config, null, 2));
  fs.writeFileSync(path.join(ROOT_DATA, 'config.json'), JSON.stringify(config, null, 2));
  const packedSolutions = {};
  for (const L of LEVELS) {
    const b64 = (p) => fs.readFileSync(p).toString('base64');
    packedSolutions[L.n] = { guide: b64(path.join(ROOT, 'solutions', 'guides', `level${L.n}.md`)), source: b64(path.join(SRC, `level${L.n}.c`)) };
  }
  const staticData = { levels: JSON.parse(fs.readFileSync(path.join(WEB_DATA, 'levels.json'), 'utf8')).levels, config, solutions: packedSolutions };
  fs.writeFileSync(path.join(ROOT, 'data.js'), `window.LAB_DATA=${JSON.stringify(staticData)};\n`);
  const staticHtml = fs.readFileSync(path.join(ROOT, 'web', 'index.html'), 'utf8')
    .replace('<script src="./app.js"></script>', '<script src="./data.js"></script>\n  <script src="./app.js"></script>');
  fs.writeFileSync(path.join(ROOT, 'index.html'), staticHtml);
  fs.copyFileSync(path.join(ROOT, 'web', 'app.js'), path.join(ROOT, 'app.js'));
  fs.copyFileSync(path.join(ROOT, 'web', 'style.css'), path.join(ROOT, 'style.css'));
  fs.copyFileSync(path.join(WEB_DATA, 'levels.json'), path.join(ROOT_DATA, 'levels.json'));
  const zipFiles = LEVELS.map(L => path.join(OUT, `level${L.n}.exe`));
  const zipPath = path.join(OUT, 'crackme-lab-all-levels.zip');
  const zip = (files) => {
    const crcTable = Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
    const crc32 = b => {let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
    const locals=[], centrals=[]; let offset=0;
    for(const f of files){const name=Buffer.from(path.basename(f)), data=fs.readFileSync(f), crc=crc32(data);const lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50);lh.writeUInt16LE(20,4);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(data.length,18);lh.writeUInt32LE(data.length,22);lh.writeUInt16LE(name.length,26);locals.push(lh,name,data);const ch=Buffer.alloc(46);ch.writeUInt32LE(0x02014b50);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(data.length,20);ch.writeUInt32LE(data.length,24);ch.writeUInt16LE(name.length,28);ch.writeUInt32LE(offset,42);centrals.push(ch,name);offset+=lh.length+name.length+data.length;}
    const cd=Buffer.concat(centrals), end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);fs.writeFileSync(zipPath,Buffer.concat([...locals,cd,end]));
  };
  if (zipFiles.every(fs.existsSync)) zip(zipFiles);
  ok(`web/data/config.json yazıldı (${config.levels.length} seviye, yalnızca SHA-256 hash)`);

  // Web klasöründe düz metin flag olmadığını doğrula
  const sizinti = [];
  const tara = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) tara(p);
      else {
        const icerik = fs.readFileSync(p, 'utf8');
        for (const [k, f] of Object.entries(flags)) if (icerik.includes(f)) sizinti.push(`${path.relative(ROOT, p)} (seviye ${k})`);
      }
    }
  };
  tara(path.join(ROOT, 'web'));
  if (sizinti.length) { hataSayisi++; hata('Web klasöründe düz metin flag bulundu: ' + sizinti.join(', ')); }
  else ok('web/ klasöründe düz metin flag yok');

  fs.rmSync(TMP, { recursive: true, force: true });
  fs.copyFileSync(cfgPath, path.join(ROOT_DATA, 'config.json'));

  console.log('');
  if (hataSayisi) {
    hata(`Build ${hataSayisi} hata ile bitti.`);
    process.exit(1);
  }
  console.log(renk(32, `  Build başarılı: ${config.levels.length}/20 seviye hazır -> challenges/`));
  console.log('  Paneli başlatmak için:  node server.mjs   (veya start.cmd)\n');
}

main();
