/* ==========================================================
   NOGGB 个人主页 · 脚本
   1) 往下翻到「04 GitHub」那一屏，把 GITHUB_USER 填成你的用户名
   2) 页面文字都在 index.html 里，直接改
   ========================================================== */
const GITHUB_USER = "WhiteBirdReed";   // ← 你的 GitHub 用户名

(() => {
  const root = document.documentElement;
  root.classList.remove('no-js');

  const panels = [...document.querySelectorAll('.panel')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  const dots = document.getElementById('dots');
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

  /* ---------- 进入视口 → 触发进场动画 + 数字滚动 ---------- */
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
  const bar = document.getElementById('bar');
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

  /* ---------- GitHub：实时拉取 ---------- */
  const $ = (id) => document.getElementById(id);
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

  async function loadGitHub() {
    if (!user) {
      renderEmpty('打开 script.js，把最上面的 GITHUB_USER 填成你的用户名，这一屏就会自动显示头像、仓库和关注数。');
      return;
    }
    try {
      const base = 'https://api.github.com/users/' + encodeURIComponent(user);
      const [ur, rr] = await Promise.all([
        fetch(base),
        fetch(base + '/repos?sort=updated&per_page=100')
      ]);
      if (!ur.ok) throw new Error('HTTP ' + ur.status);
      const u = await ur.json();
      const repos = rr.ok ? await rr.json() : [];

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

      const list = $('gh-repos-list');
      list.textContent = '';
      const shown = repos
        .slice()
        .sort((a, b) => (b.stargazers_count - a.stargazers_count) || (new Date(b.pushed_at) - new Date(a.pushed_at)))
        .slice(0, 6);
      shown.forEach((r) => list.appendChild(repoCard(r)));

      $('gh-note').textContent = shown.length
        ? '数据来自 GitHub 公开 API，每次打开页面实时获取。'
        : '这个账号还没有公开仓库。';
    } catch (err) {
      $('gh-name').textContent = '@' + user;
      $('gh-login').textContent = user;
      $('gh-link').href = 'https://github.com/' + encodeURIComponent(user);
      $('gh-note').textContent = '没能从 GitHub 拿到数据（' + err.message + '），可能是网络问题或 API 限流。点右上角可以直接去主页。';
    }
  }

  loadGitHub();
})();
