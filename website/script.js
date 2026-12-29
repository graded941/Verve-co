(() => {
  // Progressive enhancement: page content and navigation stay usable if JS fails.
  const root = document.documentElement;
  const header = document.querySelector(".site-header");
  const menuBtn = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");

  // Sticky header scroll elevation/border state.
  if (header) {
    const syncHeaderState = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    syncHeaderState();
    window.addEventListener("scroll", syncHeaderState, { passive: true });
  }

  // Mobile navigation toggle (progressive enhancement).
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

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Subtle progressive-enhancement scroll reveals (disabled under reduced motion).
  const revealItems = document.querySelectorAll("[data-reveal]");
  if (revealItems.length > 0 && "IntersectionObserver" in window && !reducedMotion.matches) {
    root.classList.add("js-reveal");

    const revealAll = () => {
      revealItems.forEach((el) => el.classList.add("is-revealed"));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    revealItems.forEach((el) => observer.observe(el));

    // Ensure elements never stay hidden if user toggles reduced motion mid-session.
    reducedMotion.addEventListener("change", (event) => {
      if (event.matches) {
        observer.disconnect();
        revealAll();
      }
    });
  }

  // Optional, nonessential contact-sheet depth response on fine-pointer desktop devices.
  const sheet = document.querySelector(".contact-sheet");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  if (sheet && finePointer.matches && !reducedMotion.matches) {
    const maxDeg = 2.6;
    const resetTilt = () => {
      sheet.style.setProperty("--tilt-x", "0deg");
      sheet.style.setProperty("--tilt-y", "0deg");
    };

    sheet.addEventListener("pointermove", (event) => {
      if (reducedMotion.matches || event.pointerType !== "mouse") return;
      const rect = sheet.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      sheet.style.setProperty("--tilt-y", `${(x * maxDeg * 2).toFixed(2)}deg`);
      sheet.style.setProperty("--tilt-x", `${(-y * maxDeg * 2).toFixed(2)}deg`);
    });

    sheet.addEventListener("pointerleave", resetTilt);
    reducedMotion.addEventListener("change", (event) => {
      if (event.matches) resetTilt();
    });
  }

  // Starting Point Finder quiz (pricing.html — zero backend, immediate recommendation).
  const finderForm = document.getElementById("finder-form");
  const finderResult = document.getElementById("finder-result");

  if (finderForm && finderResult) {
    const finderTitle = document.getElementById("finder-rec-title");
    const finderEyebrow = document.getElementById("finder-rec-eyebrow");
    const finderSummary = document.getElementById("finder-rec-summary");
    const finderCaveat = document.getElementById("finder-rec-caveat");
    const finderPackageLink = document.getElementById("finder-rec-package");
    const finderContactLink = document.getElementById("finder-rec-contact");
    const finderResetBtn = document.getElementById("finder-reset");

    const RECOMMENDATIONS = {
      launch: {
        eyebrow: "Recommended starting point · Step 01",
        title: "Digital Launch Pack",
        summary:
          "Best when your brand, mobile website, business profile, and initial social assets are missing or inconsistent. It brings the essentials together in one focused foundation.",
        caveat: "Rates, exact deliverables, and schedule are confirmed in writing before booking.",
        href: "#launch-pack",
        packageLabel: "Jump to Launch Pack",
        contactHref: "contact.html?stage=launch",
      },
      monthly: {
        eyebrow: "Recommended starting point · Step 02",
        title: "Monthly support",
        summary:
          "Best when your logo and basic online presence are already live and you want a steady cadence of posters, short video, and creative updates sized to each month.",
        caveat: "Optional ongoing support. Monthly scope and KES rate are confirmed before booking.",
        href: "#monthly",
        packageLabel: "Jump to Monthly support",
        contactHref: "contact.html?stage=monthly",
      },
      blueprint: {
        eyebrow: "Recommended starting point · Step 03",
        title: "Scoping Blueprint first",
        summary:
          "Best when a manual workflow—like bookings, records, or stock tracking—is slowing your team down. Write the scope, users, data, and cost plan before any coding starts.",
        caveat: "Separate from creative/web packages. Custom builds are quoted only after the blueprint.",
        href: "#blueprint",
        packageLabel: "Jump to Scoping Blueprint",
        contactHref: "contact.html?stage=blueprint",
      },
    };

    const updateFinder = () => {
      const foundation = finderForm.querySelector('input[name="f-foundation"]:checked')?.value || "missing";
      const workflow = finderForm.querySelector('input[name="f-workflow"]:checked')?.value || "no";
      const cadence = finderForm.querySelector('input[name="f-cadence"]:checked')?.value || "once";

      let key = "launch";
      if (workflow === "yes") {
        key = "blueprint";
      } else if (foundation === "ready" && cadence === "ongoing") {
        key = "monthly";
      } else if (foundation === "missing") {
        key = "launch";
      } else if (cadence === "ongoing") {
        key = "monthly";
      }

      const rec = RECOMMENDATIONS[key];
      if (finderEyebrow) finderEyebrow.textContent = rec.eyebrow;
      if (finderTitle) finderTitle.textContent = rec.title;
      if (finderSummary) finderSummary.textContent = rec.summary;
      if (finderCaveat) finderCaveat.textContent = rec.caveat;
      if (finderPackageLink) {
        finderPackageLink.setAttribute("href", rec.href);
        finderPackageLink.textContent = rec.packageLabel;
      }
      if (finderContactLink) {
        finderContactLink.setAttribute("href", rec.contactHref);
      }

      finderResult.setAttribute("data-stage", key);
    };

    finderForm.addEventListener("change", updateFinder);
    if (finderResetBtn) {
      finderResetBtn.addEventListener("click", () => {
        finderForm.reset();
        updateFinder();
      });
    }
    updateFinder();
  }

  // Client-side email draft builder (zero backend; opens user's email app via mailto:).
  const form = document.getElementById("brief-form");
  const output = document.getElementById("brief-output");
  const mailtoBtn = document.getElementById("mailto-brief");
  const copyBtn = document.getElementById("copy-brief");
  const shareBtn = document.getElementById("share-brief");
  const clearBtn = document.getElementById("clear-brief");
  const statusEl = document.getElementById("brief-status");

  if (form && output && statusEl) {
    const CONTACT_EMAIL = "verve.n.co.ke@gmail.com";

    // Pre-select matching starting step if coming from Starting Point Finder (?stage=...).
    const params = new URLSearchParams(window.location.search);
    const presetStage = params.get("stage");
    const stageMap = {
      launch: "stage-launch",
      monthly: "stage-monthly",
      blueprint: "stage-blueprint",
    };
    if (presetStage && stageMap[presetStage]) {
      const targetRadio = document.getElementById(stageMap[presetStage]);
      if (targetRadio) targetRadio.checked = true;
    }

    const buildNotes = () => {
      const stage = form.querySelector('input[name="stage"]:checked')?.value || "To be discussed";
      const business = form.querySelector("#brief-business")?.value.trim() || "(add business type & town)";
      const need = form.querySelector("#brief-need")?.value.trim() || "(describe what you want to launch, update, or scope)";

      return [
        "Hello Verve&Co,",
        "",
        `Starting step: ${stage}`,
        `Business: ${business}`,
        `Project details: ${need}`,
        "",
        "Please confirm current availability, exact scope, and a quote in KES before booking."
      ].join("\n");
    };

    const updatePreview = () => {
      const body = buildNotes();
      output.value = body;
      if (mailtoBtn) {
        const subject = "Verve&Co project inquiry";
        mailtoBtn.setAttribute(
          "href",
          `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
        );
      }
      statusEl.textContent = "";
    };

    form.addEventListener("input", updatePreview);
    form.addEventListener("change", updatePreview);
    updatePreview();

    if (shareBtn && typeof navigator.share === "function") {
      shareBtn.hidden = false;
      shareBtn.addEventListener("click", async () => {
        updatePreview();
        try {
          await navigator.share({
            title: "Verve&Co project inquiry",
            text: output.value,
          });
          statusEl.textContent = "Share sheet opened. Confirm your message is sent from your chosen app.";
        } catch (err) {
          if (err && err.name !== "AbortError") {
            statusEl.textContent = "Share unavailable — use Open email draft or copy the text below.";
          }
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        form.reset();
        updatePreview();
        statusEl.textContent = "Draft cleared locally.";
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        updatePreview();
        if (navigator.clipboard && window.isSecureContext) {
          try {
            await navigator.clipboard.writeText(output.value);
            statusEl.textContent = `Copied locally (not sent). Paste into an email to ${CONTACT_EMAIL} or click Open email draft.`;
            return;
          } catch {
            // Fall through to manual-copy selection helper preserving entered text.
          }
        }

        output.focus();
        output.select();
        if (typeof output.setSelectionRange === "function") {
          output.setSelectionRange(0, output.value.length);
        }
        statusEl.textContent = "Clipboard unavailable — text selected locally. Press Ctrl+C / Cmd+C to copy.";
      });
    }
  }
})();
