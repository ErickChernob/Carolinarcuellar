/*
 * Generic slider, replicating Webflow's `.w-slider` runtime behavior
 * (used for the homepage hero slider and the gallery-hub cover sliders).
 * Reads the same `data-*` configuration attributes Webflow already wrote
 * into the exported markup, so no HTML changes were required.
 */
(function () {
  "use strict";

  function initSlider(root) {
    var mask = root.querySelector(".w-slider-mask");
    if (!mask) return;
    var slides = Array.prototype.slice.call(mask.children).filter(function (el) {
      return el.classList.contains("w-slide");
    });
    if (slides.length === 0) return;

    var leftArrow = root.querySelector(".w-slider-arrow-left");
    var rightArrow = root.querySelector(".w-slider-arrow-right");
    var navContainer = root.querySelector(".w-slider-nav");

    var autoplay = root.getAttribute("data-autoplay") === "true";
    var delay = parseInt(root.getAttribute("data-delay"), 10) || 4000;
    var duration = parseInt(root.getAttribute("data-duration"), 10) || 500;
    var easing = root.getAttribute("data-easing") || "ease";
    var infinite = root.getAttribute("data-infinite") !== "false";
    var disableSwipe = root.getAttribute("data-disable-swipe") === "true";

    var current = 0;
    var timer = null;
    var dots = [];

    // Each slide is individually positioned/animated (position:absolute,
    // its own transform) rather than laying slides out side-by-side via
    // inline-block + white-space:nowrap and sliding a shared mask.
    //
    // That side-by-side approach (closer to Webflow's own default CSS)
    // was tried first, but hits a real Chromium rendering bug: only the
    // slide that is first in DOM order at layout time gets its
    // background-image painted; every other slide — despite having a
    // fully resolved, successfully-decoded background-image and correct
    // computed position after the transform — never paints until forced
    // to become the first DOM child. Confirmed this is specifically about
    // pre-transform layout position (not image loading/decoding, not a
    // stale-paint/compositing issue fixable with will-change or a forced
    // reflow): promoting a later slide to be the first DOM child renders
    // it correctly immediately.
    //
    // Anchoring every slide at the mask's origin (position:absolute;
    // top:0; left:0) so none of them sit outside the mask's pre-transform
    // bounds avoids the bug entirely, while keeping the same visual
    // slide/push transition (each slide's own transform, not the mask's,
    // now carries the animation).
    // Some pages size the mask via a content-based auto-height chain
    // (e.g. .slider-2 is height:auto, .mask-2 is height:100% of that) that
    // depends on the slides still being in normal document flow. Taking
    // them out of flow via position:absolute below would collapse that
    // chain to 0 height, so capture the mask's natural in-flow height
    // first and lock it in explicitly before repositioning anything.
    //
    // Use offsetHeight, not getBoundingClientRect().height: some sliders
    // (the homepage hero) sit inside an ancestor rotated 90deg via CSS
    // transform, and getBoundingClientRect reports the post-transform,
    // screen-space box (width/height swapped relative to local CSS
    // layout space), which would lock in the wrong axis. offsetHeight
    // always reflects the element's own local layout box, unaffected by
    // any ancestor transform.
    var naturalHeight = mask.offsetHeight;
    if (naturalHeight > 0) {
      mask.style.height = naturalHeight + "px";
    }

    mask.style.position = mask.style.position || "relative";
    slides.forEach(function (slide) {
      slide.style.position = "absolute";
      slide.style.top = "0";
      slide.style.left = "0";
      slide.style.width = "100%";
      slide.style.height = "100%";
      slide.style.transition = "transform " + duration + "ms " + easing;
      slide.style.willChange = "transform";
      // Force each slide onto its own stable GPU compositor layer with a
      // real 3D transform. Without this, a slide that both sits inside a
      // statically-rotated ancestor (the homepage hero's rotate(90deg)
      // full-bleed trick) and is itself animated via a large, full-viewport
      // background-image can show brief horizontal tearing/scan-line
      // artifacts mid-transition — the compositor re-rasterizes the huge
      // rotated bitmap in tiles each frame instead of just repositioning a
      // cached layer. backface-visibility:hidden avoids a matching seam
      // artifact on the counter-rotated content inside each slide.
      slide.style.backfaceVisibility = "hidden";
    });

    function activateOnEnterOrSpace(el, handler) {
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handler();
        }
      });
    }

    if (navContainer) {
      slides.forEach(function (_, i) {
        var dot = document.createElement("div");
        dot.className = "w-slider-dot" + (i === 0 ? " w-active" : "");
        dot.setAttribute("role", "button");
        dot.setAttribute("tabindex", "0");
        dot.setAttribute("aria-label", "Mostrar diapositiva " + (i + 1));
        var activateDot = function () {
          goTo(i);
          restartAutoplay();
        };
        dot.addEventListener("click", activateDot);
        activateOnEnterOrSpace(dot, activateDot);
        navContainer.appendChild(dot);
        dots.push(dot);
      });
    }

    function offsetFor(i) {
      var diff = i - current;
      if (infinite) {
        // Shortest signed distance around the loop, so wrapping from the
        // last slide to the first (or vice versa) animates the short way
        // instead of sliding all the way back across every slide.
        var n = slides.length;
        if (diff > n / 2) diff -= n;
        if (diff < -n / 2) diff += n;
      }
      return diff;
    }

    function render() {
      slides.forEach(function (slide, i) {
        // translate3d (not translateX) so the browser commits this to a
        // real 3D compositor layer rather than a cheaper 2D-only repaint
        // path — see the backfaceVisibility comment above for why that
        // matters here.
        slide.style.transform = "translate3d(" + offsetFor(i) * 100 + "%, 0, 0)";
      });
      dots.forEach(function (dot, i) {
        dot.classList.toggle("w-active", i === current);
      });
    }

    function goTo(index) {
      if (infinite) {
        current = (index + slides.length) % slides.length;
      } else {
        current = Math.min(Math.max(index, 0), slides.length - 1);
      }
      render();
    }

    function next() {
      goTo(current + 1);
    }

    function prev() {
      goTo(current - 1);
    }

    function startAutoplay() {
      if (!autoplay || slides.length < 2) return;
      timer = window.setInterval(next, delay);
    }

    function stopAutoplay() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function restartAutoplay() {
      stopAutoplay();
      startAutoplay();
    }

    if (leftArrow) {
      leftArrow.setAttribute("role", "button");
      leftArrow.setAttribute("tabindex", "0");
      leftArrow.setAttribute("aria-label", "Diapositiva anterior");
      var activatePrev = function () {
        prev();
        restartAutoplay();
      };
      leftArrow.addEventListener("click", activatePrev);
      activateOnEnterOrSpace(leftArrow, activatePrev);
    }
    if (rightArrow) {
      rightArrow.setAttribute("role", "button");
      rightArrow.setAttribute("tabindex", "0");
      rightArrow.setAttribute("aria-label", "Siguiente diapositiva");
      var activateNext = function () {
        next();
        restartAutoplay();
      };
      rightArrow.addEventListener("click", activateNext);
      activateOnEnterOrSpace(rightArrow, activateNext);
    }

    // Basic touch swipe support.
    if (!disableSwipe) {
      var touchStartX = null;
      mask.addEventListener(
        "touchstart",
        function (e) {
          touchStartX = e.touches[0].clientX;
        },
        { passive: true }
      );
      mask.addEventListener(
        "touchend",
        function (e) {
          if (touchStartX === null) return;
          var dx = e.changedTouches[0].clientX - touchStartX;
          if (Math.abs(dx) > 40) {
            if (dx < 0) {
              next();
            } else {
              prev();
            }
            restartAutoplay();
          }
          touchStartX = null;
        },
        { passive: true }
      );
    }

    // Pause autoplay while the pointer is over the slider (mirrors typical Webflow behavior).
    root.addEventListener("mouseenter", stopAutoplay);
    root.addEventListener("mouseleave", startAutoplay);

    render();
    startAutoplay();
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".w-slider").forEach(initSlider);
  });
})();
