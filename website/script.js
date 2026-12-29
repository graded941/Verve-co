(() => {
  // Progressive enhancement: page content and navigation stay usable if JS fails.
  const root = document.documentElement;
  const menuBtn = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");

  if (menuBtn && nav) {
    root.classList.add("js-nav");
    menuBtn.hidden = false;

    const setOpen = (open) => {
      menuBtn.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    };

    menuBtn.addEventListener("click", () => {
      const next = menuBtn.getAttribute("aria-expanded") !== "true";
      setOpen(next);
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (window.matchMedia("(max-width: 820px)").matches) {
          setOpen(false);
        }
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        menuBtn.focus();
      }
    });

    const mq = window.matchMedia("(min-width: 821px)");
    mq.addEventListener("change", (event) => {
      if (event.matches) setOpen(false);
    });
  }

  // Client-side inquiry notes builder (never sends data to a server).
  const form = document.getElementById("brief-form");
  const output = document.getElementById("brief-output");
  const copyBtn = document.getElementById("copy-brief");
  const statusEl = document.getElementById("brief-status");

  if (form && output && copyBtn && statusEl) {
    const buildNotes = () => {
      const stage = form.querySelector('input[name="stage"]:checked')?.value || "To be discussed";
      const business = form.querySelector("#brief-business")?.value.trim() || "(add business type & location)";
      const need = form.querySelector("#brief-need")?.value.trim() || "(describe what you want to launch, update, or scope)";

      return [
        "Verve&Co — Project inquiry notes",
        `Starting step: ${stage}`,
        `Business: ${business}`,
        `Need: ${need}`,
        "Please confirm current scope, availability, and KES pricing."
      ].join("\n");
    };

    const updatePreview = () => {
      output.value = buildNotes();
      statusEl.textContent = "";
    };

    form.addEventListener("input", updatePreview);
    form.addEventListener("change", updatePreview);
    updatePreview();

    copyBtn.addEventListener("click", async () => {
      updatePreview();
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(output.value);
        } else {
          output.focus();
          output.select();
          document.execCommand("copy");
        }
        statusEl.textContent = "Notes copied locally. Not sent—share once the live contact is posted.";
      } catch {
        output.focus();
        output.select();
        statusEl.textContent = "Select and copy the notes preview below.";
      }
    });
  }
})();
