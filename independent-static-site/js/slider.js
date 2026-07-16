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

    function render(previous) {
      slides.forEach(function (slide, i) {
        // offsetFor()'s shortest-path wraparound is recomputed fresh
        // against the new `current` on every call, independent of where a
        // given slide was parked before. For any slide that isn't one of
        // the two actually changing places (the outgoing/previous slide
        // and the incoming/new current), that recomputation can flip its
        // target from one off-screen extreme to the opposite one (e.g.
        // -300% to +400%) — a much larger distance than the ~100% the two
        // real slides travel. Since all slides share the same transition
        // duration, that parked slide would animate 7x faster than the
        // visible ones and sweep straight across the viewport as a brief
        // flash/streak, even though it was never meant to be part of this
        // transition. Only animate the slide(s) actually involved; snap
        // every other (still off-screen) slide to its new resting spot
        // instantly, with no transition.
        var isActive = i === current || i === previous;
        slide.style.transition = isActive ? "transform " + duration + "ms " + easing : "none";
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
      var previous = current;
      if (infinite) {
        current = (index + slides.length) % slides.length;
      } else {
        current = Math.min(Math.max(index, 0), slides.length - 1);
      }
      render(previous);
    }

    function next() {
      goTo(current + 1);
    }

    function prev() {
      goTo(current - 1);
    }

    // A single fixed-delay setInterval looks simple, but hover pause/resume
    // (mouseenter/mouseleave below) called stopAutoplay()+startAutoplay()
    // in a way that always threw away however much of the current delay
    // had already elapsed and started a brand new full-length countdown
    // from scratch on every resume. Anything that visually overlaps the
    // slider and causes the pointer to cross its DOM boundary repeatedly
    // (e.g. the homepage's centered logo, which sits on top of the slider
    // but is a sibling element, not a descendant, so moving across that
    // edge fires mouseleave/mouseenter on the slider root) then keeps
    // resetting the wait, producing irregular, unpredictable gaps between
    // advances instead of a steady interval. It was also not guarded
    // against being called twice in a row without an intervening stop,
    // which — under any real-world sequence that fires two "enter"-type
    // events back to back — would leak a second, independently-phased
    // timer running alongside the first, producing exactly the kind of
    // "two quick advances, then a long pause" beat pattern a pair of
    // same-period-but-offset timers produces.
    //
    // Track remaining time explicitly instead: stopping records how much
    // of the current wait was left, and starting resumes from there
    // rather than restarting the full delay. startAutoplay() is also now
    // idempotent (a no-op while a timer is already pending), so no
    // sequence of calls can ever leak a second timer.
    var remaining = delay;
    var tickStartedAt = null;

    function startAutoplay() {
      if (!autoplay || slides.length < 2 || timer) return;
      tickStartedAt = Date.now();
      timer = window.setTimeout(function () {
        timer = null;
        remaining = delay;
        next();
        startAutoplay();
      }, remaining);
    }

    function stopAutoplay() {
      if (timer) {
        window.clearTimeout(timer);
        timer = null;
        remaining = Math.max(delay - (Date.now() - tickStartedAt), 0);
      }
    }

    // Explicit user interaction (arrows, dots, swipe) should always hand
    // back a full, fresh interval before the next auto-advance, unlike the
    // hover pause/resume above which resumes the interrupted countdown.
    function restartAutoplay() {
      stopAutoplay();
      remaining = delay;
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
