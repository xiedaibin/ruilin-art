(function () {
  "use strict";

  const studio = document.getElementById("artStudio");
  if (!studio) return;

  const albumSections = Array.from(studio.querySelectorAll(".art-album-section"));
  const albumBtns = Array.from(studio.querySelectorAll(".art-album-pill"));
  const albumPlayBtns = Array.from(studio.querySelectorAll(".art-album-play-btn"));
  const albumCoverBtns = Array.from(studio.querySelectorAll(".art-album-cover-btn"));
  const items = Array.from(studio.querySelectorAll(".art-item"));
  const filterBtns = Array.from(studio.querySelectorAll(".art-filter-pill"));
  const styleBtns = Array.from(studio.querySelectorAll(".art-style-btn"));
  const emptyHint = document.getElementById("artEmptyFilter");
  const nightBtn = document.getElementById("artNightBtn");
  const slideshowBtn = document.getElementById("artSlideshowBtn");
  const randomBtn = document.getElementById("artRandomBtn");

  // 灯箱元素
  const lightbox = document.getElementById("artLightbox");
  const lbImgHost = document.getElementById("artLbImgHost");
  const lbTitle = document.getElementById("artLbTitle");
  const lbMeta = document.getElementById("artLbMeta");
  const lbCounter = document.getElementById("artLbCounter");
  const lbStoryLink = document.getElementById("artLbStoryLink");
  const lbClose = document.getElementById("artLbClose");
  const lbPrev = document.getElementById("artLbPrev");
  const lbNext = document.getElementById("artLbNext");
  const lbPlayToggle = document.getElementById("artLbPlayToggle");
  const lbProgressBar = document.getElementById("artLbProgressBar");

  const STORAGE_STYLE = "ruilin_art_gallery_style_v2";
  const STORAGE_NIGHT = "ruilin_art_gallery_night";
  const VALID_STYLES = ["studio", "museum", "polaroid", "minimal"];
  const SLIDE_INTERVAL_MS = 4500;

  let activeAlbum = "all";
  let activeTag = "all";

  const TAPE_PALETTE = [
    "rgba(246, 184, 158, 0.78)",
    "rgba(248, 220, 140, 0.82)",
    "rgba(168, 220, 178, 0.78)",
    "rgba(165, 212, 245, 0.78)",
    "rgba(202, 188, 245, 0.78)",
    "rgba(247, 198, 214, 0.78)",
  ];

  // 为每张画赋予稳定的俏皮倾斜角、木夹角度与和纸胶带配色
  items.forEach(function (item, idx) {
    const polaroidAngles = [-1.6, 1.3, -0.9, 1.7, -1.2, 0.8];
    const studioAngles = [-0.65, 0.55, -0.4, 0.65, -0.5, 0.4];
    const clipRots = [-5, 4, -3, 5, -4, 3];
    const tapeRots = [-4, 3, -2, 4, -3, 2];
    item.style.setProperty("--card-rot", polaroidAngles[idx % polaroidAngles.length] + "deg");
    item.style.setProperty("--studio-rot", studioAngles[idx % studioAngles.length] + "deg");
    item.style.setProperty("--clip-rot", clipRots[idx % clipRots.length] + "deg");
    item.style.setProperty("--tape-rot", tapeRots[idx % tapeRots.length] + "deg");
    item.style.setProperty("--tape-color", TAPE_PALETTE[idx % TAPE_PALETTE.length]);
  });

  function getVisibleItems(scopeAlbum) {
    return items.filter(function (el) {
      if (el.classList.contains("is-hidden")) return false;
      if (scopeAlbum && el.getAttribute("data-album") !== scopeAlbum) return false;
      return true;
    });
  }

  // 1. 组合筛选（画本 + 标签）并动态更新各展厅列数与计数
  function applyFilters() {
    let totalVisible = 0;

    items.forEach(function (item) {
      const itemAlbum = item.getAttribute("data-album") || "__ungrouped__";
      const albumMatch = activeAlbum === "all" || itemAlbum === activeAlbum;

      let tagMatch = true;
      if (activeTag !== "all") {
        const itemTags = (item.getAttribute("data-tags") || "").split("|");
        tagMatch = itemTags.indexOf(activeTag) !== -1;
      }

      const show = albumMatch && tagMatch;
      item.classList.toggle("is-hidden", !show);
      if (show) totalVisible += 1;
    });

    albumSections.forEach(function (section) {
      const secItems = Array.from(section.querySelectorAll(".art-item"));
      const visibleCount = secItems.filter(function (el) {
        return !el.classList.contains("is-hidden");
      }).length;

      section.classList.toggle("is-hidden", visibleCount === 0);

      const countEl = section.querySelector(".art-album-visible-count");
      if (countEl) countEl.textContent = String(visibleCount);

      const grid = section.querySelector(".art-masonry");
      if (grid) {
        if (visibleCount <= 1) grid.setAttribute("data-cols", "1");
        else if (visibleCount === 2) grid.setAttribute("data-cols", "2");
        else grid.setAttribute("data-cols", "3");
      }
    });

    if (emptyHint) {
      emptyHint.classList.toggle("is-visible", totalVisible === 0);
    }
  }

  function selectAlbum(albumName, updateUrl) {
    const matchedBtn = albumBtns.find(function (b) {
      return b.getAttribute("data-album-filter") === albumName;
    });
    activeAlbum = matchedBtn ? albumName : "all";

    albumBtns.forEach(function (b) {
      const active = b.getAttribute("data-album-filter") === activeAlbum;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });

    if (updateUrl && window.history && window.history.replaceState) {
      try {
        const url = new URL(window.location.href);
        if (activeAlbum === "all") url.searchParams.delete("album");
        else url.searchParams.set("album", activeAlbum);
        window.history.replaceState(null, "", url.toString());
      } catch (e) {}
    }

    applyFilters();
  }

  // 画本切换按钮
  albumBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      selectAlbum(btn.getAttribute("data-album-filter") || "all", true);
    });
  });

  // 禁止画本切换缩略图内被 Chirpy 自动包裹的 popup 链接拦截切换点击
  studio.querySelectorAll(".art-album-pill a.popup").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
    });
  });

  // 标签筛选按钮
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeTag = btn.getAttribute("data-tag") || "all";
      filterBtns.forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      applyFilters();
    });
  });

  // 2. 展厅风格切换（晾画墙 / 美术馆 / 拍立得 / 纯享墙）
  function setGalleryStyle(style) {
    if (VALID_STYLES.indexOf(style) === -1) style = "studio";
    studio.setAttribute("data-style", style);
    styleBtns.forEach(function (btn) {
      const active = btn.getAttribute("data-style-target") === style;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    try {
      localStorage.setItem(STORAGE_STYLE, style);
    } catch (e) {}
  }

  styleBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setGalleryStyle(btn.getAttribute("data-style-target"));
    });
  });

  try {
    const savedStyle = localStorage.getItem(STORAGE_STYLE);
    if (savedStyle && VALID_STYLES.indexOf(savedStyle) !== -1) {
      setGalleryStyle(savedStyle);
    }
  } catch (e) {}

  // 3. 夜间美术馆射灯开关
  function setNightMode(isNight) {
    studio.classList.toggle("is-night", isNight);
    if (nightBtn) {
      nightBtn.classList.toggle("is-night-active", isNight);
      const label = nightBtn.querySelector(".art-night-label");
      if (label) label.textContent = isNight ? "开灯看画" : "夜间射灯";
    }
    try {
      localStorage.setItem(STORAGE_NIGHT, isNight ? "1" : "0");
    } catch (e) {}
  }

  if (nightBtn) {
    nightBtn.addEventListener("click", function () {
      setNightMode(!studio.classList.contains("is-night"));
    });
  }

  try {
    if (localStorage.getItem(STORAGE_NIGHT) === "1") {
      setNightMode(true);
    }
  } catch (e) {}

  // 4. 桌面端 3D 悬浮倾斜 + 动态光泽效果
  const supportsHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (supportsHover) {
    items.forEach(function (item) {
      const frame = item.querySelector(".art-frame");
      if (!frame) return;

      frame.addEventListener("mousemove", function (e) {
        const rect = frame.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rotY = (px - 0.5) * 9;
        const rotX = (0.5 - py) * 9;
        frame.style.setProperty("--glare-x", Math.round(px * 100) + "%");
        frame.style.setProperty("--glare-y", Math.round(py * 100) + "%");
        frame.style.transform =
          "rotateX(" + rotX.toFixed(2) + "deg) rotateY(" + rotY.toFixed(2) + "deg) translateY(-4px) scale(1.015)";
      });

      frame.addEventListener("mouseleave", function () {
        frame.style.transform = "";
      });
    });
  }

  // 5. 全屏沉浸式画展灯箱 + 自动幻灯片放映
  let currentSlides = [];
  let currentIndex = 0;
  let slideTimer = null;
  let isPlaying = false;

  function itemToSlide(item) {
    const album = item.getAttribute("data-album") || "";
    const albumLabel = album && album !== "__ungrouped__" ? "《" + album + "》" : "";
    const date = item.getAttribute("data-date") || "";
    const tags = (item.getAttribute("data-tags") || "")
      .split("|")
      .filter(Boolean)
      .map(function (t) {
        return "#" + t;
      })
      .join("  ");
    return {
      src: item.getAttribute("data-src") || "",
      title: item.getAttribute("data-title") || "",
      meta: [albumLabel, date, tags].filter(Boolean).join("  ·  "),
      url: item.getAttribute("data-url") || "",
    };
  }

  function resetProgressBar(animate) {
    if (!lbProgressBar) return;
    lbProgressBar.style.transition = "none";
    lbProgressBar.style.width = "0%";
    if (animate) {
      void lbProgressBar.offsetWidth;
      lbProgressBar.style.transition = "width " + SLIDE_INTERVAL_MS + "ms linear";
      lbProgressBar.style.width = "100%";
    }
  }

  function renderSlide() {
    if (!currentSlides.length || !lbImgHost) return;
    const slide = currentSlides[currentIndex];

    lbImgHost.innerHTML = "";
    const img = document.createElement("img");
    img.src = slide.src;
    img.alt = slide.title;
    lbImgHost.appendChild(img);

    if (lbTitle) lbTitle.textContent = slide.title;
    if (lbMeta) lbMeta.textContent = slide.meta;
    if (lbCounter) lbCounter.textContent = currentIndex + 1 + " / " + currentSlides.length;

    if (lbStoryLink) {
      if (slide.url) {
        lbStoryLink.style.display = "";
        lbStoryLink.setAttribute("href", slide.url);
      } else {
        lbStoryLink.style.display = "none";
      }
    }

    const hasMultiple = currentSlides.length > 1;
    if (lbPrev) lbPrev.style.display = hasMultiple ? "" : "none";
    if (lbNext) lbNext.style.display = hasMultiple ? "" : "none";
    if (lbPlayToggle) lbPlayToggle.style.display = hasMultiple ? "" : "none";
  }

  function stopSlideshow() {
    isPlaying = false;
    if (slideTimer) {
      clearInterval(slideTimer);
      slideTimer = null;
    }
    resetProgressBar(false);
    if (lbPlayToggle) {
      lbPlayToggle.classList.remove("is-playing");
      lbPlayToggle.textContent = "▶ 自动放映";
    }
  }

  function startSlideshow() {
    if (currentSlides.length <= 1) return;
    stopSlideshow();
    isPlaying = true;
    if (lbPlayToggle) {
      lbPlayToggle.classList.add("is-playing");
      lbPlayToggle.textContent = "⏸ 暂停放映";
    }
    resetProgressBar(true);
    slideTimer = setInterval(function () {
      currentIndex = (currentIndex + 1) % currentSlides.length;
      renderSlide();
      resetProgressBar(true);
    }, SLIDE_INTERVAL_MS);
  }

  function openSlides(slides, startIdx, autoPlay) {
    if (!lightbox || !slides.length) return;
    currentSlides = slides;
    currentIndex = startIdx >= 0 && startIdx < slides.length ? startIdx : 0;

    renderSlide();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    if (autoPlay && currentSlides.length > 1) {
      startSlideshow();
    } else {
      stopSlideshow();
    }
  }

  function openLightboxForItems(list, targetItem, autoPlay) {
    if (!list.length) return;
    const idx = targetItem ? list.indexOf(targetItem) : 0;
    openSlides(list.map(itemToSlide), idx >= 0 ? idx : 0, autoPlay);
  }

  function closeLightbox() {
    if (!lightbox) return;
    stopSlideshow();
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function stepSlide(delta) {
    if (currentSlides.length <= 1) return;
    currentIndex = (currentIndex + delta + currentSlides.length) % currentSlides.length;
    renderSlide();
    if (isPlaying) {
      startSlideshow();
    }
  }

  // 在捕获阶段拦截画廊内部 Chirpy 自动注入的 a.popup 链接，防止与专属画展灯箱双弹冲突
  studio.addEventListener(
    "click",
    function (e) {
      const popupLink = e.target.closest("a.popup");
      if (!popupLink) return;
      e.preventDefault();
      e.stopPropagation();

      const item = popupLink.closest(".art-item");
      if (item) {
        openLightboxForItems(getVisibleItems(), item, false);
        return;
      }

      const coverBtn = popupLink.closest(".art-album-cover-btn");
      if (coverBtn) {
        openSlides(
          [
            {
              src: coverBtn.getAttribute("data-cover-src") || "",
              title: coverBtn.getAttribute("data-cover-title") || "画本封面",
              meta: coverBtn.getAttribute("data-cover-meta") || "",
              url: "",
            },
          ],
          0,
          false
        );
      }
    },
    true
  );

  // 点击画框打开专属画展灯箱（仅放行「看故事」链接）
  items.forEach(function (item) {
    const frame = item.querySelector(".art-frame");
    if (!frame) return;
    frame.addEventListener("click", function (e) {
      if (e.target.closest(".art-story-link")) return;
      openLightboxForItems(getVisibleItems(), item, false);
    });
  });

  // 点击画本封面缩略图可全屏查看封面
  albumCoverBtns.forEach(function (btn) {
    function openCover(e) {
      if (e && e.target && e.target.closest("a.popup")) {
        e.preventDefault();
        e.stopPropagation();
      }
      openSlides(
        [
          {
            src: btn.getAttribute("data-cover-src") || "",
            title: btn.getAttribute("data-cover-title") || "画本封面",
            meta: btn.getAttribute("data-cover-meta") || "",
            url: "",
          },
        ],
        0,
        false
      );
    }
    btn.addEventListener("click", openCover);
    btn.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openCover(e);
      }
    });
  });

  // 各画本独立「放映本册」按钮
  albumPlayBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const alb = btn.getAttribute("data-play-album") || "";
      const list = getVisibleItems(alb);
      if (list.length) openLightboxForItems(list, list[0], list.length > 1);
    });
  });

  // 顶部「放映画展」和「随机赏画」按钮
  if (slideshowBtn) {
    slideshowBtn.addEventListener("click", function () {
      const visible = getVisibleItems();
      if (visible.length) openLightboxForItems(visible, visible[0], visible.length > 1);
    });
  }

  if (randomBtn) {
    randomBtn.addEventListener("click", function () {
      const visible = getVisibleItems();
      if (!visible.length) return;
      const pick = visible[Math.floor(Math.random() * visible.length)];
      openLightboxForItems(visible, pick, false);
    });
  }

  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", function () { stepSlide(-1); });
  if (lbNext) lbNext.addEventListener("click", function () { stepSlide(1); });
  if (lbPlayToggle) {
    lbPlayToggle.addEventListener("click", function () {
      if (isPlaying) stopSlideshow();
      else startSlideshow();
    });
  }

  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox || e.target.classList.contains("art-lb-stage")) {
        closeLightbox();
      }
    });

    // 移动端左右滑动切画
    let touchStartX = 0;
    lightbox.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
      }
    }, { passive: true });

    lightbox.addEventListener("touchend", function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 48) {
        stepSlide(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  // 键盘快捷键支持
  document.addEventListener("keydown", function (e) {
    if (!lightbox || !lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    else if (e.key === "ArrowLeft") stepSlide(-1);
    else if (e.key === "ArrowRight") stepSlide(1);
    else if (e.key === " ") {
      e.preventDefault();
      if (isPlaying) stopSlideshow();
      else startSlideshow();
    }
  });

  // 初始化：如果从首页画本架带 ?album=... 参数跳转而来，自动打开对应画本展厅
  let initialAlbum = "all";
  try {
    const params = new URLSearchParams(window.location.search);
    const paramAlbum = params.get("album");
    if (paramAlbum) initialAlbum = paramAlbum;
  } catch (e) {}

  selectAlbum(initialAlbum, false);
})();
