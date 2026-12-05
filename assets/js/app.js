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

  // Popup เพิ่ม Build: ส่งงานให้ tools/local_server.py ในเครื่อง (เปิดด้วย Add_Build_OHM.cmd) แล้วเซิร์ฟเวอร์ push ขึ้น GitHub เอง
  // ปุ่มแสดงเฉพาะเว็บที่เปิดจากเซิร์ฟเวอร์นั้น เว็บบน GitHub Pages ไม่มีปุ่ม
  const API = '/api';
  const CAN_ADD = ['127.0.0.1', 'localhost'].includes(location.hostname) && location.port === '8765';
  ['oh-gh-token', 'oh-last-issue'].forEach((k) => localStorage.removeItem(k)); // ล้าง token ของ popup รุ่นเก่า

  const videoId = (text) => {
    try {
      const u = new URL(text.trim());
      const host = u.hostname.replace(/^(www|m|music)\./, '');
      const id = host === 'youtu.be' ? u.pathname.split('/')[1]
        : host === 'youtube.com' ? (u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]) : '';
      return /^[\w-]{11}$/.test(id || '') ? id : '';
    } catch { return ''; }
  };

  async function api(path, options) {
    let r;
    try { r = await fetch(API + path, { cache: 'no-store', ...options }); }
    catch { throw new Error('ติดต่อเครื่องไม่ได้ เปิด Add_Build_OHM.cmd ก่อน'); }
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || `เซิร์ฟเวอร์ตอบกลับ ${r.status}`);
    return data;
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
        <p class="muted small">สร้างบนเครื่องนี้ ต้องเปิด Add_Build_OHM.cmd ค้างไว้จนเสร็จ ปิด popup ได้ ถ้า limit ของ Claude เต็มจะสลับไปใช้ Codex (ถ้ามี) เต็มทั้งคู่จะรอแล้วทำต่อเอง</p>
        <div class="add-progress" hidden><progress max="100" value="0" aria-label="ความคืบหน้า"></progress><b></b></div>
        <p class="add-status" role="status"></p>
        <div class="add-actions"><button type="button" class="btn ghost" data-cancel hidden>ยกเลิกงานนี้</button><button class="btn" data-send>สร้าง Build</button></div>
      </form>`;
    document.body.append(d);
    const form = d.querySelector('form');
    const status = d.querySelector('.add-status');
    const send = d.querySelector('[data-send]');
    const cancel = d.querySelector('[data-cancel]');
    let timer;

    const bar = d.querySelector('.add-progress');

    const show = (s) => {
      bar.hidden = s.state === 'idle';
      bar.classList.toggle('failed', s.state === 'error');
      bar.querySelector('progress').value = s.percent || 0;
      bar.querySelector('b').textContent = `${s.percent || 0}%`;
      send.disabled = ['running', 'waiting'].includes(s.state);
      cancel.hidden = s.state !== 'waiting';
      if (s.state === 'running') status.textContent = `${s.video}: ${s.message}...`;
      else if (s.state === 'waiting') status.textContent = `${s.video}: ${s.message}`;
      else if (s.state === 'done') status.innerHTML = `เสร็จแล้ว: <a href="build.html?id=${encodeURIComponent(s.id)}">เปิด Build</a> (เว็บบน GitHub อาจใช้เวลาอัปเดต 1-2 นาที)`;
      else if (s.state === 'error') status.textContent = `ไม่สำเร็จ: ${s.message}`;
    };
    async function poll() {
      clearTimeout(timer);
      try {
        const s = await api('/status');
        show(s);
        if (d.open && ['running', 'waiting'].includes(s.state)) timer = setTimeout(poll, 3000);
      } catch (e) {
        send.disabled = false;
        status.textContent = e.message;
      }
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const video = videoId(form.url.value);
      if (!video) { status.textContent = 'ลิงก์ YouTube ไม่ถูกต้อง'; form.url.focus(); return; }
      send.disabled = true;
      status.textContent = 'กำลังส่ง...';
      try {
        show(await api('/builds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ video, notes: form.notes.value.trim() }),
        }));
        form.reset();
        timer = setTimeout(poll, 1500);
      } catch (err) {
        send.disabled = false;
        status.textContent = err.message;
      }
    });
    cancel.addEventListener('click', async () => {
      try {
        await api('/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      } catch (err) { status.textContent = err.message; }
      clearTimeout(timer);
      timer = setTimeout(poll, 500);
    });
    d.querySelector('[data-close]').addEventListener('click', () => d.close());
    d.addEventListener('close', () => clearTimeout(timer));
    return () => { status.textContent = ''; d.showModal(); form.url.focus(); poll(); };
  }

  // เมนูซ้าย: ปุ่มเพิ่ม Build + รายการ Build ทั้งหมดเป็นเมนูย่อย (จอเล็กพับเก็บได้)
  async function renderSidebar() {
    const el = document.getElementById('sidebar');
    const current = new URLSearchParams(location.search).get('id');
    el.innerHTML = `
      <details>
        <summary>เมนู Build</summary>
        ${CAN_ADD ? '<button type="button" class="btn add">+ เพิ่ม Build</button>' : ''}
        <nav aria-label="รายการ Build">
          <a class="side-link" href="./"${current ? '' : ' aria-current="page"'}>คลัง Build</a>
          <ul class="side-sub"><li class="muted small">กำลังโหลด...</li></ul>
        </nav>
      </details>`;
    if (CAN_ADD) el.querySelector('.add').addEventListener('click', addDialog());
    const wide = matchMedia('(min-width: 901px)');
    const sync = () => { el.querySelector('details').open = wide.matches; };
    sync();
    wide.addEventListener('change', sync);
    const ul = el.querySelector('.side-sub');
    try {
      const ids = await getJSON('data/builds/index.json');
      const builds = await Promise.all(ids.map((id) => getJSON(`data/builds/${id}.json`)));
      ul.innerHTML = builds.map((b) => `
        <li><a class="side-link" title="${esc(b.title)}" href="build.html?id=${encodeURIComponent(b.id)}"${b.id === current ? ' aria-current="page"' : ''}><span class="clamp-2">${esc(b.title)}</span></a></li>`).join('');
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
      // สลับ grid / list และจำค่าไว้ในเครื่อง
      const btns = document.querySelectorAll('.view-toggle [data-view]');
      const setView = (v) => {
        list.className = v === 'list' ? 'list-view' : 'grid';
        btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
        try { localStorage.setItem('oh-view', v); } catch {}
      };
      let saved = 'grid';
      try { saved = localStorage.getItem('oh-view') || 'grid'; } catch {}
      setView(saved);
      btns.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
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
      for (const [id] of sections) if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 140) now = id;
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
    document.title = `${b.title} · NidSs - OHM`;
    // คลิปที่มีหลายบิลด์: variants แต่ละอันเขียนทับฟิลด์ของ build หลัก แล้วแสดงเป็นแท็บ
    const variants = b.variants || [];
    const merged = (i) => ({ ...b, ...(variants[i] || {}) });
    const sections = [['primary', 'อาวุธหลัก'], ['secondary', 'อาวุธรอง'], ['armor', 'ชุดเกราะ'], ['effects', 'สรุป Key Effect'],
      ['deviation', 'Deviation'], ['cradle', 'Cradle Override'], ['food', 'อาหาร / บัฟ']];
    if ([b, ...variants].some((v) => v.low_hp_th)) sections.push(['low-hp', 'เวอร์ชัน Low HP']);

    const tabs = variants.length < 2 ? '' : `
      <div class="variant-tabs" role="tablist" aria-label="บิลด์ในคลิปนี้">${variants.map((v, i) => `
        <button type="button" role="tab" id="vtab-${i}" aria-controls="variant-body" data-v="${i}">${esc(v.label)}</button>`).join('')}
      </div>`;

    root.innerHTML = `
      <h1>${esc(b.title)}</h1>
      <p class="muted">จากคลิป <a href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener">${esc(b.source_title)}</a>
        โดย <a href="${esc(b.author_url)}" target="_blank" rel="noopener">${esc(b.author)}</a></p>
      <div class="tags">${(b.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      <div class="video"><iframe id="yt" src="https://www.youtube-nocookie.com/embed/${ytId}?enablejsapi=1" title="YouTube" allowfullscreen
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>
      ${tabs}
      <div id="variant-body"${tabs ? ' role="tabpanel"' : ''}></div>`;

    const body = document.getElementById('variant-body');
    const show = (i) => {
      const v = merged(i);
      body.innerHTML = bodyHTML(v, sections.filter(([sid]) => sid !== 'low-hp' || v.low_hp_th));
      root.querySelectorAll('.variant-tabs [role=tab]').forEach((t) => {
        const on = Number(t.dataset.v) === i;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      if (tabs) body.setAttribute('aria-labelledby', `vtab-${i}`);
    };
    const params = new URLSearchParams(location.search);
    const start = Math.min(Math.max(parseInt(params.get('v'), 10) || 0, 0), Math.max(variants.length - 1, 0));
    show(start);
    root.querySelector('.variant-tabs')?.addEventListener('click', (e) => {
      const t = e.target.closest('[role=tab]');
      if (!t) return;
      const i = Number(t.dataset.v);
      show(i);
      params.set('v', i);
      history.replaceState(null, '', `?${params}`);
    });
    root.querySelector('.variant-tabs')?.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const list = [...root.querySelectorAll('.variant-tabs [role=tab]')];
      const cur = list.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      const next = list[(cur + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length];
      next.focus();
      next.click();
    });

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

  // เนื้อหาของ build (หรือของแท็บที่เลือก)
  function bodyHTML(b, sections) {
    const s = b.set_effects_th || {};
    return `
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
  }

  return { renderSidebar, renderIndex, renderBuild };
})();
