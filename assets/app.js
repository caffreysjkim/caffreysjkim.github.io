(() => {
  // Theme toggle
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("blog_theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    root.setAttribute("data-theme", savedTheme);
  }
  const themeBtn = document.getElementById("themeBtn");
  function syncThemeLabel() {
    if (!themeBtn) return;
    const isDark =
      root.getAttribute("data-theme") === "dark" ||
      (!root.getAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);
    themeBtn.textContent = isDark ? "라이트" : "다크";
  }
  syncThemeLabel();
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const isDark =
        root.getAttribute("data-theme") === "dark" ||
        (!root.getAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);
      const next = isDark ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("blog_theme", next);
      syncThemeLabel();
    });
  }

  const posts = window.BLOG_POSTS || [];
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  // Index page
  const listEl = document.getElementById("postList");
  if (listEl) {
    const filtersEl = document.getElementById("catFilters");
    let activeCat = "all";

    // 카테고리 칩은 BLOG_POSTS에 실제로 존재하는 카테고리에서 중복 없이 생성
    // 새 글이 맨 앞에 추가되어도 기존 칩 순서가 바뀌지 않도록 고정 순서를 먼저 적용한다.
    const CATEGORY_ORDER = ["미스터리·미제사건", "일상·날씨", "괴담·SCP"];
    function renderCategoryChips() {
      if (!filtersEl) return;
      const categories = [];
      posts.forEach((p) => {
        const cat = String(p.category || "").trim();
        if (cat && !categories.includes(cat)) categories.push(cat);
      });
      categories.sort((a, b) => {
        const ia = CATEGORY_ORDER.indexOf(a);
        const ib = CATEGORY_ORDER.indexOf(b);
        if (ia === -1 && ib === -1) return 0;
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });
      filtersEl.innerHTML = [`<button class="chip${activeCat === "all" ? " active" : ""}" data-cat="all" type="button">전체</button>`]
        .concat(categories.map((cat) => `<button class="chip${activeCat === cat ? " active" : ""}" data-cat="${esc(cat)}" type="button">${esc(cat)}</button>`))
        .join("");
    }

    function renderList() {
      const filtered = activeCat === "all" ? posts : posts.filter((p) => String(p.category || "").trim() === activeCat);
      if (!filtered.length) {
        listEl.innerHTML = `<div class="empty-msg">아직 이 카테고리에 올라온 글이 없습니다. 곧 첫 기록이 올라올 예정이에요.</div>`;
        return;
      }
      listEl.innerHTML = filtered.map((p) => `
        <a class="post-card${p.cover ? " has-thumb" : ""}" href="post.html?slug=${encodeURIComponent(p.slug)}">
          ${p.cover ? `<div class="post-thumb"><img src="${esc(p.cover)}" alt="${esc(p.coverAlt || p.title)}" loading="lazy"></div>` : ""}
          <div class="post-body">
            <div class="post-meta">
              <span class="post-cat">${esc(p.category)}</span>
              <span>${esc(p.date)}</span>
              ${p.readTime ? `<span>· ${esc(p.readTime)}</span>` : ""}
            </div>
            <h2>${esc(p.title)}</h2>
            <p>${esc(p.excerpt)}</p>
          </div>
        </a>
      `).join("");
    }
    renderCategoryChips();
    renderList();

    if (filtersEl) {
      filtersEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".chip");
        if (!btn || !filtersEl.contains(btn)) return;
        activeCat = btn.dataset.cat || "all";
        filtersEl.querySelectorAll(".chip").forEach((b) => b.classList.toggle("active", b === btn));
        renderList();
      });
    }
  }

  // Post page
  const articleEl = document.getElementById("articleBody");
  if (articleEl) {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug");
    const blogTitle = (window.BLOG_CONFIG && window.BLOG_CONFIG.title) || "Commander's Log";
    if (!slug) {
      window.location.replace("index.html");
      return;
    }
    const post = posts.find((p) => p.slug === slug);
    if (!post) {
      document.title = `글을 찾을 수 없음 — ${blogTitle}`;
      articleEl.innerHTML = `
        <div class="not-found">
          <p class="empty-msg">존재하지 않거나 삭제된 글입니다.</p>
          <a class="not-found-link" href="index.html">홈으로 돌아가기 →</a>
        </div>`;
      return;
    }
    document.title = `${post.title} — ${blogTitle}`;
    const bodyHtml = (post.content || []).map((block) => {
      if (block.type === "h2") return `<h2>${esc(block.text)}</h2>`;
      if (block.type === "blockquote") return `<blockquote>${esc(block.text)}</blockquote>`;
      if (block.type === "ul") {
        return `<ul>${(block.items || []).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
      }
      if (block.type === "links") {
        return `<ul class="link-list">${(block.items || []).map((l) => {
          const href = /^https?:\/\//.test(l.url || "") ? l.url : "#";
          return `<li><a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(l.label || l.url)}</a></li>`;
        }).join("")}</ul>`;
      }
      if (block.type === "video") {
        const videoId = String(block.videoId || "");
        if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) return "";
        const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&playsinline=1`;
        const href = /^https?:\/\//.test(block.url || "") ? block.url : "";
        const cap = block.caption ? `<figcaption>${esc(block.caption)}</figcaption>` : "";
        const link = href
          ? `<a class="video-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(block.linkLabel || "YouTube에서 보기")} ↗</a>`
          : "";
        return `<figure class="article-video"><div class="video-frame"><iframe src="${src}" title="${esc(block.title || "YouTube Shorts")}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>${cap}${link}</figure>`;
      }
      if (block.type === "image") {
        const cap = block.caption ? `<figcaption>${esc(block.caption)}</figcaption>` : "";
        return `<figure class="article-figure"><img src="${esc(block.src)}" alt="${esc(block.alt)}" loading="lazy">${cap}</figure>`;
      }
      return `<p>${esc(block.text)}</p>`;
    }).join("");
    const coverHtml = post.cover
      ? `
      <figure class="article-figure article-cover-figure">
        <img class="article-cover" src="${esc(post.cover)}" alt="${esc(post.coverAlt || post.title)}">
        ${post.coverCaption ? `<figcaption>${esc(post.coverCaption)}</figcaption>` : ""}
      </figure>`
      : "";
    const tagsHtml = (post.tags || []).length
      ? `<div class="tag-row">${post.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join("")}</div>`
      : "";
    articleEl.innerHTML = `
      <header>
        <div class="post-meta">
          <span class="post-cat">${esc(post.category)}</span>
          <span>${esc(post.date)}</span>
          ${post.readTime ? `<span>· ${esc(post.readTime)}</span>` : ""}
        </div>
        <h1>${esc(post.title)}</h1>
        <p class="lead">${esc(post.excerpt)}</p>
      </header>${coverHtml}
      <div class="article-content">${bodyHtml}</div>
      ${tagsHtml}
    `;
  }
})();
