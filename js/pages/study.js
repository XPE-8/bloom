/* ==========================================================================
   Bloom 2027 — Study Space (100% User-Defined!)
   Subjects · YouTube & Spotify Playlists · Assignments/Work · Revision Notes
   + Built-in Subject Study Timer linked to Focus & XP
   ========================================================================== */
(function () {
  const { dateKey, parseKey, uid, escapeHTML } = window.BloomData;

  let activeSubjectId = 'all'; // 'all' | subjectId
  let workFilter = 'all'; // all | todo | done
  let workSearch = '';
  let activePlayerId = null;
  let timerMins = 45;
  let remainingSec = 45 * 60;
  let timerRunning = false;
  let timerInt = null;

  const TYPE_COLORS = {
    Chapter: '#4c6f60',
    Lecture: '#4b80b8',
    Assignment: '#cf7d5c',
    Revision: '#8a72c4',
    'Mock Test': '#b2527c',
    Project: '#c88d32'
  };

  function openBulkModal() {
    const st = ensureStudy();
    App.openModal({
      title: 'Bulk add chapters / syllabus list',
      bodyHTML: `
        <p class="muted" style="margin:0;font-size:12.5px;">Paste a full chapter list — one chapter per line. Tick them off as you finish throughout 2027!</p>
        <div class="form-row">
          <div class="field">
            <label>Subject</label>
            <select class="select" id="st-bk-sub">
              <option value="">General</option>
              ${st.subjects.map((s) => `<option value="${s.id}" ${activeSubjectId === s.id ? 'selected' : ''}>${escapeHTML(s.icon)} ${escapeHTML(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>Type</label>
            <select class="select" id="st-bk-type">${WORK_TYPES.map((w) => `<option>${w}</option>`).join('')}</select>
          </div>
        </div>
        <div class="field">
          <label>Chapters / items (one per line)</label>
          <textarea class="textarea" id="st-bk-lines" style="min-height:170px;" placeholder="Chapter 1: Foundations&#10;Chapter 2: Kinematics&#10;Chapter 3: Laws of Motion&#10;Chapter 4: Work & Energy"></textarea>
        </div>
      `,
      footerHTML: `<button class="btn btn-glass" id="st-bk-cancel">Cancel</button><button class="btn btn-primary" id="st-bk-save">Add all chapters</button>`,
      onMount: (b, f) => {
        f.querySelector('#st-bk-cancel').addEventListener('click', () => App.closeModal());
        f.querySelector('#st-bk-save').addEventListener('click', () => {
          const lines = b.querySelector('#st-bk-lines').value.split('\n').map((l) => l.trim()).filter(Boolean);
          if (!lines.length) return App.toast('Paste at least one chapter');
          const subjectId = b.querySelector('#st-bk-sub').value || '';
          const type = b.querySelector('#st-bk-type').value;
          lines.forEach((text) => {
            st.tasks.push({ id: uid('sw'), text, subjectId, type, dueDate: '', done: false, doneDate: '' });
          });
          AudioFX.sfx.celebrate();
          App.save(); App.closeModal(); App.renderPage();
          App.toast(`Added ${lines.length} chapter${lines.length === 1 ? '' : 's'} to your syllabus!`);
        });
      }
    });
  }

  const SUBJ_COLORS = ['#dceae2', '#fae2d2', '#e6def7', '#d8eaf9', '#f6dbe5', '#faeac1'];
  const WORK_TYPES = ['Chapter', 'Lecture', 'Assignment', 'Revision', 'Mock Test', 'Project'];

  function ensureStudy() {
    if (!App.state.study) {
      App.state.study = { subjects: [], playlists: [], tasks: [], sessions: [], notes: {} };
    }
    const st = App.state.study;
    if (!st.subjects) st.subjects = [];
    if (!st.playlists) st.playlists = [];
    if (!st.tasks) st.tasks = [];
    if (!st.sessions) st.sessions = [];
    if (!st.notes) st.notes = {};
    return st;
  }

  function toEmbedInfo(raw) {
    const s = (raw || '').trim();
    if (!s) return null;
    // YouTube playlist or video
    const ytList = s.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    const ytVid = s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/i);
    if (ytList && /youtube\.com|youtu\.be/i.test(s)) {
      return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/videoseries?list=${ytList[1]}` };
    }
    if (ytVid) {
      return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${ytVid[1]}` };
    }
    // Spotify playlist / album / track / episode
    const spUri = s.match(/^spotify:(track|album|playlist|episode|show):([a-zA-Z0-9]+)/);
    if (spUri) {
      return { kind: 'spotify', src: `https://open.spotify.com/embed/${spUri[1]}/${spUri[2]}?utm_source=generator&theme=0` };
    }
    const spUrl = s.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/i);
    if (spUrl) {
      return { kind: 'spotify', src: `https://open.spotify.com/embed/${spUrl[1]}/${spUrl[2]}?utm_source=generator&theme=0` };
    }
    return null;
  }

  function daysUntil(k) {
    if (!k) return null;
    const t = new Date(); t.setHours(0, 0, 0, 0);
    return Math.ceil((parseKey(k) - t) / 86400000);
  }

  function fmtClock(sec) {
    return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  }

  function openSubjectModal(existing = null) {
    let color = existing ? (existing.color || SUBJ_COLORS[0]) : SUBJ_COLORS[0];
    App.openModal({
      title: existing ? 'Edit subject' : 'Add subject',
      bodyHTML: `
        <div class="form-row">
          <div class="field"><label>Subject name</label><input class="input" id="st-s-name" value="${existing ? escapeHTML(existing.name) : ''}" placeholder="e.g. Mathematics, Physics, Coding" /></div>
          <div class="field"><label>Emoji icon</label><input class="input" id="st-s-icon" value="${existing ? escapeHTML(existing.icon || '📘') : '📘'}" maxlength="4" /></div>
        </div>
        <div class="form-row">
          <div class="field"><label>Target / exam date (optional)</label><input class="input" type="date" id="st-s-due" value="${existing ? (existing.examDate || '') : ''}" /></div>
          <div class="field"><label>Target study hours</label><input class="input" type="number" min="1" id="st-s-hrs" value="${existing ? (existing.goalHours || 20) : 20}" /></div>
        </div>
        <div class="field"><label>Pastel colour</label><div class="swatch-row">${SUBJ_COLORS.map((c) => `<button type="button" class="swatch-dot ${color === c ? 'active' : ''}" data-sscol="${c}" style="background:${c};"></button>`).join('')}</div></div>
      `,
      footerHTML: `
        ${existing ? `<button class="btn btn-danger" id="st-s-del" style="margin-right:auto;">Delete</button>` : ''}
        <button class="btn btn-glass" id="st-s-cancel">Cancel</button>
        <button class="btn btn-primary" id="st-s-save">${existing ? 'Save' : 'Add subject'}</button>
      `,
      onMount: (b, f) => {
        b.querySelectorAll('[data-sscol]').forEach((sw) => sw.addEventListener('click', () => {
          b.querySelectorAll('[data-sscol]').forEach((x) => x.classList.remove('active'));
          sw.classList.add('active');
          color = sw.dataset.sscol;
        }));
        f.querySelector('#st-s-cancel').addEventListener('click', () => App.closeModal());
        const del = f.querySelector('#st-s-del');
        if (del) del.addEventListener('click', () => {
          const st = ensureStudy();
          st.subjects = st.subjects.filter((x) => x.id !== existing.id);
          if (activeSubjectId === existing.id) activeSubjectId = 'all';
          App.save(); App.closeModal(); App.renderPage();
        });
        f.querySelector('#st-s-save').addEventListener('click', () => {
          const name = b.querySelector('#st-s-name').value.trim();
          if (!name) return App.toast('Enter a subject name');
          const st = ensureStudy();
          const data = {
            name,
            icon: b.querySelector('#st-s-icon').value.trim() || '📘',
            examDate: b.querySelector('#st-s-due').value,
            goalHours: Math.max(1, Number(b.querySelector('#st-s-hrs').value) || 20),
            color
          };
          if (existing) Object.assign(existing, data);
          else {
            const ns = { id: uid('sub'), ...data };
            st.subjects.push(ns);
            activeSubjectId = ns.id;
          }
          AudioFX.sfx.tick(1);
          App.save(); App.closeModal(); App.renderPage();
        });
      }
    });
  }

  function openPlaylistModal() {
    const st = ensureStudy();
    App.openModal({
      title: 'Add study playlist or video',
      bodyHTML: `
        <div class="field"><label>Title</label><input class="input" id="st-p-title" placeholder="e.g. Organic Chemistry One-Shot / Lo-fi Beats" /></div>
        <div class="field"><label>YouTube or Spotify link</label><input class="input" id="st-p-url" placeholder="https://youtube.com/playlist?list=... or https://open.spotify.com/playlist/..." /></div>
        <div class="field">
          <label>Subject (optional)</label>
          <select class="select" id="st-p-sub">
            <option value="">General study</option>
            ${st.subjects.map((s) => `<option value="${s.id}" ${activeSubjectId === s.id ? 'selected' : ''}>${escapeHTML(s.icon)} ${escapeHTML(s.name)}</option>`).join('')}
          </select>
        </div>
      `,
      footerHTML: `<button class="btn btn-glass" id="st-p-cancel">Cancel</button><button class="btn btn-primary" id="st-p-save">Add playlist</button>`,
      onMount: (b, f) => {
        f.querySelector('#st-p-cancel').addEventListener('click', () => App.closeModal());
        f.querySelector('#st-p-save').addEventListener('click', () => {
          const title = b.querySelector('#st-p-title').value.trim();
          const url = b.querySelector('#st-p-url').value.trim();
          const info = toEmbedInfo(url);
          if (!title || !info) return App.toast('Enter a title and valid YouTube or Spotify link');
          const np = { id: uid('pl'), title, url, kind: info.kind, subjectId: b.querySelector('#st-p-sub').value || '' };
          st.playlists.unshift(np);
          activePlayerId = np.id;
          AudioFX.sfx.tick(2);
          App.save(); App.closeModal(); App.renderPage();
        });
      }
    });
  }

  function finishStudyTimer() {
    clearInterval(timerInt);
    timerRunning = false;
    const st = ensureStudy();
    const subjId = activeSubjectId !== 'all' ? activeSubjectId : (st.subjects[0] ? st.subjects[0].id : '');
    const subj = st.subjects.find((s) => s.id === subjId);
    const dk = App.selectedDate || dateKey();
    st.sessions.unshift({ id: uid('ss'), date: dk, subjectId: subjId, minutes: timerMins });
    if (!App.state.focusSessions) App.state.focusSessions = [];
    App.state.focusSessions.unshift({ id: uid('f'), date: dk, minutes: timerMins, tag: subj ? subj.name : 'Study' });
    AudioFX.sfx.timerDone();
    Effects.burstConfetti();
    App.addXP(timerMins, null, 'Study');
    if (App.rewardPet) App.rewardPet(`Studied ${timerMins}m${subj ? ' of ' + subj.name : ''}`, { growth: 6, bond: 6 });
    remainingSec = timerMins * 60;
    App.save();
    if (App.activePage === 'study') App.renderPage();
    App.toast(`Logged ${timerMins}m study session!`);
  }

  function render(container) {
    const st = ensureStudy();
    const sceneKey = Scene.getActiveSceneKey(App.state.settings.scene);
    const dark = Scene.SCENES[sceneKey].darkText;
    const activeSubj = activeSubjectId !== 'all' ? st.subjects.find((s) => s.id === activeSubjectId) : null;

    const totalMins = st.sessions.reduce((a, b) => a + (b.minutes || 0), 0);
    const visiblePlaylists = st.playlists.filter((p) => activeSubjectId === 'all' || p.subjectId === activeSubjectId || !p.subjectId);
    const playing = st.playlists.find((p) => p.id === activePlayerId) || null;
    const embed = playing ? toEmbedInfo(playing.url) : null;

    const allForSubj = st.tasks.filter((t) => activeSubjectId === 'all' || t.subjectId === activeSubjectId);
    const doneForSubj = allForSubj.filter((t) => t.done).length;
    const sylPct = allForSubj.length ? Math.round((doneForSubj / allForSubj.length) * 100) : 0;

    const visibleTasks = allForSubj.filter((t) => {
      if (workFilter === 'todo' && t.done) return false;
      if (workFilter === 'done' && !t.done) return false;
      if (workSearch && !(t.text || '').toLowerCase().includes(workSearch.toLowerCase())) return false;
      return true;
    }).sort((a, b) => Number(a.done) - Number(b.done) || (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));

    // Group neatly by subject when viewing All subjects!
    const groupedTasks = (() => {
      const groups = new Map();
      visibleTasks.forEach((t) => {
        const key = t.subjectId || '__gen';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(t);
      });
      return Array.from(groups.entries());
    })();

    const subjMins = (id) => st.sessions.filter((s) => s.subjectId === id).reduce((a, b) => a + (b.minutes || 0), 0);
    const subjTaskStats = (id) => {
      const list = st.tasks.filter((t) => t.subjectId === id);
      return { done: list.filter((t) => t.done).length, total: list.length };
    };

    container.innerHTML = `
      <div class="page-stack">
        <section class="page-hero-mini reveal ${dark ? 'dark-sky' : ''}">
          ${Scene.renderMountainSVG({ sceneKey, mini: true, showClimber: false, uid: 'study' })}
          <div class="page-hero-mini-content">
            <div class="eyebrow">LEARNING & WORKSPACE</div>
            <h1 class="page-title">${activeSubj ? `${escapeHTML(activeSubj.icon)} ${escapeHTML(activeSubj.name)}` : 'Study Space'}</h1>
          </div>
          <div class="hero-stat-kpi">
            <div class="dot-num">${(totalMins / 60).toFixed(1)}h</div>
            <div class="kpi-sub">${st.subjects.length} subject${st.subjects.length === 1 ? '' : 's'} · ${st.tasks.filter((t) => t.done).length}/${st.tasks.length} done</div>
          </div>
        </section>

        <!-- Subjects Ribbon -->
        <section class="glass-card reveal reveal-1" style="padding:16px 20px;">
          <div class="section-header" style="margin-bottom:10px;">
            <div>
              <h2 class="section-title">Subjects</h2>
              <div class="section-sub">Filter playlists, assignments, timer & revision notes by subject</div>
            </div>
            <button class="btn btn-primary btn-sm" id="st-add-sub">${icon('plus')} Add subject</button>
          </div>

          ${st.subjects.length ? `
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:10px;">
              <button class="glass-sub" data-st-sel="all" style="padding:12px 14px;text-align:left;cursor:pointer;border-color:${activeSubjectId === 'all' ? 'var(--accent)' : ''};background:${activeSubjectId === 'all' ? 'var(--accent-soft)' : ''};">
                <div style="font-size:13.5px;font-weight:800;">All subjects</div>
                <div class="muted" style="font-size:11.5px;margin-top:3px;">${st.tasks.filter((t) => !t.done).length} pending · ${st.playlists.length} playlists</div>
              </button>
              ${st.subjects.map((sub) => {
                const mins = subjMins(sub.id);
                const hrs = mins / 60;
                const pct = Math.min(100, Math.round((hrs / Math.max(1, sub.goalHours || 20)) * 100));
                const ts = subjTaskStats(sub.id);
                const du = daysUntil(sub.examDate);
                return `
                  <div class="glass-sub" data-st-sel="${sub.id}" style="padding:12px 14px;cursor:pointer;border-color:${activeSubjectId === sub.id ? 'var(--accent)' : ''};background:${activeSubjectId === sub.id ? 'var(--accent-soft)' : (dark ? '' : sub.color || '')};">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <span style="font-size:13.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHTML(sub.icon)} ${escapeHTML(sub.name)}</span>
                      <button class="icon-btn" style="width:22px;height:22px;" data-st-sedit="${sub.id}" title="Edit subject">${icon('edit')}</button>
                    </div>
                    <div class="muted" style="font-size:11px;margin:4px 0 6px;">${hrs.toFixed(1)}/${sub.goalHours || 20}h · ${ts.done}/${ts.total} work${du !== null && du >= 0 ? ` · ${du}d left` : ''}</div>
                    <div class="goal-bar-track" style="height:5px;"><div class="goal-bar-fill" style="width:${pct}%;background:var(--accent-grad);"></div></div>
                  </div>`;
              }).join('')}
            </div>
          ` : `
            <div class="muted" style="font-size:13px;padding:8px 0;">No subjects yet — add your subjects (e.g. Math, Coding, Biology) to organize playlists & work.</div>
          `}
        </section>

        <!-- Embedded Playlist Player & Study Timer -->
        <div class="today-grid reveal reveal-2">
          <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;">
            <div class="section-header" style="margin-bottom:0;">
              <div>
                <h2 class="section-title">Study playlists</h2>
                <div class="section-sub">Embed YouTube lectures/playlists or Spotify focus music</div>
              </div>
              <button class="btn btn-primary btn-xs" id="st-add-pl">${icon('plus')} Add link</button>
            </div>

            ${embed ? `
              <div style="border-radius:16px;overflow:hidden;border:1px solid var(--glass-border);background:#121212;">
                <iframe src="${embed.src}" width="100%" height="${embed.kind === 'youtube' ? 280 : 152}" frameborder="0" allowfullscreen allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="${escapeHTML(playing.title)}"></iframe>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
                <strong>${escapeHTML(playing.title)}</strong>
                <button class="btn btn-glass btn-xs" id="st-close-pl">Close player</button>
              </div>
            ` : ''}

            <div style="display:flex;flex-direction:column;gap:7px;">
              ${visiblePlaylists.map((p) => {
                const sub = st.subjects.find((x) => x.id === p.subjectId);
                return `
                  <div class="tx-row" style="padding:9px 12px;">
                    <span class="tx-icon">${p.kind === 'youtube' ? '▶️' : '🎧'}</span>
                    <div class="tx-info">
                      <div class="tx-title">${escapeHTML(p.title)}</div>
                      <div class="tx-meta">${p.kind === 'youtube' ? 'YouTube' : 'Spotify'}${sub ? ` · ${escapeHTML(sub.name)}` : ''}</div>
                    </div>
                    <button class="btn ${activePlayerId === p.id ? 'btn-soft' : 'btn-primary'} btn-xs" data-st-play="${p.id}">${activePlayerId === p.id ? 'Playing' : 'Play'}</button>
                    <button class="icon-btn" style="width:26px;height:26px;" data-st-pdel="${p.id}">${icon('trash')}</button>
                  </div>`;
              }).join('') || `<div class="muted" style="font-size:12.5px;padding:12px 0;">Paste any YouTube playlist/lecture or Spotify playlist link to study right here.</div>`}
            </div>
          </section>

          <!-- Subject Study Timer -->
          <section class="glass-card" style="display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center;">
            <div class="section-header" style="width:100%;margin-bottom:0;text-align:left;">
              <div>
                <h2 class="section-title">Study timer</h2>
                <div class="section-sub">Logs straight to ${activeSubj ? escapeHTML(activeSubj.name) : 'selected subject'}</div>
              </div>
            </div>
            <div class="pill-tabs">
              ${[25, 45, 60, 90].map((m) => `<button class="pill-tab ${timerMins === m ? 'active' : ''}" data-st-tm="${m}">${m}m</button>`).join('')}
            </div>
            <div class="dot-num" id="st-clock" style="font-size:58px;line-height:1;padding:14px 0;color:var(--text-primary);">${fmtClock(remainingSec)}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              <button class="btn btn-primary btn-sm" id="st-timer-toggle">${timerRunning ? 'Pause' : 'Start'}</button>
              <button class="btn btn-glass btn-sm" id="st-timer-reset">Reset</button>
              <button class="btn btn-soft btn-sm" id="st-timer-log">Log ${timerMins}m</button>
            </div>
          </section>
        </div>

        <!-- Long-Term Syllabus / Chapters & Assignments Tracker -->
        <section class="glass-card reveal reveal-3">
          <div class="section-header" style="margin-bottom:10px;">
            <div>
              <h2 class="section-title">Syllabus & chapter tracker</h2>
              <div class="section-sub">${doneForSubj} of ${allForSubj.length} completed (${sylPct}%) · tick chapters as you finish</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <button class="btn btn-soft btn-xs" id="st-bulk-btn">${icon('plus')} Bulk add chapters</button>
              ${doneForSubj > 0 ? `<button class="btn btn-glass btn-xs" id="st-clear-done">Clear done</button>` : ''}
              <div class="pill-tabs">
                ${[['all', 'All'], ['todo', 'Remaining'], ['done', 'Completed']].map(([k, l]) =>
                  `<button class="pill-tab ${workFilter === k ? 'active' : ''}" data-st-wf="${k}">${l}</button>`
                ).join('')}
              </div>
            </div>
          </div>

          <!-- Overall Syllabus Progress Bar -->
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
            <div class="goal-bar-track" style="flex:1;height:9px;">
              <div class="goal-bar-fill" style="width:${sylPct}%;background:var(--accent-grad);"></div>
            </div>
            <span class="dot-num" style="font-size:18px;color:var(--accent);min-width:44px;text-align:right;">${sylPct}%</span>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            <input class="input" id="st-w-search" value="${escapeHTML(workSearch)}" placeholder="Search chapters or assignments..." style="flex:1;min-width:180px;padding:8px 12px;font-size:12.5px;" />
          </div>

          <form id="st-work-form" style="display:grid;grid-template-columns:1.6fr 0.9fr 0.8fr 0.85fr auto;gap:8px;margin-bottom:16px;">
            <input class="input" id="st-w-title" placeholder="Add chapter, lecture, homework, or mock test..." />
            <select class="select" id="st-w-sub">
              <option value="">General</option>
              ${st.subjects.map((s) => `<option value="${s.id}" ${activeSubjectId === s.id ? 'selected' : ''}>${escapeHTML(s.name)}</option>`).join('')}
            </select>
            <select class="select" id="st-w-type">${WORK_TYPES.map((w) => `<option>${w}</option>`).join('')}</select>
            <input class="input" type="date" id="st-w-due" />
            <button class="btn btn-primary btn-sm" type="submit">${icon('plus')} Add</button>
          </form>

          ${groupedTasks.length ? groupedTasks.map(([gKey, rows]) => {
            const sub = gKey === '__gen' ? null : st.subjects.find((x) => x.id === gKey);
            const gAll = allForSubj.filter((t) => (t.subjectId || '__gen') === gKey);
            const gDone = gAll.filter((t) => t.done).length;
            const gPct = gAll.length ? Math.round((gDone / gAll.length) * 100) : 0;
            return `
              <div style="margin-bottom:16px;">
                <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 4px 8px;border-bottom:1px solid var(--glass-border-subtle);margin-bottom:8px;">
                  <span style="font-size:13px;font-weight:800;color:var(--text-primary);">${sub ? `${escapeHTML(sub.icon)} ${escapeHTML(sub.name)}` : 'General Syllabus'}</span>
                  <span class="muted" style="font-size:11.5px;font-weight:700;">${gDone}/${gAll.length} done · ${gPct}%</span>
                </div>
                <div class="todo-list" style="gap:7px;">
                  ${rows.map((t) => {
                    const tc = TYPE_COLORS[t.type] || '#4c6f60';
                    return `
                      <div class="todo-item ${t.done ? 'done' : ''}" style="border-left:3.5px solid ${t.done ? '#3c8f6e' : tc};background:${t.done ? 'rgba(60,143,110,0.08)' : 'var(--glass-bg-soft)'};opacity:${t.done ? '0.88' : '1'};padding:11px 14px;">
                        <button class="todo-checkbox" data-st-wtog="${t.id}" style="${t.done ? 'background:#3c8f6e;border-color:#3c8f6e;color:#fff;' : ''}" aria-label="Mark completed">${icon('check')}</button>
                        <div class="todo-text-col">
                          <div class="todo-text" style="font-size:13.5px;${t.done ? 'text-decoration:line-through;color:var(--text-secondary);' : ''}">${escapeHTML(t.text)}</div>
                          <div class="todo-tags" style="margin-top:4px;">
                            <span class="tiny-tag" style="background:${tc}1a;color:${tc};">${escapeHTML(t.type || 'Chapter')}</span>
                            ${t.dueDate ? `<span class="muted" style="font-size:10.5px;">Due ${t.dueDate}</span>` : ''}
                            ${t.done ? `<span style="font-size:10px;font-weight:800;color:#3c8f6e;padding:2px 8px;border-radius:99px;background:rgba(60,143,110,0.14);">COMPLETED${t.doneDate ? ` · ${t.doneDate}` : ''}</span>` : ''}
                          </div>
                        </div>
                        <button class="icon-btn" style="width:28px;height:28px;" data-st-wdel="${t.id}" title="Remove">${icon('trash')}</button>
                      </div>`;
                  }).join('')}
                </div>
              </div>`;
          }).join('') : `<div class="empty-state" style="padding:26px 12px;"><div class="empty-state-icon">📖</div><h3 class="empty-state-title">Build your chapter checklist</h3><p class="empty-state-desc">Add chapters one by one or click <strong>Bulk add chapters</strong> to paste your entire syllabus at once.</p></div>`}
        </section>

        <!-- Subject Quick Revision Notes -->
        <section class="glass-card reveal reveal-4">
          <div class="section-header" style="margin-bottom:8px;">
            <div>
              <h2 class="section-title">Revision notes${activeSubj ? ` · ${escapeHTML(activeSubj.name)}` : ''}</h2>
              <div class="section-sub">Formulas, key concepts & quick summaries — auto-saved</div>
            </div>
          </div>
          <textarea class="textarea" id="st-notes-inp" style="min-height:110px;" placeholder="Key formulas, links, or doubts to revise...">${escapeHTML(st.notes[activeSubjectId] || '')}</textarea>
        </section>
      </div>
    `;

    // Make work form responsive on narrow screens cleanly
    if (window.innerWidth <= 820) {
      const wf = container.querySelector('#st-work-form');
      if (wf) wf.style.gridTemplateColumns = '1fr';
    }

    // Subject selectors & CRUD
    container.querySelector('#st-add-sub').addEventListener('click', () => openSubjectModal(null));
    container.querySelectorAll('[data-st-sel]').forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('[data-st-sedit]')) return;
      activeSubjectId = el.dataset.stSel;
      render(container);
    }));
    container.querySelectorAll('[data-st-sedit]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const s = st.subjects.find((x) => x.id === b.dataset.stSedit);
      if (s) openSubjectModal(s);
    }));

    // Playlists
    container.querySelector('#st-add-pl').addEventListener('click', openPlaylistModal);
    container.querySelectorAll('[data-st-play]').forEach((b) => b.addEventListener('click', () => {
      activePlayerId = b.dataset.stPlay; render(container);
    }));
    const cp = container.querySelector('#st-close-pl');
    if (cp) cp.addEventListener('click', () => { activePlayerId = null; render(container); });
    container.querySelectorAll('[data-st-pdel]').forEach((b) => b.addEventListener('click', () => {
      st.playlists = st.playlists.filter((x) => x.id !== b.dataset.stPdel);
      if (activePlayerId === b.dataset.stPdel) activePlayerId = null;
      App.save(); render(container);
    }));

    // Timer
    container.querySelectorAll('[data-st-tm]').forEach((b) => b.addEventListener('click', () => {
      clearInterval(timerInt); timerRunning = false;
      timerMins = Number(b.dataset.stTm);
      remainingSec = timerMins * 60;
      render(container);
    }));
    container.querySelector('#st-timer-toggle').addEventListener('click', () => {
      if (timerRunning) { clearInterval(timerInt); timerRunning = false; }
      else {
        timerRunning = true;
        if (window.Pet3D) Pet3D.react('focus');
        timerInt = setInterval(() => {
          remainingSec--;
          const clk = document.getElementById('st-clock');
          if (clk) clk.textContent = fmtClock(remainingSec);
          if (remainingSec <= 0) finishStudyTimer();
        }, 1000);
      }
      render(container);
    });
    container.querySelector('#st-timer-reset').addEventListener('click', () => {
      clearInterval(timerInt); timerRunning = false;
      remainingSec = timerMins * 60; render(container);
    });
    container.querySelector('#st-timer-log').addEventListener('click', finishStudyTimer);

    // Work / Assignments + Bulk Syllabus + Search + Completion Stamp
    container.querySelector('#st-bulk-btn').addEventListener('click', openBulkModal);
    const clrDone = container.querySelector('#st-clear-done');
    if (clrDone) clrDone.addEventListener('click', () => {
      if (!confirm('Remove all completed chapters/items from this view?')) return;
      st.tasks = st.tasks.filter((t) => !(t.done && (activeSubjectId === 'all' || t.subjectId === activeSubjectId)));
      App.save(); render(container);
    });
    container.querySelector('#st-w-search').addEventListener('input', (e) => {
      workSearch = e.target.value; render(container);
      const el = container.querySelector('#st-w-search');
      if (el) { el.focus(); el.setSelectionRange(workSearch.length, workSearch.length); }
    });
    container.querySelectorAll('[data-st-wf]').forEach((b) => b.addEventListener('click', () => { workFilter = b.dataset.stWf; render(container); }));
    container.querySelector('#st-work-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const text = container.querySelector('#st-w-title').value.trim();
      if (!text) return;
      st.tasks.push({
        id: uid('sw'),
        text,
        subjectId: container.querySelector('#st-w-sub').value || '',
        type: container.querySelector('#st-w-type').value,
        dueDate: container.querySelector('#st-w-due').value,
        done: false,
        doneDate: ''
      });
      AudioFX.sfx.click();
      App.save(); render(container);
    });
    container.querySelectorAll('[data-st-wtog]').forEach((b) => b.addEventListener('click', () => {
      const t = st.tasks.find((x) => x.id === b.dataset.stWtog);
      if (!t) return;
      t.done = !t.done;
      t.doneDate = t.done ? dateKey() : '';
      if (t.done) {
        const subjAll = st.tasks.filter((x) => x.subjectId === t.subjectId);
        const subjDone = subjAll.filter((x) => x.done).length;
        const allDone = subjAll.length >= 2 && subjAll.every((x) => x.done);
        AudioFX.sfx.tick(2);
        App.addXP(15, b, 'Completed!');
        if (window.Pet3D) Pet3D.react('happy');
        if (allDone) {
          AudioFX.sfx.celebrate();
          Effects.burstConfetti();
        }
        App.save(); render(container);
        if (window.Rewards) {
          Rewards.showTaskCheckup({
            title: t.text,
            kind: 'CHAPTER COMPLETE',
            xp: 15,
            coins: 10,
            doneCount: subjDone,
            totalCount: subjAll.length,
            isAllDone: allDone
          });
        }
        return;
      } else {
        AudioFX.sfx.untick();
      }
      App.save(); render(container);
    }));
    container.querySelectorAll('[data-st-wdel]').forEach((b) => b.addEventListener('click', () => {
      st.tasks = st.tasks.filter((x) => x.id !== b.dataset.stWdel);
      App.save(); render(container);
    }));

    // Revision Notes
    container.querySelector('#st-notes-inp').addEventListener('input', (e) => {
      st.notes[activeSubjectId] = e.target.value;
      App.save();
    });
  }

  App.registerPage('study', { render });
})();
