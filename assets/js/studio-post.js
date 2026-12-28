(function () {
  "use strict";

  const mainImg = document.getElementById("artworkMainImg");
  const trigger = document.getElementById("artworkZoomTrigger");
  const modal = document.getElementById("artworkZoomModal");
  const zoomImg = document.getElementById("artworkZoomImg");
  const zoomStage = document.getElementById("artworkZoomStage");
  const zoomClose = document.getElementById("artworkZoomClose");
  const hintEl = document.getElementById("artworkZoomHint");

  // 1. 详情页主画作：先由浏览器缓存中的缩略图 0ms 秒显，再在后台无感升级为高清 WebP
  if (mainImg) {
    const hdSrc = mainImg.getAttribute("data-hd-src");
    const currentSrc = mainImg.getAttribute("src");

    if (hdSrc && hdSrc !== currentSrc) {
      const upgrade = function () {
        const loader = new Image();
        loader.decoding = "async";
        loader.src = hdSrc;

        const applyHd = function () {
          mainImg.src = hdSrc;
          mainImg.classList.add("is-hd-ready");
          if (zoomImg) zoomImg.src = hdSrc;
          if (hintEl) hintEl.textContent = "高清画质已就绪 · 点击画作可全屏细看笔触";
        };

        if (loader.complete && loader.naturalWidth > 0) {
          applyHd();
        } else {
          loader.onload = function () {
            if (typeof loader.decode === "function") {
              loader.decode().then(applyHd).catch(applyHd);
            } else {
              applyHd();
            }
          };
        }
      };

      // 让首屏先完成一帧绘制后再启动后台高清升级，绝不抢占首屏
      if (document.readyState === "complete") {
        upgrade();
      } else {
        window.requestAnimationFrame(function () {
          setTimeout(upgrade, 40);
        });
      }
    }
  }

  // 2. 点击详情页画作弹出全屏细赏弹窗（优先展示高清 WebP，垫底缩略图零白屏）
  function openZoom() {
    if (!modal || !trigger) return;
    const hdSrc = trigger.getAttribute("data-hd-src");
    if (zoomImg && hdSrc && zoomImg.getAttribute("src") !== hdSrc) {
      const pre = new Image();
      pre.src = hdSrc;
      pre.onload = function () {
        zoomImg.src = hdSrc;
      };
    }
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeZoom() {
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  if (trigger) {
    trigger.addEventListener("click", openZoom);
    trigger.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openZoom();
      }
    });
  }

  if (zoomClose) zoomClose.addEventListener("click", closeZoom);
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target === zoomStage) {
        closeZoom();
      }
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal && modal.classList.contains("is-open")) {
      closeZoom();
    }
  });

  // 3. 相关作品 / 上下篇 / 返回画廊的轻触预取（Touch/Hover Prefetch）
  const prefetched = new Set();
  function prefetchUrl(href) {
    if (!href || prefetched.has(href)) return;
    try {
      const url = new URL(href, window.location.origin);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      prefetched.add(href);
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.as = "document";
      link.href = url.href;
      document.head.appendChild(link);
    } catch (e) {}
  }

  function bindPrefetch(selector) {
    document.querySelectorAll(selector).forEach(function (a) {
      const handler = function () {
        prefetchUrl(a.getAttribute("href"));
      };
      a.addEventListener("touchstart", handler, { passive: true, once: true });
      a.addEventListener("pointerenter", handler, { passive: true, once: true });
    });
  }

  bindPrefetch(".artwork-back-link, #related-posts a, .post-navigation a");
})();
