/*
 * Gallery lightbox, replacing Webflow's `.w-lightbox` runtime.
 * Reuses Webflow's own `.w-lightbox-*` CSS (already shipped in
 * css/webflow.css) so the rebuilt lightbox looks identical to the
 * original without any new stylesheet rules. Reads the same inline
 * `<script type="application/json" class="w-json">` metadata Webflow
 * already exported next to every gallery image.
 */
(function () {
  "use strict";

  var backdrop, container, viewEl, frameEl, figureEl, imgEl, stripEl, closeBtn, leftBtn, rightBtn;
  var currentGroup = [];
  var currentIndex = 0;
  var built = false;

  function buildLightboxDom() {
    if (built) return;
    built = true;

    backdrop = document.createElement("div");
    backdrop.className = "w-lightbox-backdrop";
    backdrop.setAttribute("data-lightbox-backdrop", "");

    container = document.createElement("div");
    container.className = "w-lightbox-container";
    container.tabIndex = 0;

    var content = document.createElement("div");
    content.className = "w-lightbox-content";

    viewEl = document.createElement("div");
    viewEl.className = "w-lightbox-view w-lightbox-group";

    frameEl = document.createElement("div");
    frameEl.className = "w-lightbox-frame";

    figureEl = document.createElement("figure");
    figureEl.className = "w-lightbox-figure";

    imgEl = document.createElement("img");
    imgEl.className = "w-lightbox-img w-lightbox-image";

    figureEl.appendChild(imgEl);
    frameEl.appendChild(figureEl);
    viewEl.appendChild(frameEl);
    content.appendChild(viewEl);

    leftBtn = document.createElement("div");
    leftBtn.className = "w-lightbox-control w-lightbox-left";
    leftBtn.setAttribute("role", "button");
    leftBtn.setAttribute("tabindex", "0");
    leftBtn.setAttribute("aria-label", "Imagen anterior");

    rightBtn = document.createElement("div");
    rightBtn.className = "w-lightbox-control w-lightbox-right";
    rightBtn.setAttribute("role", "button");
    rightBtn.setAttribute("tabindex", "0");
    rightBtn.setAttribute("aria-label", "Siguiente imagen");

    closeBtn = document.createElement("div");
    closeBtn.className = "w-lightbox-control w-lightbox-close";
    closeBtn.setAttribute("role", "button");
    closeBtn.setAttribute("tabindex", "0");
    closeBtn.setAttribute("aria-label", "Cerrar");

    stripEl = document.createElement("div");
    stripEl.className = "w-lightbox-strip";

    container.appendChild(content);
    container.appendChild(leftBtn);
    container.appendChild(rightBtn);
    container.appendChild(closeBtn);
    container.appendChild(stripEl);
    backdrop.appendChild(container);
    document.body.appendChild(backdrop);

    function onActivate(el, handler) {
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        handler();
      });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          handler();
        }
      });
    }

    onActivate(leftBtn, function () {
      show(currentIndex - 1);
    });
    onActivate(rightBtn, function () {
      show(currentIndex + 1);
    });
    onActivate(closeBtn, function () {
      closeLightbox();
    });
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) {
        closeLightbox();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (!isOpen()) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") show(currentIndex - 1);
      if (e.key === "ArrowRight") show(currentIndex + 1);
    });
  }

  function isOpen() {
    return backdrop && backdrop.classList.contains("lightbox-open");
  }

  function renderStrip() {
    stripEl.innerHTML = "";
    if (currentGroup.length < 2) return;
    currentGroup.forEach(function (item, i) {
      var thumbWrap = document.createElement("div");
      thumbWrap.className = "w-lightbox-item";
      var thumb = document.createElement("div");
      thumb.className = "w-lightbox-thumbnail" + (i === currentIndex ? " w-lightbox-active" : "");
      var thumbImg = document.createElement("img");
      thumbImg.className = "w-lightbox-thumbnail-image w-lightbox-tall";
      thumbImg.src = item.src;
      thumbImg.alt = "";
      thumb.appendChild(thumbImg);
      thumbWrap.appendChild(thumb);
      thumbWrap.setAttribute("role", "button");
      thumbWrap.setAttribute("tabindex", "0");
      thumbWrap.setAttribute("aria-label", "Mostrar imagen " + (i + 1) + " de " + currentGroup.length);
      thumbWrap.addEventListener("click", function () {
        show(i);
      });
      thumbWrap.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          show(i);
        }
      });
      stripEl.appendChild(thumbWrap);
    });
  }

  function show(index) {
    if (currentGroup.length === 0) return;
    currentIndex = (index + currentGroup.length) % currentGroup.length;
    var item = currentGroup[currentIndex];
    imgEl.src = item.src;
    imgEl.alt = item.alt || "";
    leftBtn.style.display = currentGroup.length > 1 ? "" : "none";
    rightBtn.style.display = currentGroup.length > 1 ? "" : "none";
    stripEl.querySelectorAll(".w-lightbox-thumbnail").forEach(function (el, i) {
      el.classList.toggle("w-lightbox-active", i === currentIndex);
    });
  }

  function openLightbox(group, startIndex) {
    buildLightboxDom();
    currentGroup = group;
    renderStrip();
    show(startIndex);
    backdrop.classList.add("lightbox-open");
    backdrop.style.opacity = "1";
    backdrop.style.display = "block";
    // .w-lightbox-view ships with opacity:0 in webflow.css — Webflow's own
    // runtime sets this to 1 once the lightbox opens, but this replacement
    // never did, leaving the (fully loaded, correctly sized) image invisible
    // behind the backdrop.
    viewEl.style.opacity = "1";
    document.body.classList.add("w-lightbox-noscroll");
    container.focus();
  }

  function closeLightbox() {
    if (!backdrop) return;
    backdrop.classList.remove("lightbox-open");
    backdrop.style.opacity = "0";
    backdrop.style.display = "none";
    document.body.classList.remove("w-lightbox-noscroll");
  }

  function parseItem(link) {
    var jsonScript = link.querySelector("script.w-json");
    var img = link.querySelector("img");
    var data = null;
    if (jsonScript) {
      try {
        data = JSON.parse(jsonScript.textContent);
      } catch (err) {
        data = null;
      }
    }
    var src = img ? img.currentSrc || img.getAttribute("src") : null;
    var group = "default";
    if (data && data.group) group = data.group;
    if (data && data.items && data.items[0] && data.items[0].url) {
      src = data.items[0].url;
    }
    return {
      src: src,
      alt: img ? img.getAttribute("alt") || "" : "",
      group: group,
    };
  }

  document.addEventListener("DOMContentLoaded", function () {
    var links = Array.prototype.slice.call(document.querySelectorAll("a.w-lightbox"));
    if (links.length === 0) return;

    var parsed = links.map(parseItem);
    var groups = {};
    parsed.forEach(function (item, i) {
      if (!groups[item.group]) groups[item.group] = [];
      groups[item.group].push(i);
    });

    links.forEach(function (link, i) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        var item = parsed[i];
        var indicesInGroup = groups[item.group];
        var groupItems = indicesInGroup.map(function (idx) {
          return parsed[idx];
        });
        var startIndex = indicesInGroup.indexOf(i);
        openLightbox(groupItems, startIndex);
      });
    });
  });
})();
