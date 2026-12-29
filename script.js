/* ==========================================================
   NOGGB 个人主页 · 脚本
   1) GITHUB_USER / EMAIL 在下面改
   2) 页面文字都在 index.html 里，直接改
   ========================================================== */
const GITHUB_USER = "WhiteBirdReed";   // ← 你的 GitHub 用户名
const EMAIL = "you@example.com";       // ← 换成你的邮箱（关于我那一屏的「复制」按钮）

(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');

  const $ = (id) => document.getElementById(id);
  const panels = [...document.querySelectorAll('.panel')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover)').matches;

  /* ---------- 提示条 ---------- */
  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2000);
  }

  /* ---------- 主题切换（记住选择） ---------- */
  const THEME_KEY = 'noggb-theme';
  function applyTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    const btn = $('theme-toggle');
    if (btn) btn.setAttribute('aria-label', t === 'light' ? '切换到深色主题' : '切换到浅色主题');
  }
  function toggleTheme() {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    toast(next === 'light' ? '已切换到浅色' : '已切换到深色');
  }
  applyTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
  const themeBtn = $('theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

  /* ---------- 标题拆字，逐个弹入 ---------- */
  document.querySelectorAll('[data-split]').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      s.style.setProperty('--i', i);
      el.appendChild(s);
    });
  });

  /* ---------- 右侧圆点导航 ---------- */
  const dots = $('dots');
  panels.forEach((p, i) => {
    const a = document.createElement('a');
    a.className = 'dot';
    a.href = '#' + p.id;
    a.setAttribute('aria-label', p.dataset.label || ('第 ' + (i + 1) + ' 屏'));
    const label = document.createElement('span');
    label.className = 'dot-label';
    label.textContent = p.dataset.label || '';
    const dot = document.createElement('i');
    a.append(label, dot);
    dots.appendChild(a);
  });
  const dotEls = [...dots.children];

  /* ---------- 进入视口 → 进场动画 + 数字滚动 ---------- */
  function runCounters(scope) {
    scope.querySelectorAll('[data-count]:not(.done)').forEach((el) => {
      el.classList.add('done');
      const target = Number(el.dataset.count) || 0;
      if (reduce || target === 0) { el.textContent = String(target); return; }
      const dur = 900, t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        const i = panels.indexOf(e.target);
        dotEls.forEach((d, k) => d.classList.toggle('is-active', k === i));
        runCounters(e.target);
      });
    }, { threshold: 0.35 });
    panels.forEach((p) => io.observe(p));
  } else {
    panels.forEach((p) => p.classList.add('is-in'));
  }

  /* ---------- 滚动驱动：进度条 / 视差 / 横向滑动 ---------- */
  const bar = $('bar');
  const parallaxEls = [...document.querySelectorAll('[data-parallax]')];
  const tracks = [...document.querySelectorAll('.marquee .track')];
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const max = root.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      root.style.setProperty('--scroll', p.toFixed(4));
      if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (reduce) return;

      const vh = window.innerHeight;
      const progOf = (el) => {
        const r = el.getBoundingClientRect();
        return (r.top + r.height / 2 - vh / 2) / vh;   // -1 ~ 1
      };

      parallaxEls.forEach((el) => {
        const sec = el.closest('.panel') || el;
        const y = progOf(sec) * -100 * (Number(el.dataset.parallax) || 0);
        el.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)';
      });

      tracks.forEach((track) => {
        const sec = track.closest('.panel');
        const x = (Number(track.dataset.base) || 0) + progOf(sec) * (Number(track.dataset.speed) || 1) * 280;
        track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      });
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 光标光晕 ---------- */
  if (!reduce && canHover) {
    let raf = 0;
    window.addEventListener('mousemove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        root.style.setProperty('--mx', e.clientX + 'px');
        root.style.setProperty('--my', e.clientY + 'px');
        root.classList.add('has-cursor');
      });
    }, { passive: true });
  }

  /* ---------- 卡片：跟随鼠标的聚光 + 轻微倾斜 ---------- */
  if (!reduce && canHover) {
    document.querySelectorAll('.card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--cx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--cy', (py * 100).toFixed(1) + '%');
        const rx = (0.5 - py) * 7;
        const ry = (px - 0.5) * 7;
        card.style.transform =
          'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px)';
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  /* ---------- 一键复制邮箱 ---------- */
  const emailBtn = $('copy-email');
  if (emailBtn) {
    const email = emailBtn.dataset.email || EMAIL;
    const emailText = $('email-text');
    if (emailText) emailText.textContent = email;
    emailBtn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
        } else {
          const ta = document.createElement('textarea');
          ta.value = email;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        toast('已复制邮箱 ' + email);
      } catch (err) {
        toast('邮箱：' + email);
      }
    });
  }

  /* ---------- Ctrl+K 快捷导航 ---------- */
  let ghUrl = 'https://github.com/' + GITHUB_USER;
  function goTo(id) {
    const el = $(id);
    if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }

  const COMMANDS = [
    { label: '跳转到 · 开场', hint: '00', run: () => goTo('hero') },
    { label: '跳转到 · 关键词', hint: '01', run: () => goTo('words') },
    { label: '跳转到 · 项目', hint: '02', run: () => goTo('projects') },
    { label: '跳转到 · 关于我', hint: '03', run: () => goTo('about') },
    { label: '跳转到 · GitHub', hint: '04', run: () => goTo('github') },
    { label: '切换深浅色主题', hint: '主题', run: toggleTheme },
    { label: '复制邮箱', hint: EMAIL, run: () => { if (emailBtn) emailBtn.click(); } },
    { label: '打开 GitHub 主页', hint: '↗', run: () => window.open(ghUrl, '_blank', 'noopener') }
  ];

  const palette = $('palette');
  const input = $('palette-input');
  const list = $('palette-list');
  let filtered = COMMANDS.slice();
  let active = 0;

  function renderPalette() {
    if (!list) return;
    list.textContent = '';
    filtered.forEach((cmd, i) => {
      const li = document.createElement('li');
      li.className = 'palette-item' + (i === active ? ' is-active' : '');
      li.setAttribute('role', 'option');
      const name = document.createElement('span');
      name.textContent = cmd.label;
      const hint = document.createElement('span');
      hint.className = 'hint';
      hint.textContent = cmd.hint;
      li.append(name, hint);
      li.addEventListener('click', () => runCommand(i));
      list.appendChild(li);
    });
    if (!filtered.length) {
      const li = document.createElement('li');
      li.className = 'palette-item';
      li.textContent = '没有匹配的命令';
      list.appendChild(li);
    }
  }

  function openPalette() {
    if (!palette) return;
    palette.hidden = false;
    if (input) { input.value = ''; }
    filtered = COMMANDS.slice();
    active = 0;
    renderPalette();
    if (input) input.focus();
  }
  function closePalette() { if (palette) palette.hidden = true; }
  function runCommand(i) {
    const cmd = filtered[i];
    if (!cmd) return;
    closePalette();
    cmd.run();
  }
  function filterPalette() {
    const q = (input ? input.value : '').trim().toLowerCase();
    filtered = COMMANDS.filter((c) =>
      c.label.toLowerCase().includes(q) || String(c.hint).toLowerCase().includes(q));
    active = 0;
    renderPalette();
  }

  if (input) input.addEventListener('input', filterPalette);
  const cmdOpen = $('cmd-open');
  if (cmdOpen) cmdOpen.addEventListener('click', openPalette);
  if (palette) {
    palette.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) closePalette();
    });
  }
  document.addEventListener('keydown', (e) => {
    const isOpen = palette && !palette.hidden;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (isOpen) closePalette(); else openPalette();
      return;
    }
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      active = filtered.length ? (active + 1) % filtered.length : 0;
      renderPalette();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active = filtered.length ? (active - 1 + filtered.length) % filtered.length : 0;
      renderPalette();
    } else if (e.key === 'Enter') { e.preventDefault(); runCommand(active); }
  });

  /* ---------- GitHub：实时拉取 ---------- */
  const yearEl = $('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const user = (GITHUB_USER || '').trim();
  const panel = $('github');

  function renderEmpty(msg) {
    $('gh-name').textContent = '还没有填写 GitHub 用户名';
    $('gh-login').textContent = 'GITHUB_USER';
    $('gh-note').textContent = msg;
    $('gh-link').href = 'https://github.com/';
  }

  function repoCard(r) {
    const a = document.createElement('a');
    a.className = 'repo';
    a.href = r.html_url;
    a.target = '_blank';
    a.rel = 'noopener';

    const name = document.createElement('div');
    name.className = 'repo-name';
    name.textContent = r.name;
    a.appendChild(name);

    const desc = document.createElement('div');
    desc.className = 'repo-desc';
    desc.textContent = r.description || '没有写简介';
    a.appendChild(desc);

    const meta = document.createElement('div');
    meta.className = 'repo-meta';
    if (r.language) {
      const lang = document.createElement('span');
      lang.className = 'lang';
      lang.textContent = r.language;
      meta.appendChild(lang);
    }
    const stars = document.createElement('span');
    stars.textContent = '★ ' + (r.stargazers_count || 0);
    meta.appendChild(stars);

    const date = document.createElement('span');
    const d = new Date(r.pushed_at || r.updated_at);
    date.textContent = isNaN(d) ? '' : d.toLocaleDateString('zh-CN', { year: 'numeric', month: 'short' });
    meta.appendChild(date);

    a.appendChild(meta);
    return a;
  }

  /* 带超时的请求：网络卡住时不至于一直停在「加载中…」 */
  async function fetchWithTimeout(url, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      return await fetch(url, { signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadGitHub() {
    if (!user) {
      renderEmpty('打开 script.js，把最上面的 GITHUB_USER 填成你的用户名，这一屏就会自动显示头像、仓库和关注数。');
      return;
    }
    try {
      const base = 'https://api.github.com/users/' + encodeURIComponent(user);
      const [ur, rr] = await Promise.all([
        fetchWithTimeout(base, 8000),
        fetchWithTimeout(base + '/repos?sort=updated&per_page=100', 8000)
      ]);
      if (!ur.ok) throw new Error('HTTP ' + ur.status);
      const u = await ur.json();
      const repos = rr.ok ? await rr.json() : [];

      ghUrl = u.html_url || ghUrl;
      $('gh-name').textContent = u.name || u.login;
      $('gh-login').textContent = u.login;
      $('gh-bio').textContent = u.bio || '';
      $('gh-link').href = u.html_url;
      const link = $('about-gh');
      if (link) link.href = u.html_url;

      const avatar = $('gh-avatar');
      if (avatar && u.avatar_url) {
        avatar.src = u.avatar_url;
        avatar.alt = u.login + ' 的头像';
        avatar.hidden = false;
      }
      const aboutAvatar = $('about-avatar');
      if (aboutAvatar && u.avatar_url) {
        aboutAvatar.src = u.avatar_url;
        aboutAvatar.alt = u.login + ' 的头像';
        aboutAvatar.hidden = false;
        const init = $('about-initials');
        if (init) init.hidden = true;
      }

      const stats = [
        ['gh-repos', u.public_repos || 0],
        ['gh-followers', u.followers || 0],
        ['gh-following', u.following || 0]
      ];
      stats.forEach(([id, val]) => {
        const el = $(id);
        if (!el) return;
        el.classList.remove('done');
        el.dataset.count = String(val);
      });
      if (panel.classList.contains('is-in')) runCounters(panel);

      const list2 = $('gh-repos-list');
      list2.textContent = '';
      const shown = repos
        .slice()
        .sort((a, b) => (b.stargazers_count - a.stargazers_count) || (new Date(b.pushed_at) - new Date(a.pushed_at)))
        .slice(0, 6);
      shown.forEach((r) => list2.appendChild(repoCard(r)));

      $('gh-note').textContent = shown.length
        ? '数据来自 GitHub 公开 API，每次打开页面实时获取。'
        : '这个账号还没有公开仓库。';
    } catch (err) {
      $('gh-name').textContent = '@' + user;
      $('gh-login').textContent = user;
      $('gh-link').href = 'https://github.com/' + encodeURIComponent(user);
      const why = err && err.name === 'AbortError' ? '请求超时' : err.message;
      $('gh-note').textContent = '没能从 GitHub 拿到数据（' + why + '），可能是网络问题或 API 限流。点右上角可以直接去主页。';
    }
  }

  loadGitHub();
})();
