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
    let activeCat = "all";
    function renderList() {
      const filtered = activeCat === "all" ? posts : posts.filter((p) => p.category === activeCat);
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
    renderList();

    document.querySelectorAll("#catFilters .chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCat = btn.dataset.cat;
        document.querySelectorAll("#catFilters .chip").forEach((b) => b.classList.toggle("active", b === btn));
        renderList();
      });
    });
  }

  // Post page
  const articleEl = document.getElementById("articleBody");
  if (articleEl) {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug");
    const post = posts.find((p) => p.slug === slug) || posts[0];
    if (!post) {
      articleEl.innerHTML = `<p class="empty-msg">글을 찾을 수 없습니다.</p>`;
      return;
    }
    document.title = `${post.title} — ${(window.BLOG_CONFIG && window.BLOG_CONFIG.title) || "Commander's Log"}`;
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
