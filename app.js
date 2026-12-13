/* CrackMe Lab - Web Paneli (bağımlılıksız, çevrimdışı) */
(() => {
  'use strict';

  const STORE_KEY = 'crackmeLab.v1';
  const LANG_KEY = 'crackmeLab.language';
  let lang = localStorage.getItem(LANG_KEY) || 'en';
  const trText = { title:'Kapıdaki Not',puzzle:'Yapboz',shift:'Kayık Harfler',ink:'Görünmez Mürekkep',keygen:'Mini Keygen',vault:'Kırılmaz Kasa',honeypot:'Bal Küpü',eye:'Gözetleyen Göz', easy:'Çok Kolay',medium:'Orta',hard:'Zor',expert:'Uzman' };
  const levelEnglish = [
    ['The Note on the Door','Very Easy','An intern left the login password directly inside the program. Do you think it disappears when the program is compiled?','Find the password accepted by the program. It is also the flag.',['Compiled programs usually keep constant strings intact.','Run `strings challenges\\level1.exe` and look for lines beginning with FLAG.','Open main in Ghidra: the second argument passed to strcmp is what you need.']],
    ['The Puzzle','Easy','The developer learned their lesson: the password is not stored as one piece. The fragments are joined while the program runs.','Join the fragments in the correct order to find the password (flag).',['strings will show short, meaningless fragments; their order matters.','Find the function in main that fills the buffer passed to strcmp, then inspect it.','Read the strcat calls from top to bottom. Convert the final single-character assignments from hex to ASCII (Ghidra: right-click → Convert → Char).']],
    ['Shifting Letters','Easy','This time the password is hidden: its letters seem to have shifted. The program shifts your input the same way before comparing it.','Find the shift amount, reverse the transformation, and recover the flag.',['The strings output contains text resembling the flag format with unusual letters. Compare its first four letters with FLAG.','The input transformation uses % 26 (0x1a) and the constants a (0x61) / A (0x41).','If the program shifts input forward, shift the encrypted text backward by the same amount. Non-letters stay unchanged.']],
    ['Invisible Ink','Medium','The password is no longer readable anywhere. There is a byte array and a mysterious constant...','Find the XOR key and encrypted bytes to recover the flag.',['The check function first checks the length; note how many characters are required.','Inside the loop, each character is XORed with a constant and compared with a byte in a global array.','XOR is its own inverse: copy the array from Ghidra (Copy Special → Byte String) and XOR each byte with the same key.']],
    ['Mini Keygen','Medium','A software license activates with a serial number generated from the user name. Work out the algorithm and write your own key generator.','Find and enter the valid serial number (XXXX-XXXX) for user name ghidra.',['The serial is not stored in the program; it is calculated from the user name at runtime.','The format string passed to sprintf (%04X-%04X) shows the serial has two 16-bit parts. Find the lines that calculate them.','The loop adds each character multiplied by (position+1), followed by XOR and multiply-plus-add operations. Recreate the formula in Python.']],
    ['Unbreakable Vault','Hard','The vault password is protected by a one-way hash, making it impractical to recover. But the code that opens the vault is inside the program...','Patch the program and enter the flag printed when the vault opens.',['Do not try to crack the password; focus on the if statement in main.','Find the CMP and conditional jump (JZ/JNZ) immediately after the check function returns.','Right-click the jump and use Patch Instruction to reverse its logic, then export with File → Export Program → Original File.']],
    ['Honeypot','Hard','Function names have been removed and tempting passwords have been left inside the program. Not everything that shines is gold.','Find the real access key (flag) without falling for the traps.',['The first password-like strings may be traps. Check how the program uses them and what it returns afterward.','To find main in the unnamed binary, locate the prompt in Defined Strings and follow its XREF. Rename functions with L.','In the real check, i & 3 means a repeating four-byte XOR key. Export the key array and expected bytes.']],
    ['Watching Eye','Expert','The final gate watches you: under a debugger it quietly changes its behavior. The password is also hidden through several transformations.','Understand the anti-debugging check, reverse the transformation, and find the final flag.',['Under Symbol Tree → Imports, look for Windows APIs that detect debuggers and follow their references.','Debugger detection changes the key. Static analysis does not execute code, so use the initial key in main.','Transformation: XOR → add position (i) → rotate left 3 bits. Reverse in order: rotate right, subtract i, then XOR.']]
  ];
  const t = (en, tr) => lang === 'en' ? en : tr;
  const DIFF_CLASS = { 'Çok Kolay': 1, 'Very Easy': 1, 'Kolay': 2, 'Easy': 2, 'Orta': 3, 'Medium': 3, 'Zor': 4, 'Hard': 4, 'Uzman': 5, 'Expert': 5, 'Usta': 5, 'Master': 5 };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let LEVELS = [];
  let currentPage = 1;
  let state = load();

  function load() {
    try { return Object.assign({ solved: {}, hints: {}, revealed: {} }, JSON.parse(localStorage.getItem(STORE_KEY) || '{}')); }
    catch { return { solved: {}, hints: {}, revealed: {} }; }
  }
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(state));
  const NOTES_KEY = 'crackmeLab.notes.v1';
  const loadNotes = () => { try { return JSON.parse(localStorage.getItem(NOTES_KEY) || '{}'); } catch { return {}; } };

  // ---------- SHA-256 ----------
  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', data);
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return sha256Fallback(data);
  }
  // Güvenli bağlam (secure context) olmayan durumlar için saf JS SHA-256
  function sha256Fallback(bytes) {
    const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
    const H = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
    const l = bytes.length, n = (((l + 9) >> 6) + 1) << 6;
    const m = new Uint8Array(n); m.set(bytes); m[l] = 0x80;
    const dv = new DataView(m.buffer); dv.setUint32(n - 4, l * 8); dv.setUint32(n - 8, Math.floor(l / 0x20000000));
    const W = new Uint32Array(64), rr = (x, k) => (x >>> k) | (x << (32 - k));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rr(W[i-15], 7) ^ rr(W[i-15], 18) ^ (W[i-15] >>> 3), s1 = rr(W[i-2], 17) ^ rr(W[i-2], 19) ^ (W[i-2] >>> 10);
        W[i] = (W[i-16] + s0 + W[i-7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    return [...H].map((x) => x.toString(16).padStart(8, '0')).join('');
  }

  // ---------- Basit Markdown & C vurgulama ----------
  function highlight(code, lang) {
    let s = esc(code);
    if (!/^(c|python|asm)$/i.test(lang || '')) return s;
    const tokens = [];
    const keep = (cls) => (m) => { tokens.push(`<span class="tok-${cls}">${m}</span>`); return `\u0000${tokens.length - 1}\u0000`; };
    if (lang === 'asm') {
      s = s.replace(/;.*$/gm, keep('c'));
    } else if (lang === 'python') {
      s = s.replace(/#.*$/gm, keep('c'));
    } else {
      s = s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, keep('c'));
      s = s.replace(/^\s*#\w+.*$/gm, keep('p'));
    }
    s = s.replace(/&quot;(?:[^&]|&(?!quot;))*?&quot;|&#39;(?:\\.|[^&])*?&#39;/g, keep('s'));
    s = s.replace(/\b(0x[0-9a-fA-F]+U?L*|\d+)\b/g, keep('n'));
    const kw = lang === 'python'
      ? /\b(def|return|for|in|if|else|import|print|lambda|and|or|not|bytes|chr|ord|sum|enumerate|range)\b/g
      : lang === 'asm' ? /\b(MOV|CMP|JZ|JNZ|JE|JNE|JMP|CALL|LEA|TEST|XOR|RET|PUSH|POP|ADD|SUB|NOP|ROL|ROR)\b/g
      : /\b(int|char|unsigned|long|void|static|const|return|if|else|for|while|size_t|sizeof|struct|BOOL|DWORD|volatile|uint|byte|FILE)\b/g;
    s = s.replace(kw, keep('k'));
    s = s.replace(/\b([a-zA-Z_]\w*)(?=\()/g, keep('f'));
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => tokens[i]);
  }

  function inline(t) {
    return esc(t)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  }
  function markdown(md) {
    const lines = md.replace(/\r/g, '').split('\n');
    let html = '', i = 0;
    while (i < lines.length) {
      const L = lines[i];
      if (L.startsWith('```')) {
        const lang = L.slice(3).trim(); const buf = []; i++;
        while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
        i++; html += `<pre class="code"><code>${highlight(buf.join('\n'), lang)}</code></pre>`; continue;
      }
      let m;
      if ((m = L.match(/^(#{1,3})\s+(.*)/))) { html += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`; i++; continue; }
      if (L.startsWith('>')) {
        const buf = []; while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''));
        html += `<blockquote><p>${inline(buf.join(' '))}</p></blockquote>`; continue;
      }
      if (/^\s*([-*]|\d+\.)\s+/.test(L)) {
        const ordered = /^\s*\d+\./.test(L); const tag = ordered ? 'ol' : 'ul';
        html += `<${tag}>`;
        while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
          const indent = /^\s{2,}/.test(lines[i]);
          const item = inline(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ''));
          html += indent ? `<li style="margin-left:18px;list-style:circle">${item}</li>` : `<li>${item}</li>`; i++;
        }
        html += `</${tag}>`; continue;
      }
      if (!L.trim()) { i++; continue; }
      const buf = []; while (i < lines.length && lines[i].trim() && !/^(```|#|>|\s*([-*]|\d+\.)\s)/.test(lines[i])) buf.push(lines[i++]);
      html += `<p>${buf.map(inline).join('<br>')}</p>`;
    }
    return html;
  }

  // ---------- Arayüz ----------
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function renderProgress() {
    const solved = LEVELS.filter((l) => state.solved[l.id]).length;
    $('#progress-text').textContent = `${solved} / ${LEVELS.length} ${t('solved','çözüldü')}`;
    $('#progress-steps').innerHTML = LEVELS.map((l) => {
      const cls = state.solved[l.id] ? 'solved' : state.revealed[l.id] ? 'revealed' : '';
      return `<div class="pstep ${cls}" data-open="${l.id}" title="Seviye ${l.id}: ${esc(l.title)}">${state.solved[l.id] ? '✓' : ''} ${l.id}</div>`;
    }).join('');
  }

  function renderGrid() {
    const pageLevels = LEVELS.slice((currentPage - 1) * 8, currentPage * 8);
    $('#level-grid').innerHTML = pageLevels.map((l) => {
      const used = state.hints[l.id] || 0;
      const cls = [state.solved[l.id] && 'solved', state.revealed[l.id] && 'revealed'].filter(Boolean).join(' ');
      return `<article class="card ${cls}" data-open="${l.id}" tabindex="0">
        <span class="lvl">${t('LEVEL','SEVİYE')} ${String(l.id).padStart(2, '0')}</span>
        <h3>${esc(l.title)}</h3>
        <div class="meta">
          <span class="badge diff-${DIFF_CLASS[l.difficulty] || 3}">${esc(l.difficulty)}</span>
          <span class="badge">${esc(l.tag)}</span>
        </div>
        <p>${esc(l.scenario)}</p>
        <div class="meta" style="justify-content:space-between">
          <span class="file">▶ ${esc(l.file || '')}</span>
          <span class="hintdots" title="${t('Hints used','Kullanılan ipucu')}: ${used}/3">${[0, 1, 2].map((i) => `<span class="${i < used ? 'on' : ''}"></span>`).join('')}</span>
        </div>
      </article>`;
    }).join('');
    const total = LEVELS.filter((l) => state.solved[l.id]).length;
    $('#completion-count').textContent = `${total} / 20`;
    $('#completion-fill').style.width = `${total / 20 * 100}%`;
    $('#page-numbers').innerHTML = [1,2,3].map(n => `<button class="page-number ${n===currentPage?'active':''}" data-page="${n}" aria-current="${n===currentPage?'page':'false'}">${n}</button>`).join('<span>·</span>');
    $('#page-prev').disabled = currentPage === 1;
    $('#page-next').disabled = currentPage === 3;
    $('#claim-certificate').disabled = total < 20;
  }

  function renderAll() { renderProgress(); renderGrid(); }

  function openLevel(id) {
    const l = LEVELS.find((x) => x.id === Number(id)); if (!l) return;
    const used = state.hints[l.id] || 0;
    const unlocked = state.solved[l.id] || state.revealed[l.id];
    const exe = (l.file || '').replace(/^challenges\//, '');
    $('#modal-content').innerHTML = `
      <div class="m-head">
        <span class="lvl muted">${t('LEVEL','SEVİYE')} ${String(l.id).padStart(2, '0')} · ${esc(l.tag)}${l.stripped ? ' · stripped' : ''}</span>
        <h2>${esc(l.title)}</h2>
        <div class="meta"><span class="badge diff-${DIFF_CLASS[l.difficulty] || 3}">${esc(l.difficulty)}</span>
        ${state.solved[l.id] ? `<span class="badge diff-1">✓ ${t('Solved','Çözüldü')}</span>` : ''}</div>
      </div>
      <a class="btn primary small" href="./challenges/level${l.id}.exe" download>${t('Download .exe','.exe indir')}</a>
      <div class="section">
        <h4>📜 ${t('Scenario','Senaryo')}</h4>
        <p style="margin:0 0 8px">${esc(l.scenario)}</p>
        <p style="margin:0"><b>${t('Objective','Görev')}:</b> ${esc(l.goal)}</p>
      </div>
      <div class="section">
        <h4>💻 ${t('Executable','Çalıştırılacak dosya')}</h4>
        <div class="run-box">cd challenges<br>.\\${esc(exe)}</div>
        <button class="btn ghost small" id="copy-cmd" style="margin-top:10px">📋 ${t('Copy command','Komutu kopyala')}</button>
      </div>
      <div class="section">
        <h4>📝 ${t('My Notes','Çalışma Notlarım')} <span class="muted" id="notes-status">(${t('saved automatically','otomatik kaydedilir')})</span></h4>
        <textarea id="notes-box" class="notes" rows="6" spellcheck="false" placeholder="${t('Addresses, function names, experiments...','Bulduğun adresler, fonksiyon isimleri, denemeler...')}"></textarea>
      </div>
      <div class="section">
        <h4>🚩 ${t('Flag Check','Flag Doğrulama')}</h4>
        <form class="flag-form" id="flag-form" autocomplete="off">
          <input id="flag-input" placeholder="${esc(l.inputLabel || 'FLAG{...}')}" spellcheck="false" />
          <button class="btn primary" type="submit">${t('Check','Doğrula')}</button>
        </form>
        <div class="result" id="flag-result">${state.solved[l.id] ? '<span class="ok">Bu seviyeyi zaten çözdün. 🎉</span>' : ''}</div>
      </div>
      <div class="section">
        <h4>💡 ${t('Hints','İpuçları')} <span class="muted">(${used}/3 ${t('shown — reveal in order','açık — sırayla açılır')})</span></h4>
        ${l.hints.map((h, i) => i < used
          ? `<div class="hint open"><span class="n">${t('Hint','İpucu')} ${i + 1}</span><span>${inline(h)}</span></div>`
          : `<div class="hint locked"><span class="n">${t('Hint','İpucu')} ${i + 1}</span><span>${t('Locked','Kilitli')}</span></div>`).join('')}
        <button class="btn ghost small" id="hint-btn" ${used >= 3 ? 'disabled' : ''}>${used >= 3 ? t('All hints revealed','Tüm ipuçları açık') : `${t('Reveal hint','İpucu')} ${used + 1}`}</button>
      </div>
      <div class="section" id="sol-section">
        <h4>🔐 ${t('Solution &amp; Source Code','Çözüm &amp; Kaynak Kod')}</h4>
        ${unlocked ? '<div id="sol-body" class="muted">Yükleniyor…</div>' : `
          <div class="locked-sol">
            <div class="lock">🔒</div>
            <p>${t('This section unlocks when you solve the level: original C source code and a step-by-step Ghidra walkthrough.','Bu bölüm seviyeyi çözdüğünde açılır: orijinal C kaynak kodu ve Ghidra\'da adım adım çözüm rehberi.')}</p>
            <button class="btn warn" id="reveal-btn">${t('Reveal Solution','Çözümü Göster')}</button>
          </div>`}
      </div>`;
    $('#modal').classList.add('open');
    $('#modal').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (!state.solved[l.id]) setTimeout(() => $('#flag-input')?.focus(), 50);

    const notes = $('#notes-box');
    notes.value = loadNotes()[l.id] || '';
    notes.addEventListener('input', () => {
      const all = loadNotes(); all[l.id] = notes.value; localStorage.setItem(NOTES_KEY, JSON.stringify(all));
      $('#notes-status').textContent = '(kaydedildi ✓)';
    });

    $('#copy-cmd').addEventListener('click', async () => {
      const cmd = `cd challenges; .\\${exe}`;
      try { await navigator.clipboard.writeText(cmd); }
      catch {
        const t = document.createElement('textarea'); t.value = cmd; document.body.appendChild(t); t.select();
        document.execCommand('copy'); t.remove();
      }
      toast('Komut kopyalandı');
    });

    $('#flag-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = $('#flag-input');
      let val = inp.value.trim();
      if (!val) return;
      if (l.normalize === 'upper') val = val.toUpperCase();
      const h = await sha256Hex(val);
      const res = $('#flag-result');
      if (h === l.sha256) {
        const first = !state.solved[l.id];
        state.solved[l.id] = true; save(); renderAll();
        res.className = 'result ok';
        res.textContent = first ? t('✓ Correct! Level solved. Solution unlocked.','✓ Doğru! Seviye çözüldü. Çözüm bölümü açıldı.') : t('✓ Correct!','✓ Doğru!');
        toast(`🎉 Seviye ${l.id} tamamlandı!`);
        setTimeout(() => openLevel(l.id), 900);
      } else {
        res.className = 'result bad';
        res.textContent = t('✗ Incorrect flag. Try again!','✗ Yanlış flag. Tekrar dene!');
        inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
      }
    });

    $('#hint-btn')?.addEventListener('click', () => {
      state.hints[l.id] = Math.min(3, (state.hints[l.id] || 0) + 1); save(); renderGrid(); openLevel(l.id);
    });

    $('#reveal-btn')?.addEventListener('click', () => {
      if (!confirm(`Seviye ${l.id} çözümünü ve kaynak kodunu görmek istediğine emin misin?\n\nBu işlem seviyeyi "çözüldü" saymaz ve geri alınamaz.`)) return;
      state.revealed[l.id] = true; save(); renderAll(); openLevel(l.id);
    });

    if (unlocked) loadSolution(l.id);
  }

  async function loadSolution(id) {
    const body = $('#sol-body');
    try {
      const all = window.LAB_DATA?.solutions;
      if (!all) throw new Error('Embedded solution data is missing');
      const item = all[id];
      const decode = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
      const d = { guide: decode(item.guide), source: decode(item.source) };
      body.className = '';
      body.innerHTML = `
        <div class="sol-tabs">
          <button class="active" data-st="guide">📖 ${t('Ghidra Walkthrough','Ghidra Çözüm Rehberi')}</button>
          <button data-st="src">🧾 ${t('C Source Code','C Kaynak Kodu')} (level${id}.c)</button>
        </div>
        <div data-sp="guide" class="md">${markdown(d.guide)}</div>
        <div data-sp="src" hidden><pre class="code"><code>${highlight(d.source, 'c')}</code></pre></div>`;
      $$('.sol-tabs button', body).forEach((b) => b.addEventListener('click', () => {
        $$('.sol-tabs button', body).forEach((x) => x.classList.toggle('active', x === b));
        $$('[data-sp]', body).forEach((p) => (p.hidden = p.dataset.sp !== b.dataset.st));
      }));
    } catch {
      body.innerHTML = `<span style="color:var(--bad)">${t('Could not load solution data. Rebuild the project and reload the page.','Çözüm verisi yüklenemedi. Projeyi yeniden derleyip sayfayı yenile.')}</span>`;
    }
  }

  function certificateCode(name) {
    let h = 0x811c9dc5;
    for (const c of new TextEncoder().encode(name.trim().toLowerCase())) h = Math.imul(h ^ c, 0x01000193) >>> 0;
    const hex = h.toString(16).toUpperCase().padStart(8, '0');
    return `CERT-${hex.slice(0,4)}-${hex.slice(4)}`;
  }
  function drawCertificate() {
    const canvas = $('#certificate-canvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'), english = lang === 'en', name = $('#cert-name').value.trim() || (english ? 'Full Name' : 'Ad Soyad');
    const now = new Date(), date = now.toLocaleDateString(english ? 'en-US' : 'tr-TR', { year:'numeric', month:'long', day:'numeric' });
    ctx.fillStyle='#f2f0e9';ctx.fillRect(0,0,1920,1357);ctx.strokeStyle='#292b30';ctx.lineWidth=2;ctx.strokeRect(46,46,1828,1265);ctx.strokeStyle='#9a9ba0';ctx.lineWidth=1;ctx.strokeRect(61,61,1798,1235);
    ctx.fillStyle='#17191d';ctx.textAlign='center';ctx.font='600 34px Segoe UI, sans-serif';ctx.fillText('⟨/⟩  CRACKME LAB',960,230);
    ctx.fillStyle='#6c6e73';ctx.font='500 25px Segoe UI, sans-serif';ctx.fillText(english?'CERTIFICATE OF COMPLETION':'SERTİFİKA',960,350);
    ctx.fillStyle='#202126';ctx.font='400 68px Georgia, serif';ctx.fillText(english?'Certificate of Achievement':'Başarı Sertifikası',960,475);
    ctx.fillStyle='#686a70';ctx.font='28px Segoe UI, sans-serif';ctx.fillText(english?'This certificate is presented to':'Bu sertifika şu kişiye sunulmuştur',960,600);
    ctx.fillStyle='#17191d';ctx.font='600 66px Georgia, serif';ctx.fillText(name,960,720,1600);
    ctx.strokeStyle='#b1b0aa';ctx.beginPath();ctx.moveTo(450,765);ctx.lineTo(1470,765);ctx.stroke();
    ctx.fillStyle='#37393e';ctx.font='500 32px Segoe UI, sans-serif';ctx.fillText(english?'20/20 Reverse Engineering Challenges Completed':'20/20 Tersine Mühendislik Seviyesi Tamamlandı',960,860);
    ctx.fillStyle='#777980';ctx.font='26px Segoe UI, sans-serif';ctx.fillText(english?`Completed on ${date}`:`Tamamlanma tarihi: ${date}`,960,950);
    ctx.font='600 22px Consolas, monospace';ctx.fillText(certificateCode(name),960,1110);
    ctx.font='20px Segoe UI, sans-serif';ctx.fillText(english?'CrackMe Lab · Independent learning achievement':'CrackMe Lab · Bireysel öğrenim başarısı',960,1170);
  }
  function openCertificate() { $('#certificate-modal').classList.add('open');$('#certificate-modal').setAttribute('aria-hidden','false');document.body.style.overflow='hidden';drawCertificate(); }
  function closeCertificate() { $('#certificate-modal').classList.remove('open');$('#certificate-modal').setAttribute('aria-hidden','true');document.body.style.overflow=''; }
  function downloadCertificate() { const name=$('#cert-name').value.trim();if(!name){$('#cert-name').focus();return;}drawCertificate();const a=document.createElement('a');a.download='crackme-lab-certificate.png';a.href=$('#certificate-canvas').toDataURL('image/png');a.click(); }

  function closeModal() {
    $('#modal').classList.remove('open'); $('#modal').setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  }

  // ---------- Olaylar ----------
  document.addEventListener('click', (e) => {
    const op = e.target.closest('[data-open]'); if (op) return openLevel(op.dataset.open);
    if (e.target.closest('[data-close]')) return closeModal();
    const tab = e.target.closest('.tab');
    if (tab) {
      $$('.tab').forEach((t) => t.classList.toggle('active', t === tab));
      $$('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab.dataset.tab}`));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const page = e.target.closest('[data-page]');
    if (page) { currentPage = Number(page.dataset.page); renderGrid(); }
    if (e.target.closest('#page-prev')) { currentPage = Math.max(1, currentPage - 1); renderGrid(); }
    if (e.target.closest('#page-next')) { currentPage = Math.min(3, currentPage + 1); renderGrid(); }
    if (e.target.closest('#claim-certificate') && LEVELS.every(l => state.solved[l.id])) openCertificate();
    if (e.target.closest('[data-cert-close]')) closeCertificate();
    if (e.target.closest('#certificate-download')) downloadCertificate();
    if (e.target.closest('#certificate-print')) window.print();
  });
  $('#cert-name')?.addEventListener('input', drawCertificate);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'Enter' && e.target.matches('.card')) openLevel(e.target.dataset.open);
  });
  $('#reset-progress').addEventListener('click', () => {
    if (!confirm('Tüm ilerleme, ipuçları ve açılan çözümler sıfırlansın mı?')) return;
    state = { solved: {}, hints: {}, revealed: {} }; save(); renderAll(); toast('İlerleme sıfırlandı');
  });

  // ---------- Başlat ----------
  Promise.resolve(window.LAB_DATA ? [window.LAB_DATA, window.LAB_DATA.config] : Promise.reject(new Error('Embedded level data is missing'))).then(([meta, cfg]) => {
    LEVELS = meta.levels.map((l) => {
      const c = cfg?.levels.find((x) => x.id === l.id) || {};
      const en = levelEnglish[l.id-1] || [];
      return { ...l, title: lang === 'en' ? (l.titleEn || en[0]) : (l.titleTr || l.title), difficulty: lang === 'en' ? (l.difficultyEn || en[1]) : (l.difficultyTr || l.difficulty), tag: lang === 'en' ? (l.tagEn || l.tag) : (l.tagTr || l.tag), scenario: lang === 'en' ? (l.scenarioEn || en[2]) : (l.scenarioTr || l.scenario), goal: lang === 'en' ? (l.goalEn || en[3]) : (l.goalTr || l.goal), hints: lang === 'en' ? (l.hintsEn || en[4]) : (l.hintsTr || l.hints), sha256: c.sha256, file: c.file || `./challenges/level${l.id}.exe`, stripped: c.stripped };
    });
    $('#build-info').textContent = cfg
      ? `Build: ${new Date(cfg.generatedAt).toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR')} · ${cfg.compiler}`
      : '⚠ config.json bulunamadı — önce build.cmd çalıştırın.';
    renderAll();
  }).catch(() => {
    $('#level-grid').innerHTML = '<p style="color:var(--bad)">Seviye verileri yüklenemedi. Paneli <code>node server.mjs</code> ile başlatın.</p>';
  });
  $$('[data-lang]').forEach((button) => button.addEventListener('click', () => {
    const next = button.dataset.lang;
    if (next === lang) return;
    lang = next;
    localStorage.setItem(LANG_KEY, lang);
    location.reload();
  }));
  document.documentElement.lang = lang;
  $$('[data-lang]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)));
  $$('[data-i18n="downloadAll"]').forEach((button) => { button.textContent = t('Download All Levels (.zip)', 'Tüm Seviyeleri İndir (.zip)'); });
  $('[data-i18n="completion"]').textContent = t('Completion','Tamamlama');
  $('#page-prev').textContent = t('Prev','Önceki'); $('#page-next').textContent = t('Next','Sonraki');
  $('#claim-certificate').textContent = t('Claim Certificate','Sertifikayı Al');
  $('[data-i18n="certificate"]').textContent=t('Certificate','Sertifika');
  $('[data-i18n="fullName"]').textContent=t('Full Name','Ad ve Soyad');
  $('#cert-name').placeholder=t('Enter your full name','Ad ve soyadınızı girin');
  $('[data-i18n="downloadCertificate"]').textContent=t('Download PNG','PNG İndir');
  $('[data-i18n="printCertificate"]').textContent=t('Print / Save PDF','Yazdır / PDF Kaydet');
  if (lang === 'en') {
    const replacements = new Map([['Kademeli Tersine Mühendislik Eğitim Laboratuvarı','Progressive Reverse Engineering Lab'],['Seviyeler','Levels'],['Ghidra Başlangıç & Cheat Sheet','Ghidra Guide & Cheat Sheet'],['Kurulum','Setup'],['İlerleme','Progress'],['İlerlemeyi sıfırla','Reset progress'],['Kurulum & Kullanım','Setup & Usage'],['Windows\'ta Sıfırdan Ghidra Başlangıç Rehberi','Getting Started with Ghidra on Windows']]);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n=walker.nextNode())) { const v=n.nodeValue.trim(); if(replacements.has(v)) n.nodeValue=n.nodeValue.replace(v,replacements.get(v)); }
    document.title='CrackMe Lab · Progressive Reverse Engineering Lab';
    const reset=$('#reset-progress'); if(reset) reset.textContent='Reset progress';
    $('#tab-ghidra .doc').innerHTML = `
      <h2>Getting Started with Ghidra on Windows</h2>
      <p class="lead">Ghidra is a free, open-source reverse-engineering tool developed by the NSA. It turns compiled <code>.exe</code> files into assembly and readable, C-like pseudocode. Follow these seven steps if this is your first time using it.</p>
      <div class="step-list">
        <div class="step-card"><h3><span class="step-num">0</span> Download and launch Ghidra</h3><ol>
          <li>Install 64-bit <b>Java JDK 21 or later</b>. Open PowerShell or Command Prompt and check with <code>java -version</code>.</li>
          <li>Download Ghidra's official ZIP and extract it to a short path without spaces, such as <code>C:\\Tools\\ghidra</code>. There is no installer.</li>
          <li>Double-click <code>ghidraRun.bat</code>. If prompted for the JDK directory, select your Java installation folder and press Enter.</li>
          <li>Accept the license and close the help windows. The <b>Ghidra: NO ACTIVE PROJECT</b> window is the starting point.</li>
        </ol></div>
        <div class="step-card"><h3><span class="step-num">1</span> Create a project</h3><ol>
          <li>Choose <span class="mpath">File → New Project…</span> (<kbd>Ctrl</kbd>+<kbd>N</kbd>).</li><li>Choose <b>Non-Shared Project</b>, then click <b>Next</b>.</li>
          <li>Select an empty project directory and enter <code>CrackMeLab</code> as the project name.</li><li>Click <b>Finish</b>. You can keep all 20 exercises in this project.</li>
        </ol></div>
        <div class="step-card"><h3><span class="step-num">2</span> Import an executable</h3><ol>
          <li>Choose <span class="mpath">File → Import File…</span> (or press <kbd>I</kbd>) and select <code>challenges\\level1.exe</code>. You can also drag the file into the project window.</li>
          <li>Check that Ghidra detects <code>Portable Executable (PE)</code> and <code>x86:LE:64:default (gcc)</code>.</li><li>Click <b>OK</b>, then close the import summary with <b>OK</b>.</li>
        </ol></div>
        <div class="step-card"><h3><span class="step-num">3</span> Open CodeBrowser and analyze</h3><ol>
          <li>Double-click <code>level1.exe</code> or select it and click <b>CodeBrowser</b>.</li><li>When asked whether to analyze the program, choose <b>Yes</b>.</li>
          <li>Keep the default analysis options and click <b>Analyze</b>. Wait for the progress bar to finish.</li>
        </ol><div class="step-tip"><b>If you chose “No”:</b> use <span class="mpath">Analysis → Auto Analyze</span> and click <b>Analyze</b>. A harmless PDB or symbol warning can be closed.</div></div>
        <div class="step-card"><h3><span class="step-num">4</span> Find the main function</h3><ol>
          <li>Look in the left <b>Symbol Tree</b> panel. If it is hidden, open it from <span class="mpath">Window → Symbol Tree</span>.</li><li>Expand <b>Functions</b>, type <code>main</code> in the Filter box, and select <code>main</code>.</li>
        </ol><div class="step-tip"><b>Stripped files such as Levels 7 and 8 have no main label.</b> Look for a <code>FUN_140001...</code> function instead. Use the Defined Strings method in Step 6 to find the code that prints the program prompt.</div></div>
        <div class="step-card"><h3><span class="step-num">5</span> Read the decompiler</h3>
          <p><code>main</code> shows assembly in the Listing pane and C-like pseudocode in <b>Decompile: main</b>. Open the decompiler with <span class="mpath">Window → Decompiler</span> or <kbd>Ctrl</kbd>+<kbd>E</kbd>.</p>
          <ul><li><b>Synchronized view:</b> selecting a pseudocode line highlights its assembly instructions.</li><li><b>Generated names:</b> <code>local_88</code> is a local variable, <code>param_1</code> is a function argument, <code>iVar1</code> is a temporary value, and <code>DAT_...</code> is global data.</li><li><b>Rename with <kbd>L</kbd>:</b> give variables and functions meaningful names as you understand them.</li><li><b>Navigate:</b> double-click a function call to open it; use <kbd>Alt</kbd>+<kbd>←</kbd> to return.</li><li><b>Convert numbers:</b> right-click a constant and choose <b>Convert → Char</b>, Decimal, or Hex.</li></ul>
        </div>
        <div class="step-card"><h3><span class="step-num">6</span> Find strings and follow XREFs</h3><ol>
          <li>Open <span class="mpath">Window → Defined Strings</span>.</li><li>Filter for a visible prompt or status message from the program.</li><li>Select a string to jump to it in Listing, then double-click its <code>XREF</code> reference to open the code that uses it.</li><li>Alternatively, right-click the string and choose <span class="mpath">References → Show References to Address</span> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>).</li>
        </ol></div>
      </div>
      <div class="callout"><b>Level 6 patch export:</b> after using <span class="mpath">Patch Instruction</span> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>G</kbd>), choose <span class="mpath">File → Export Program…</span> and set Format to <b>Original File</b>. Save under a new filename.</div>
      <h2>Ghidra shortcuts</h2><table class="tbl"><thead><tr><th>Key</th><th>Action</th></tr></thead><tbody>
        <tr><td><kbd>L</kbd></td><td>Rename a function, variable, or label</td></tr><tr><td><kbd>Ctrl</kbd>+<kbd>L</kbd></td><td>Change a variable's data type</td></tr><tr><td><kbd>G</kbd></td><td>Go to an address or symbol</td></tr><tr><td><kbd>;</kbd></td><td>Add a comment</td></tr><tr><td><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>G</kbd></td><td>Patch an instruction</td></tr><tr><td><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd></td><td>Show cross references (XREF)</td></tr><tr><td><kbd>Alt</kbd>+<kbd>←</kbd></td><td>Return to the previous location</td></tr><tr><td><kbd>Ctrl</kbd>+<kbd>E</kbd></td><td>Focus the Decompiler</td></tr><tr><td>Right-click → <b>Convert</b></td><td>Display a value as Char, Hex, or Decimal</td></tr>
      </tbody></table>
      <h2>Common x86-64 assembly instructions</h2><table class="tbl asm"><thead><tr><th>Instruction</th><th>Meaning</th><th>Example</th><th>C-like equivalent</th></tr></thead><tbody>
        <tr><td><code>MOV</code></td><td>Copy a value</td><td><code>MOV EAX, 0x5</code></td><td><code>eax = 5;</code></td></tr><tr><td><code>LEA</code></td><td>Calculate an address</td><td><code>LEA RCX, [RBP-0x90]</code></td><td><code>rcx = &amp;buffer;</code></td></tr><tr><td><code>CMP</code></td><td>Compare values and set flags</td><td><code>CMP EAX, 0x1b</code></td><td><code>if (eax == 27)</code></td></tr><tr><td><code>TEST</code></td><td>Bitwise AND, often used to check for zero</td><td><code>TEST EAX, EAX</code></td><td><code>if (eax == 0)</code></td></tr><tr><td><code>JE / JZ</code></td><td>Jump if equal / zero</td><td><code>JZ LAB_...</code></td><td><code>if (a == b)</code></td></tr><tr><td><code>JNE / JNZ</code></td><td>Jump if not equal / not zero</td><td><code>JNZ LAB_...</code></td><td><code>if (a != b)</code></td></tr><tr><td><code>JMP</code></td><td>Unconditional jump</td><td><code>JMP LAB_...</code></td><td><code>goto ...;</code></td></tr><tr><td><code>CALL</code></td><td>Call a function</td><td><code>CALL strcmp</code></td><td><code>strcmp(a, b);</code></td></tr><tr><td><code>RET</code></td><td>Return from a function</td><td><code>RET</code></td><td><code>return value;</code></td></tr><tr><td><code>XOR</code></td><td>Bitwise exclusive OR</td><td><code>XOR EAX, 0x5a</code></td><td><code>c ^ 0x5a</code></td></tr><tr><td><code>ADD / SUB</code></td><td>Add or subtract</td><td><code>ADD EAX, 0x7</code></td><td><code>eax += 7;</code></td></tr><tr><td><code>IMUL / IDIV</code></td><td>Signed multiply or divide</td><td><code>IDIV ECX</code></td><td><code>a / b</code></td></tr><tr><td><code>SHL / SHR / ROL / ROR</code></td><td>Shift or rotate bits</td><td><code>ROL AL, 3</code></td><td>Rotate left by 3</td></tr><tr><td><code>PUSH / POP</code></td><td>Put a value on or remove it from the stack</td><td><code>PUSH RBP</code></td><td>Function setup</td></tr><tr><td><code>NOP</code></td><td>Do nothing; often used to remove an instruction</td><td><code>NOP</code></td><td>—</td></tr>
      </tbody></table>
      <div class="callout"><b>Windows x64 calling convention:</b> the first four arguments use <code>RCX</code>, <code>RDX</code>, <code>R8</code>, and <code>R9</code>; return values use <code>RAX</code>. Linux commonly uses <code>RDI</code>, <code>RSI</code>, <code>RDX</code>, and <code>RCX</code>.</div>
      <h3>A common password-check pattern</h3><pre class="code"><code>CALL   strcmp            ; RCX = input, RDX = expected text
TEST   EAX, EAX          ; is the result zero?
JNZ    LAB_wrong         ; not equal -> error path
CALL   printf            ; equal -> success message</code></pre>
      <p>Changing a conditional jump can reverse a branch. Always inspect the control flow and save a patched copy separately.</p>
      <h2>Glossary</h2><dl class="glossary">
        <dt>Reverse engineering</dt><dd>Understanding a program without its original source code.</dd><dt>Binary / executable</dt><dd>A compiled program, such as a Windows PE <code>.exe</code> or a Linux ELF file.</dd><dt>Disassembler</dt><dd>A tool that converts machine code into assembly instructions.</dd><dt>Decompiler</dt><dd>A tool that estimates higher-level pseudocode from machine code; it is not the original source.</dd><dt>Static analysis</dt><dd>Inspecting a program without running it.</dd><dt>Dynamic analysis</dt><dd>Running a program and observing it, often with a debugger.</dd><dt>Debugger</dt><dd>A tool for pausing a program and inspecting registers and memory.</dd><dt>Register</dt><dd>A small, fast storage location inside the CPU.</dd><dt>Stack</dt><dd>A memory area used for local variables and return addresses.</dd><dt>Flag register</dt><dd>Status bits set by instructions such as <code>CMP</code> and <code>TEST</code>.</dd><dt>Symbol / strip</dt><dd>Function and variable names; stripping removes many names from a binary.</dd><dt>Import</dt><dd>A function provided by an external library.</dd><dt>XREF</dt><dd>A list of places that refer to an address, string, or function.</dd><dt>Patch</dt><dd>A direct change to bytes or instructions in a binary.</dd><dt>Keygen</dt><dd>A program that generates a key accepted by a validation algorithm.</dd><dt>XOR</dt><dd>Exclusive OR; applying the same key twice restores the original value.</dd><dt>Anti-debugging</dt><dd>Techniques that detect or react to a debugger.</dd><dt>Honeypot</dt><dd>A decoy intended to mislead an analyst.</dd><dt>Little-endian</dt><dd>A byte order that stores the least significant byte first.</dd>
      </dl><h2>Suggested workflow</h2><ol class="flow"><li>Run the program once to understand what it asks for.</li><li>Inspect visible strings.</li><li>Import the file into Ghidra, analyze it, and locate the entry point.</li><li>Rename functions and variables as you understand them.</li><li>Trace the comparisons and transformations.</li><li>Write down the algorithm and reverse it.</li><li>Check your result in the level panel.</li></ol>`;
    $('#tab-about .doc').innerHTML = `
      <h2>Setup &amp; Usage</h2><table class="tbl"><tbody>
        <tr><td>Build (Windows)</td><td><code>build.cmd</code></td></tr><tr><td>Build (Linux/macOS)</td><td><code>./build.sh</code></td></tr><tr><td>Run local preview server</td><td><code>start.cmd</code> or <code>node server.mjs</code></td></tr><tr><td>Challenge files</td><td><code>challenges/level1.exe</code> through <code>level20.exe</code></td></tr>
      </tbody></table>
      <p class="setup-download"><a class="btn primary small" href="./challenges/crackme-lab-all-levels.zip" download>Download All Levels (.zip)</a></p>
      <div class="callout warn"><b>Spoiler note:</b> Solution guides and original C source are shown in the panel after you solve a level, or choose to reveal its solution. Answers are checked in your browser using SHA-256 hashes; the text you enter is not sent to a server.</div>
      <h3>Required and recommended tools</h3><ul><li><b>GCC</b> (MinGW-w64 / TDM-GCC) to build the challenges</li><li><b>Node.js</b> for the build script and optional local server</li><li><b>Ghidra</b> and <b>JDK 21+</b> for static analysis</li><li>Optional: <b>x64dbg</b> for dynamic analysis, <b>HxD</b> as a hex editor, and <b>Python</b> for analysis scripts</li></ul>
      <h3>Run a challenge</h3><pre class="code"><code>cd challenges
.\\level1.exe
strings level1.exe</code></pre>
      <h3>Build from source</h3><p>Install Node.js 18+ and a GCC-compatible compiler, then run <code>build.cmd</code> on Windows or <code>./build.sh</code> on Linux/macOS. The build compiles the challenges, checks them, refreshes hash metadata, and creates the all-levels ZIP archive.</p>
      <h3>Static preview</h3><p>Open the repository-root <code>index.html</code> directly or serve the folder with a static file server. The site does not require a backend.</p>`;
  }
  document.title = lang === 'en' ? 'CrackMe Lab · Reverse Engineering Training Lab' : 'CrackMe Lab · Tersine Mühendislik Eğitim Laboratuvarı';
})();
