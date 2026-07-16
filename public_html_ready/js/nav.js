/*
 * Mobile navigation toggle.
 * Recreates Webflow's data-collapse nav behavior (open/close hamburger menu)
 * without any Webflow runtime. CSS already hides `.w-nav-menu` and shows
 * `.w-nav-button` below the configured breakpoint (see css/webflow.css),
 * this script only handles the open/close interaction.
 */
(function () {
  "use strict";

  function initNav(navbar) {
    var button = navbar.querySelector(".w-nav-button");
    var menu = navbar.querySelector(".w-nav-menu");
    if (!button || !menu) return;

    button.setAttribute("role", "button");
    button.setAttribute("tabindex", "0");
    button.setAttribute("aria-label", "Abrir menú de navegación");
    button.setAttribute("aria-expanded", "false");

    function isOpen() {
      return navbar.classList.contains("nav-open");
    }

    function openMenu() {
      navbar.classList.add("nav-open");
      button.classList.add("w--open");
      menu.setAttribute("data-nav-menu-open", "");
      button.setAttribute("aria-expanded", "true");
      button.setAttribute("aria-label", "Cerrar menú de navegación");
    }

    function closeMenu() {
      navbar.classList.remove("nav-open");
      button.classList.remove("w--open");
      menu.removeAttribute("data-nav-menu-open");
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Abrir menú de navegación");
    }

    function toggleMenu() {
      if (isOpen()) {
        closeMenu();
      } else {
        openMenu();
      }
    }

    button.addEventListener("click", toggleMenu);
    button.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleMenu();
      } else if (e.key === "Escape") {
        closeMenu();
      }
    });

    // Close the menu after choosing a link (mirrors typical mobile-nav UX).
    menu.querySelectorAll(".nav-link").forEach(function (link) {
      link.addEventListener("click", function () {
        closeMenu();
      });
    });

    // Close if the viewport is resized back above the collapse breakpoint.
    window.addEventListener("resize", function () {
      if (window.innerWidth > 991 && isOpen()) {
        closeMenu();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".navbar.w-nav").forEach(initNav);
  });
})();
