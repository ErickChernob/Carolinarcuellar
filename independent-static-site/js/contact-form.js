/*
 * Contact form handling.
 *
 * The original export relied on Webflow's own hosted form-processing
 * backend (identified only by data-wf-page-id/data-wf-element-id, with
 * no explicit `action`). That backend does not exist outside Webflow
 * hosting, so submitting the form as exported would silently do nothing
 * on a standard Apache host.
 *
 * This site has no server-side mail handler (no PHP mail server is
 * configured), so this script builds a `mailto:` link from the filled
 * fields and hands off to the visitor's own email client. The native
 * `action="mailto:..."` attribute on the <form> (see contacto.html)
 * is the no-JS fallback, so the form still degrades to a working,
 * if less prefilled, email submission if JavaScript is unavailable.
 */
(function () {
  "use strict";

  function buildMailto(form) {
    var name = (form.querySelector('[name="name"]') || {}).value || "";
    var celular = (form.querySelector('[name="celular"]') || {}).value || "";
    var email = (form.querySelector('[name="email"]') || {}).value || "";
    var message = (form.querySelector('[name="message"]') || {}).value || "";

    var subject = "Contacto desde carolinarcuellar.com - " + name;
    var bodyLines = [
      "Nombre: " + name,
      "Celular: " + celular,
      "Email: " + email,
      "",
      "Mensaje:",
      message,
    ];

    var mailto =
      "mailto:carolina.rcuellar@gmail.com" +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(bodyLines.join("\n"));

    return mailto;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var form = document.getElementById("email-form");
    if (!form) return;

    var doneBlock = document.querySelector(".w-form-done");
    var failBlock = document.querySelector(".w-form-fail");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (failBlock) failBlock.style.display = "none";

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      try {
        window.location.href = buildMailto(form);
        if (doneBlock) {
          form.style.display = "none";
          doneBlock.style.display = "block";
        }
      } catch (err) {
        if (failBlock) failBlock.style.display = "block";
      }
    });
  });
})();
