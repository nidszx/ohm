// โหลดข้อมูล Build จาก data/builds และแสดงผล (ไม่มี build step)
const OH = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const getJSON = (p) => fetch(p, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); });
  const fmtTime = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

  // รูปไอเทม: ถ้าไม่มีรูปหรือโหลดไม่ได้ ใช้ตัวอักษรแรกแทน
  const icon = (item, cls = 'icon') => {
    const letter = esc((item?.name || '?').trim()[0] || '?');
    if (!item?.image) return `<div class="${cls} ph">${letter}</div>`;
    return `<img class="${cls}" src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy" referrerpolicy="no-referrer"
      onerror="this.outerHTML='<div class=&quot;${cls} ph&quot;>${letter}</div>'">`;
  };
  const nameLink = (item) => item?.wiki
    ? `<a href="${esc(item.wiki)}" target="_blank" rel="noopener">${esc(item.name)}</a>`
    : esc(item?.name || '—');

  let ytId = '';
  const tsLink = (t, label = 'ดูในคลิป') => (t == null ? '' :
    `<a class="ts" href="https://www.youtube.com/watch?v=${ytId}&t=${t}s" data-t="${t}">▶ ${label} ${fmtTime(t)}</a>`);

  const section = (title, body, t) => `
    <section class="card">
      <div class="card-head"><h2>${title}</h2>${tsLink(t)}</div>
      ${body}
    </section>`;

  const weapon = (w) => {
    if (!w) return '<p class="muted">—</p>';
    // ซ้าย: อาวุธ / ขวา: Mod + คำอธิบาย Mod / ล่าง: Accessory
    const mods = (w.mods || []).map((m) => `
      <div class="mod-card">${icon(m, 'icon md')}<div>
        <h4>${nameLink(m)}</h4>
        ${m.variant ? `<div class="muted small">${esc(m.variant)}</div>` : ''}
        <p class="small">${esc(m.desc_th)}</p></div></div>`).join('');
    const acc = (w.accessories || []).map((a) => `
      <div class="acc-card">${icon(a, 'icon md')}<div>
        <div class="slot">${esc(a.slot)}</div>
        <div>${nameLink(a)}</div>
        ${a.desc_th ? `<div class="muted small">${esc(a.desc_th)}</div>` : ''}</div></div>`).join('');
    return `
      <div class="weapon-grid">
        <div class="weapon-main">
          ${icon(w, 'icon lg')}
          <h3>${nameLink(w)}</h3>
          <p>${esc(w.desc_th)}</p>
          ${w.calibration_th ? `<p class="pill">${esc(w.calibration_th)}</p>` : ''}
        </div>
        <div class="weapon-mods">
          <div class="label">Mod</div>
          ${mods || '<p class="muted">—</p>'}
        </div>
      </div>
      ${acc ? `<div class="label">Accessory</div><div class="acc-grid">${acc}</div>` : ''}`;
  };

  const armor = (b) => {
    const rows = (b.armor || []).map((a) => `
      <tr${a.key ? ' class="key"' : ''}>
        <td><span class="slot">${esc(a.slot)}</span>${a.key ? '<span class="badge">KEY</span>' : ''}</td>
        <td><div class="cell-item">${icon(a, 'icon sm')}${nameLink(a)}</div></td>
        <td><div class="cell-item">${icon(a.mod, 'icon sm')}<div>${nameLink(a.mod)}
          ${a.mod?.variant ? `<div class="muted small">${esc(a.mod.variant)}</div>` : ''}
          <div class="small">${esc(a.mod?.desc_th)}</div></div></div></td>
        <td>${esc(a.core_effect_th)}</td>
        <td>${esc(a.skin)}</td>
      </tr>`).join('');
    return `
      <div class="table-wrap"><table>
        <thead><tr><th>ช่อง</th><th>ชื่อ</th><th>Mod</th><th>Core effect</th><th>Skin (หนัง)</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      ${b.armor_note_th ? `<p class="muted small">${esc(b.armor_note_th)}</p>` : ''}`;
  };

  const itemList = (items) => (items || []).map((i) => `
    <div class="item">${icon(i, 'icon')}<div><h3>${nameLink(i)}</h3><p>${esc(i.desc_th)}</p></div></div>`).join('');

  // Popup เพิ่ม Build: สร้าง issue ผ่าน GitHub API ให้ workflow add-build.yml ทำงานต่อ
  // token เก็บใน localStorage ของเบราว์เซอร์นี้เท่านั้น ห้ามใส่ลงไฟล์ใน repo
  const API = 'https://api.github.com/repos/nidszx/ohm/issues';
  const TOKEN_KEY = 'oh-gh-token';
  const ISSUE_KEY = 'oh-last-issue';
  const TOKEN_URL = 'https://github.com/settings/personal-access-tokens/new?name=ohm-add-build&target_name=nidszx&issues=write&expires_in=90';

  const videoId = (text) => {
    try {
      const u = new URL(text.trim());
      const host = u.hostname.replace(/^(www|m|music)\./, '');
      const id = host === 'youtu.be' ? u.pathname.split('/')[1]
        : host === 'youtube.com' ? (u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]) : '';
      return /^[\w-]{11}$/.test(id || '') ? id : '';
    } catch { return ''; }
  };

  async function gh(path, options = {}) {
    const r = await fetch(API + path, {
      ...options,
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}` },
    });
    if (r.ok) return r.json();
    if (r.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      throw new Error('Token ไม่ถูกต้องหรือหมดอายุ ใส่ใหม่อีกครั้ง');
    }
    if (r.status === 403 || r.status === 404) throw new Error('Token ไม่มีสิทธิ์ ต้องเลือก repo ohm และให้ Issues: Read and write');
    throw new Error(`GitHub ตอบกลับ ${r.status}`);
  }

  function addDialog() {
    const d = document.createElement('dialog');
    d.className = 'add-dialog';
    d.setAttribute('aria-labelledby', 'add-title');
    d.innerHTML = `
      <form>
        <div class="card-head"><h2 id="add-title">เพิ่ม Build</h2><button type="button" class="btn ghost" data-close>ปิด</button></div>
        <label>ลิงก์ YouTube
          <input name="url" type="url" required placeholder="https://www.youtube.com/watch?v=..."></label>
        <label>หมายเหตุ (ไม่บังคับ)
          <textarea name="notes" rows="3" placeholder="เช่น ชื่อ Deviation / Cradle ที่เห็นในคลิป"></textarea></label>
        <div data-token>
          <label>GitHub token (ใส่ครั้งเดียว)
            <input name="token" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_..."></label>
          <p class="muted small"><a href="${TOKEN_URL}" target="_blank" rel="noopener">สร้าง token</a>
            เลือก Only select repositories เป็น <b>ohm</b> และสิทธิ์ Issues: Read and write เท่านั้น
            token เก็บในเบราว์เซอร์นี้ อย่าใช้บนเครื่องสาธารณะ</p>
        </div>
        <p class="add-status" role="status"></p>
        <div class="add-actions">
          <button type="button" class="btn ghost" data-forget>ลบ token</button>
          <button class="btn" data-send>สร้าง Build</button>
        </div>
      </form>`;
    document.body.append(d);
    const form = d.querySelector('form');
    const status = d.querySelector('.add-status');
    const send = d.querySelector('[data-send]');
    let timer;

    const syncToken = () => {
      const has = !!localStorage.getItem(TOKEN_KEY);
      d.querySelector('[data-token]').hidden = has;
      d.querySelector('[data-forget]').hidden = !has;
      form.token.required = !has;
    };

    // ติดตามผลของ issue ล่าสุดจากคอมเมนต์ของ workflow ระหว่างที่ popup เปิดอยู่
    async function poll() {
      clearTimeout(timer);
      const n = localStorage.getItem(ISSUE_KEY);
      if (!n || !localStorage.getItem(TOKEN_KEY)) return;
      const link = `<a href="https://github.com/nidszx/ohm/issues/${encodeURIComponent(n)}" target="_blank" rel="noopener">คำขอ #${esc(n)}</a>`;
      try {
        const [issue, comments] = await Promise.all([gh(`/${n}`), gh(`/${n}/comments?per_page=100`)]);
        const last = comments.filter((c) => c.user?.login === 'github-actions[bot]').pop()?.body || '';
        const id = last.match(/build\.html\?id=([a-z0-9-]+)/)?.[1];
        if (id) {
          status.innerHTML = `${link} เสร็จแล้ว: <a href="build.html?id=${id}">เปิด Build</a> (เว็บอาจใช้เวลาอัปเดต 1-2 นาที)`;
          return;
        }
        if (last || issue.state === 'closed') {
          status.innerHTML = `${link} ${last ? esc(last) : 'ถูกปิดแล้ว'}`;
          return;
        }
        status.innerHTML = `${link} กำลังสร้าง ปิดหน้านี้ได้ ระบบทำงานต่อเอง`;
      } catch (e) {
        status.innerHTML = `${link} เช็คสถานะไม่ได้: ${esc(e.message)}`;
        syncToken();
        return;
      }
      if (d.open) timer = setTimeout(poll, 20000);
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = videoId(form.url.value);
      if (!id) { status.textContent = 'ลิงก์ YouTube ไม่ถูกต้อง'; form.url.focus(); return; }
      clearTimeout(timer);
      send.disabled = true;
      status.textContent = 'กำลังส่ง...';
      try {
        if (form.token.value.trim()) localStorage.setItem(TOKEN_KEY, form.token.value.trim());
        const notes = form.notes.value.trim();
        const issue = await gh('', {
          method: 'POST',
          body: JSON.stringify({
            title: `[Build] ${id}`,
            body: `### ลิงก์ YouTube\n\nhttps://www.youtube.com/watch?v=${id}\n\n### หมายเหตุเพิ่มเติม (ไม่บังคับ)\n\n${notes || '_No response_'}`,
          }),
        });
        localStorage.setItem(ISSUE_KEY, issue.number);
        form.reset();
        status.textContent = 'ส่งแล้ว';
        poll();
      } catch (err) {
        // token ที่ใช้ไม่ได้ไม่ต้องจำไว้
        if (form.token.value) localStorage.removeItem(TOKEN_KEY);
        status.textContent = `ส่งไม่สำเร็จ: ${err.message}`;
      } finally {
        send.disabled = false;
        syncToken();
      }
    });
    d.querySelector('[data-close]').addEventListener('click', () => d.close());
    d.querySelector('[data-forget]').addEventListener('click', () => {
      localStorage.removeItem(TOKEN_KEY);
      clearTimeout(timer);
      status.textContent = 'ลบ token ออกจากเบราว์เซอร์แล้ว';
      syncToken();
    });
    d.addEventListener('close', () => clearTimeout(timer));
    return () => { status.textContent = ''; syncToken(); d.showModal(); form.url.focus(); poll(); };
  }

  // เมนูซ้าย: ปุ่มเพิ่ม Build + รายการ Build ทั้งหมดเป็นเมนูย่อย (จอเล็กพับเก็บได้)
  async function renderSidebar() {
    const el = document.getElementById('sidebar');
    const current = new URLSearchParams(location.search).get('id');
    el.innerHTML = `
      <details>
        <summary>เมนู Build</summary>
        <button type="button" class="btn add">+ เพิ่ม Build</button>
        <nav aria-label="รายการ Build">
          <a class="side-link" href="./"${current ? '' : ' aria-current="page"'}>คลัง Build</a>
          <ul class="side-sub"><li class="muted small">กำลังโหลด...</li></ul>
        </nav>
      </details>`;
    el.querySelector('.add').addEventListener('click', addDialog());
    const wide = matchMedia('(min-width: 901px)');
    const sync = () => { el.querySelector('details').open = wide.matches; };
    sync();
    wide.addEventListener('change', sync);
    const ul = el.querySelector('.side-sub');
    try {
      const ids = await getJSON('data/builds/index.json');
      const builds = await Promise.all(ids.map((id) => getJSON(`data/builds/${id}.json`)));
      ul.innerHTML = builds.map((b) => `
        <li><a class="side-link" href="build.html?id=${encodeURIComponent(b.id)}"${b.id === current ? ' aria-current="page"' : ''}>${esc(b.title)}</a></li>`).join('');
    } catch {
      ul.innerHTML = '<li class="muted small">โหลดรายการไม่สำเร็จ</li>';
    }
  }

  // Cradle Override: เรียงแถวละ 5 ช่องเหมือนในเกม ช่องที่ใช้ (used) มีกรอบเหลือง / ถ้าไม่มี rows แสดงเป็นรายการธรรมดา
  const cradle = (c) => (!c?.rows ? itemList(c?.items) : `
    <div class="cradle-wrap" tabindex="0" role="region" aria-label="ตาราง Cradle Override">${c.rows.map((r) => `
      ${r.unlock_th ? `<div class="cradle-unlock">${esc(r.unlock_th)}</div>` : ''}
      <div class="cradle-row">${r.items.map((i) => `
        <div class="cradle-cell${i.used ? ' used' : ''}">
          ${i.used ? '<span class="badge">ใช้</span>' : ''}
          ${icon(i, 'icon sm')}
          <h3>${nameLink(i)}</h3>
          <p>${esc(i.desc_th)}</p>
        </div>`).join('')}</div>`).join('')}
    </div>`);

  async function renderIndex() {
    const list = document.getElementById('list');
    try {
      const ids = await getJSON('data/builds/index.json');
      const builds = await Promise.all(ids.map((id) => getJSON(`data/builds/${id}.json`)));
      const draw = (q = '') => {
        const f = builds.filter((b) => JSON.stringify([b.title, b.tags, b.primary?.name, b.author]).toLowerCase().includes(q.toLowerCase()));
        list.innerHTML = f.map((b) => `
          <a class="build-card" href="build.html?id=${encodeURIComponent(b.id)}">
            <img src="https://i.ytimg.com/vi/${esc(b.youtube)}/hqdefault.jpg" alt="" loading="lazy">
            <div class="build-card-body">
              <h2>${esc(b.title)}</h2>
              <p class="muted small">${esc(b.primary?.name)} · โดย ${esc(b.author)}</p>
              <div class="tags">${(b.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
            </div>
          </a>`).join('') || '<p class="muted">ไม่พบ Build</p>';
      };
      draw();
      document.getElementById('q').addEventListener('input', (e) => draw(e.target.value));
    } catch (e) {
      list.innerHTML = `<p class="muted">โหลดข้อมูลไม่สำเร็จ: ${esc(e.message)}</p>`;
    }
  }

  // เมนูลอย: จอกว้างค้างไว้ขวามือ จอเล็กเป็นปุ่มมุมล่างขวา พร้อมไฮไลต์ section ที่กำลังดู
  function floatNav(sections) {
    const el = document.createElement('details');
    el.className = 'float-nav';
    el.innerHTML = `<summary>สารบัญ</summary>
      <nav aria-label="ไปยัง section">${[['top', '↑ บนสุด'], ...sections].map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>`;
    document.body.append(el);
    document.body.classList.add('has-float-nav');
    const wide = matchMedia('(min-width: 1200px)');
    const sync = () => { el.open = wide.matches; };
    sync();
    wide.addEventListener('change', sync);
    el.addEventListener('click', (e) => { if (e.target.closest('a')) sync(); });
    document.addEventListener('click', (e) => { if (!el.contains(e.target)) sync(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') sync(); });

    const mark = () => {
      let now = 'top';
      for (const [id] of sections) if (document.getElementById(id).getBoundingClientRect().top <= 140) now = id;
      // section ท้ายๆ สั้นเกินกว่าจะเลื่อนขึ้นถึงขอบบน
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) now = sections.at(-1)[0];
      el.querySelectorAll('a').forEach((a) => {
        if (a.hash === `#${now}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', mark, { passive: true });
    addEventListener('resize', mark);
    addEventListener('hashchange', mark);
    mark();
  }

  async function renderBuild() {
    const root = document.getElementById('build');
    const id = new URLSearchParams(location.search).get('id');
    if (!id) { location.href = './'; return; }
    let b;
    try { b = await getJSON(`data/builds/${encodeURIComponent(id)}.json`); }
    catch { root.innerHTML = '<p class="muted">ไม่พบ Build นี้</p>'; return; }
    ytId = esc(b.youtube);
    document.title = `${b.title} · Once Human Builds`;
    const s = b.set_effects_th || {};
    const sections = [['primary', 'อาวุธหลัก'], ['secondary', 'อาวุธรอง'], ['armor', 'ชุดเกราะ'], ['effects', 'สรุป Key Effect'],
      ['deviation', 'Deviation'], ['cradle', 'Cradle Override'], ['food', 'อาหาร / บัฟ']];
    if (b.low_hp_th) sections.push(['low-hp', 'เวอร์ชัน Low HP']);

    root.innerHTML = `
      <h1>${esc(b.title)}</h1>
      <p class="muted">จากคลิป <a href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener">${esc(b.source_title)}</a>
        โดย <a href="${esc(b.author_url)}" target="_blank" rel="noopener">${esc(b.author)}</a></p>
      <div class="tags">${(b.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      <div class="video"><iframe id="yt" src="https://www.youtube-nocookie.com/embed/${ytId}?enablejsapi=1" title="YouTube" allowfullscreen
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>
      <p class="summary">${esc(b.summary_th)}</p>
      <nav class="toc">
        ${sections.map(([sid, t]) => `<a href="#${sid}">${t}</a>`).join('')}
      </nav>
      <div id="primary">${section('1. อาวุธหลัก', weapon(b.primary), b.primary?.timestamp)}</div>
      <div id="secondary">${section('2. อาวุธรอง', weapon(b.secondary), b.secondary?.timestamp)}</div>
      <div id="armor">${section('3. ชุดเกราะ', armor(b), b.armor_timestamp)}</div>
      <div id="effects">${section('4. สรุป Key Effect และเอฟเฟกต์ชุด', `
        <h3>Key Effect</h3><p>${esc(s.key_effect)}</p>
        <h3>ชุดที่ใส่ทำอะไรได้</h3><ul class="bullets">${(s.set_bonus || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        ${s.playstyle ? `<p class="pill">${esc(s.playstyle)}</p>` : ''}`)}</div>
      <div id="deviation">${section('5. Deviation', itemList([b.deviation]), b.deviation?.timestamp)}</div>
      <div id="cradle">${section('6. Cradle Override', `${cradle(b.cradle)}<p>${esc(b.cradle?.desc_th)}</p>`, b.cradle?.timestamp)}</div>
      <div id="food">${section('7. อาหาร / บัฟ', `${itemList(b.food?.items)}<p>${esc(b.food?.desc_th)}</p>
        ${b.hides ? `<h3>หนังที่ใช้ทำชุด (Skin)</h3>${itemList(b.hides.items)} ${tsLink(b.hides.timestamp)}` : ''}`, b.food?.timestamp)}</div>
      ${b.low_hp_th ? `<div id="low-hp">${section('เวอร์ชัน Low HP', `<p>${esc(b.low_hp_th)}</p>`, b.low_hp_timestamp)}</div>` : ''}
      <p class="muted small">แหล่งที่มา: ${(b.sources || []).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`).join(' · ')}</p>`;

    floatNav(sections);

    // กดเวลาแล้วกระโดดไปยังช่วงนั้นในวิดีโอที่ฝังไว้
    root.addEventListener('click', (e) => {
      const a = e.target.closest('a.ts');
      if (!a) return;
      e.preventDefault();
      const f = document.getElementById('yt');
      f.src = `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&start=${a.dataset.t}`;
      f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  return { renderSidebar, renderIndex, renderBuild };
})();
