(function () {
  "use strict";

  const studio = document.getElementById("artStudio");
  if (!studio) return;

  const masonry = document.getElementById("artMasonry");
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

  const STORAGE_STYLE = "ruilin_art_gallery_style";
  const STORAGE_NIGHT = "ruilin_art_gallery_night";
  const SLIDE_INTERVAL_MS = 4500;

  const TAPE_PALETTE = [
    "rgba(255, 173, 173, 0.78)",
    "rgba(255, 214, 165, 0.80)",
    "rgba(202, 255, 191, 0.78)",
    "rgba(155, 246, 255, 0.76)",
    "rgba(189, 178, 255, 0.78)",
    "rgba(255, 198, 255, 0.76)",
  ];

  // 为每张画赋予稳定的俏皮倾斜角与和纸胶带配色（拍立得模式生效）
  items.forEach(function (item, idx) {
    const angles = [-1.6, 1.3, -0.9, 1.7, -1.2, 0.8];
    const tapeRots = [-4, 3, -2, 4, -3, 2];
    item.style.setProperty("--card-rot", angles[idx % angles.length] + "deg");
    item.style.setProperty("--tape-rot", tapeRots[idx % tapeRots.length] + "deg");
    item.style.setProperty("--tape-color", TAPE_PALETTE[idx % TAPE_PALETTE.length]);
  });

  // 1. 动态适配列数（作品少时同样饱满居中）
  function updateColumns() {
    if (!masonry) return;
    const visible = getVisibleItems().length;
    if (visible <= 1) {
      masonry.setAttribute("data-cols", "1");
    } else if (visible === 2) {
      masonry.setAttribute("data-cols", "2");
    } else {
      masonry.setAttribute("data-cols", "3");
    }
    if (emptyHint) {
      emptyHint.classList.toggle("is-visible", visible === 0);
    }
  }

  function getVisibleItems() {
    return items.filter(function (el) {
      return !el.classList.contains("is-hidden");
    });
  }

  // 2. 展厅风格切换（美术馆画框 / 手账拍立得 / 极简瀑布流）
  function setGalleryStyle(style) {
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
    if (savedStyle && ["museum", "polaroid", "minimal"].indexOf(savedStyle) !== -1) {
      setGalleryStyle(savedStyle);
    }
  } catch (e) {}

  // 3. 夜间展厅射灯开关
  function setNightMode(isNight) {
    studio.classList.toggle("is-night", isNight);
    if (nightBtn) {
      nightBtn.classList.toggle("is-night-active", isNight);
      nightBtn.textContent = isNight ? "☀️ 开灯看画" : "🌙 夜间射灯";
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

  // 4. 标签实时筛选
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const tag = btn.getAttribute("data-tag");
      filterBtns.forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      items.forEach(function (item) {
        if (tag === "all") {
          item.classList.remove("is-hidden");
        } else {
          const itemTags = (item.getAttribute("data-tags") || "").split("|");
          item.classList.toggle("is-hidden", itemTags.indexOf(tag) === -1);
        }
      });
      updateColumns();
    });
  });

  // 5. 桌面端 3D 悬浮倾斜 + 动态光泽效果
  const supportsHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (supportsHover) {
    items.forEach(function (item) {
      const frame = item.querySelector(".art-frame");
      if (!frame) return;

      frame.addEventListener("mousemove", function (e) {
        const rect = frame.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rotY = (px - 0.5) * 10;
        const rotX = (0.5 - py) * 10;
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

  // 6. 全屏沉浸式画展灯箱 + 自动幻灯片放映
  let currentList = [];
  let currentIndex = 0;
  let slideTimer = null;
  let isPlaying = false;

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
    if (!currentList.length || !lbImgHost) return;
    const item = currentList[currentIndex];
    const src = item.getAttribute("data-src");
    const title = item.getAttribute("data-title") || "";
    const date = item.getAttribute("data-date") || "";
    const tags = (item.getAttribute("data-tags") || "")
      .split("|")
      .filter(Boolean)
      .map(function (t) {
        return "#" + t;
      })
      .join("  ");
    const url = item.getAttribute("data-url") || "#";

    lbImgHost.innerHTML = "";
    const img = document.createElement("img");
    img.src = src;
    img.alt = title;
    lbImgHost.appendChild(img);

    if (lbTitle) lbTitle.textContent = title;
    if (lbMeta) lbMeta.textContent = [date, tags].filter(Boolean).join("  ·  ");
    if (lbCounter) lbCounter.textContent = currentIndex + 1 + " / " + currentList.length;
    if (lbStoryLink) lbStoryLink.setAttribute("href", url);

    if (lbPrev) lbPrev.style.display = currentList.length > 1 ? "" : "none";
    if (lbNext) lbNext.style.display = currentList.length > 1 ? "" : "none";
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
    if (currentList.length <= 1) return;
    stopSlideshow();
    isPlaying = true;
    if (lbPlayToggle) {
      lbPlayToggle.classList.add("is-playing");
      lbPlayToggle.textContent = "⏸ 暂停放映";
    }
    resetProgressBar(true);
    slideTimer = setInterval(function () {
      currentIndex = (currentIndex + 1) % currentList.length;
      renderSlide();
      resetProgressBar(true);
    }, SLIDE_INTERVAL_MS);
  }

  function openLightbox(targetItem, autoPlay) {
    if (!lightbox) return;
    currentList = getVisibleItems();
    if (!currentList.length) return;
    const idx = currentList.indexOf(targetItem);
    currentIndex = idx >= 0 ? idx : 0;

    renderSlide();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    if (autoPlay && currentList.length > 1) {
      startSlideshow();
    } else {
      stopSlideshow();
    }
  }

  function closeLightbox() {
    if (!lightbox) return;
    stopSlideshow();
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function stepSlide(delta) {
    if (currentList.length <= 1) return;
    currentIndex = (currentIndex + delta + currentList.length) % currentList.length;
    renderSlide();
    if (isPlaying) {
      startSlideshow();
    }
  }

  // 点击画框打开灯箱（点「看故事」链接时正常跳转）
  items.forEach(function (item) {
    const frame = item.querySelector(".art-frame");
    if (!frame) return;
    frame.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      openLightbox(item, false);
    });
  });

  // 顶部「放映画展」和「随机赏画」按钮
  if (slideshowBtn) {
    slideshowBtn.addEventListener("click", function () {
      const visible = getVisibleItems();
      if (visible.length) openLightbox(visible[0], true);
    });
  }

  if (randomBtn) {
    randomBtn.addEventListener("click", function () {
      const visible = getVisibleItems();
      if (!visible.length) return;
      const pick = visible[Math.floor(Math.random() * visible.length)];
      openLightbox(pick, false);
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

  // 初始化列数
  updateColumns();
})();
