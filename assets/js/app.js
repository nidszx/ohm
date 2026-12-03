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

  // เมนูซ้าย: ปุ่มเพิ่ม Build + รายการ Build ทั้งหมดเป็นเมนูย่อย (จอเล็กพับเก็บได้)
  const ADD_URL = 'https://github.com/nidszx/ohm/issues/new?template=new-build.yml';
  async function renderSidebar() {
    const el = document.getElementById('sidebar');
    const current = new URLSearchParams(location.search).get('id');
    el.innerHTML = `
      <details>
        <summary>เมนู Build</summary>
        <a class="btn add" href="${ADD_URL}" target="_blank" rel="noopener">+ เพิ่ม Build</a>
        <nav aria-label="รายการ Build">
          <a class="side-link" href="./"${current ? '' : ' aria-current="page"'}>คลัง Build</a>
          <ul class="side-sub"><li class="muted small">กำลังโหลด...</li></ul>
        </nav>
      </details>`;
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

    root.innerHTML = `
      <h1>${esc(b.title)}</h1>
      <p class="muted">จากคลิป <a href="https://www.youtube.com/watch?v=${ytId}" target="_blank" rel="noopener">${esc(b.source_title)}</a>
        โดย <a href="${esc(b.author_url)}" target="_blank" rel="noopener">${esc(b.author)}</a></p>
      <div class="tags">${(b.tags || []).map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      <div class="video"><iframe id="yt" src="https://www.youtube-nocookie.com/embed/${ytId}?enablejsapi=1" title="YouTube" allowfullscreen
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"></iframe></div>
      <p class="summary">${esc(b.summary_th)}</p>
      <nav class="toc">
        <a href="#primary">อาวุธหลัก</a><a href="#secondary">อาวุธรอง</a><a href="#armor">ชุดเกราะ</a>
        <a href="#effects">สรุป Key Effect</a><a href="#deviation">Deviation</a><a href="#cradle">Cradle Override</a><a href="#food">อาหาร / บัฟ</a>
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
      ${b.low_hp_th ? section('เวอร์ชัน Low HP', `<p>${esc(b.low_hp_th)}</p>`, b.low_hp_timestamp) : ''}
      <p class="muted small">แหล่งที่มา: ${(b.sources || []).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`).join(' · ')}</p>`;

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
