(function () {
  "use strict";

  const wall = document.getElementById("studioFreshWall");
  if (!wall) return;

  const feedEl = document.getElementById("studioFeedData");
  const sentinel = document.getElementById("studioWaterfallSentinel");
  const loadingEl = document.getElementById("studioWaterfallLoading");
  const loadMoreBtn = document.getElementById("studioLoadMoreBtn");
  const remainCountEl = document.getElementById("studioRemainCount");
  const endEl = document.getElementById("studioWaterfallEnd");

  const BATCH_SIZE = 6;
  const TAPE_COLORS = [
    "rgba(246,184,158,0.78)",
    "rgba(248,220,140,0.82)",
    "rgba(168,220,178,0.78)",
    "rgba(165,212,245,0.78)",
    "rgba(202,188,245,0.78)",
    "rgba(247,198,214,0.78)",
  ];
  const TAPE_ROTS = ["-3.2deg", "2.6deg", "-1.8deg", "3.1deg", "-2.4deg", "1.9deg"];

  let remainingItems = [];
  if (feedEl) {
    try {
      const parsed = JSON.parse(feedEl.textContent || "[]");
      if (Array.isArray(parsed)) remainingItems = parsed;
    } catch (e) {
      remainingItems = [];
    }
  }

  // 收集首屏已渲染卡片，后续滚动再逐步追加
  const loadedCards = Array.from(wall.querySelectorAll(".studio-pin-card"));
  let columns = [];
  let currentColCount = 0;
  let cursor = 0;
  let isLoadingBatch = false;

  function getTargetColumnCount() {
    const w = window.innerWidth;
    if (w <= 600) return 1;
    if (w <= 900) return 2;
    return 3;
  }

  function pickShortestColumn(fallbackIndex) {
    if (!columns.length) return null;
    if (columns.length === 1) return columns[0];

    let best = columns[0];
    let minHeight = best.offsetHeight;
    let allEqual = true;

    for (let i = 1; i < columns.length; i++) {
      const h = columns[i].offsetHeight;
      if (h !== minHeight) allEqual = false;
      if (h < minHeight) {
        minHeight = h;
        best = columns[i];
      }
    }

    if (allEqual && typeof fallbackIndex === "number") {
      return columns[fallbackIndex % columns.length];
    }
    return best;
  }

  function buildColumns(colCount) {
    currentColCount = colCount;

    // 手机端单列时直接复用现有 DOM，避免首屏额外重排
    if (colCount === 1) {
      const alreadyDirect =
        wall.classList.contains("is-single-col") ||
        (columns.length === 0 && wall.children.length === loadedCards.length);
      wall.classList.remove("is-waterfall");
      wall.classList.add("is-single-col");
      columns = [wall];
      if (!alreadyDirect) {
        wall.innerHTML = "";
        loadedCards.forEach(function (card) {
          wall.appendChild(card);
        });
      }
      return;
    }

    wall.classList.remove("is-single-col");
    wall.innerHTML = "";
    wall.classList.add("is-waterfall");
    columns = [];

    for (let i = 0; i < colCount; i++) {
      const col = document.createElement("div");
      col.className = "studio-waterfall-col";
      wall.appendChild(col);
      columns.push(col);
    }

    loadedCards.forEach(function (card, idx) {
      const target = pickShortestColumn(idx);
      if (target) target.appendChild(card);
    });
  }

  function createCardElement(item) {
    const idx = typeof item.index === "number" ? item.index : loadedCards.length;
    const article = document.createElement("article");
    article.className = "studio-pin-card is-entering";
    article.setAttribute("data-card-index", String(idx));

    const tape = document.createElement("span");
    tape.className = "studio-pin-tape";
    tape.setAttribute("aria-hidden", "true");
    tape.style.setProperty("--tape-bg", TAPE_COLORS[idx % TAPE_COLORS.length]);
    tape.style.setProperty("--tape-rot", TAPE_ROTS[idx % TAPE_ROTS.length]);
    article.appendChild(tape);

    const link = document.createElement("a");
    link.className = "studio-pin-link";
    link.href = item.url || "/";

    if (item.img) {
      const mat = document.createElement("div");
      mat.className = "studio-pin-mat";

      const imgWrap = document.createElement("div");
      imgWrap.className = "preview-img";

      const img = document.createElement("img");
      img.src = item.img;
      img.alt = item.alt || item.title || "";
      img.loading = "lazy";
      img.decoding = "async";

      imgWrap.appendChild(img);
      mat.appendChild(imgWrap);
      link.appendChild(mat);
    }

    const body = document.createElement("div");
    body.className = "studio-pin-body";

    if (item.album) {
      const albumTag = document.createElement("span");
      albumTag.className = "studio-pin-album";
      albumTag.textContent = item.album;
      body.appendChild(albumTag);
    }

    const titleEl = document.createElement("h3");
    titleEl.className = "studio-pin-title";
    titleEl.textContent = item.title || "";
    body.appendChild(titleEl);

    if (item.excerpt) {
      const excerptEl = document.createElement("p");
      excerptEl.className = "studio-pin-excerpt";
      excerptEl.textContent = item.excerpt;
      body.appendChild(excerptEl);
    }

    const foot = document.createElement("div");
    foot.className = "studio-pin-foot";

    const timeEl = document.createElement("time");
    if (item.isoDate) timeEl.setAttribute("datetime", item.isoDate);
    timeEl.textContent = item.date || "";

    const readEl = document.createElement("span");
    readEl.className = "studio-pin-read";
    readEl.textContent = "读小故事 →";

    foot.appendChild(timeEl);
    foot.appendChild(readEl);
    body.appendChild(foot);

    link.appendChild(body);
    article.appendChild(link);
    return article;
  }

  function updateFooterState() {
    const left = remainingItems.length - cursor;
    if (remainCountEl) remainCountEl.textContent = String(Math.max(0, left));

    if (left <= 0) {
      if (loadingEl) loadingEl.classList.remove("is-visible");
      if (loadMoreBtn) loadMoreBtn.style.display = "none";
      if (sentinel) sentinel.style.display = "none";
      if (endEl) endEl.classList.add("is-visible");
    } else {
      if (loadMoreBtn) loadMoreBtn.style.display = "";
      if (endEl) endEl.classList.remove("is-visible");
    }
  }

  function loadNextBatch() {
    if (isLoadingBatch || cursor >= remainingItems.length) return;
    isLoadingBatch = true;
    if (loadingEl) loadingEl.classList.add("is-visible");

    const slice = remainingItems.slice(cursor, cursor + BATCH_SIZE);
    cursor += slice.length;

    window.requestAnimationFrame(function () {
      slice.forEach(function (item, i) {
        const card = createCardElement(item);
        card.style.animationDelay = i * 55 + "ms";
        loadedCards.push(card);
        const col = pickShortestColumn(loadedCards.length - 1);
        if (col) col.appendChild(card);
      });

      isLoadingBatch = false;
      if (loadingEl) loadingEl.classList.remove("is-visible");
      updateFooterState();
    });
  }

  // 初始化多列瀑布流布局
  buildColumns(getTargetColumnCount());
  updateFooterState();

  // 窗口跨断点缩放时重新分列，避免布局错位
  let resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      const targetCols = getTargetColumnCount();
      if (targetCols !== currentColCount) {
        buildColumns(targetCols);
      }
    }, 140);
  });

  // 手动点击加载兜底按钮
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener("click", loadNextBatch);
  }

  // 滚动自动触发下一批瀑布流加载
  if (sentinel && remainingItems.length > 0) {
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              loadNextBatch();
            }
          });
        },
        { rootMargin: "260px 0px" }
      );
      observer.observe(sentinel);
    } else {
      window.addEventListener(
        "scroll",
        function () {
          if (cursor >= remainingItems.length) return;
          const rect = sentinel.getBoundingClientRect();
          if (rect.top <= window.innerHeight + 240) {
            loadNextBatch();
          }
        },
        { passive: true }
      );
    }
  }
  // 轻触/悬停预取目标详情页与画廊 HTML（事件委托同时覆盖首屏与瀑布流后续加载卡片）
  const homeRoot = document.getElementById("studioHome");
  if (homeRoot) {
    const prefetched = new Set();
    const prefetchLink = function (target) {
      const a = target && target.closest("a.studio-pin-link, a.studio-easel-frame-link, a.studio-book-card");
      if (!a) return;
      const href = a.getAttribute("href");
      if (!href || prefetched.has(href)) return;
      try {
        const url = new URL(href, window.location.origin);
        if (url.origin !== window.location.origin) return;
        prefetched.add(href);
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.as = "document";
        link.href = url.href;
        document.head.appendChild(link);
      } catch (e) {}
    };
    homeRoot.addEventListener("touchstart", function (e) { prefetchLink(e.target); }, { passive: true });
    homeRoot.addEventListener("pointerover", function (e) { prefetchLink(e.target); }, { passive: true });
  }
})();
