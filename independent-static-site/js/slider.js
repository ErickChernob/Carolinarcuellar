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

    // Deliberately keep the mask/slide layout model Webflow's own CSS already
    // defines (mask: display:block + white-space:nowrap; slide: inline-block,
    // width:100%) rather than switching to flex. Several pages size the
    // slider/mask height via percentage-of-auto chains (e.g. .slider-2 is
    // height:auto, .mask-2 is height:100%) that only resolve correctly with
    // that original inline-block content-flow model; forcing display:flex
    // here collapsed those heights to 0 in testing.
    mask.style.transition = "transform " + duration + "ms " + easing;
    mask.style.willChange = "transform";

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

    function render() {
      mask.style.transform = "translateX(-" + current * 100 + "%)";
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
