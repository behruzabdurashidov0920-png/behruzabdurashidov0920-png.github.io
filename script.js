/* =========================================================
   Miraziz Ravshanqulov — Portfolio
   Vanilla JavaScript interactions
   ========================================================= */
(() => {
  "use strict";

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* -------------------------------------------------------
     1. Footer year
     ------------------------------------------------------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* -------------------------------------------------------
     2. Navigation: mobile menu, sticky state, active links
     ------------------------------------------------------- */
  const nav = $("#nav");
  const navMenu = $("#navMenu");
  const navToggle = $("#navToggle");
  const navLinks = $$(".nav__link");

  const closeMenu = () => {
    if (!navMenu || !navToggle) return;
    navMenu.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
    document.body.classList.remove("menu-open");
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      navMenu.classList.toggle("is-open", !isOpen);
      navToggle.setAttribute("aria-expanded", String(!isOpen));
      navToggle.setAttribute("aria-label", isOpen ? "Open menu" : "Close menu");
      document.body.classList.toggle("menu-open", !isOpen);
    });

    // Close the menu after choosing a section
    $$("a", navMenu).forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    // The logo also returns home, so close the menu when it is used
    const navBrand = $(".nav .brand");
    if (navBrand) navBrand.addEventListener("click", closeMenu);

    // Escape closes the menu and returns focus to the toggle
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && navMenu.classList.contains("is-open")) {
        closeMenu();
        navToggle.focus();
      }
    });

    // Reset the menu when switching to desktop layout
    const desktopQuery = window.matchMedia("(min-width: 901px)");
    const handleLayoutChange = (event) => {
      if (event.matches) closeMenu();
    };
    if (typeof desktopQuery.addEventListener === "function") {
      desktopQuery.addEventListener("change", handleLayoutChange);
    }
  }

  // Active section highlight
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  const setActiveLink = (id) => {
    navLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  if (sections.length && "IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveLink(entry.target.id);
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );
    sections.forEach((section) => spy.observe(section));
  }

  /* -------------------------------------------------------
     3. Scroll progress, sticky state & back-to-top
     ------------------------------------------------------- */
  const scrollBar = $("#scrollBar");
  const toTop = $("#toTop");
  const footerTop = $("#footerTop");
  let scrollTicking = false;

  const updateScrollUI = () => {
    const scrollY = window.scrollY || window.pageYOffset;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;

    if (nav) nav.classList.toggle("is-scrolled", scrollY > 12);

    if (scrollBar) {
      const progress = scrollable > 0 ? Math.min(100, (scrollY / scrollable) * 100) : 0;
      scrollBar.style.width = `${progress}%`;
    }

    if (toTop) toTop.classList.toggle("is-visible", scrollY > 720);
    scrollTicking = false;
  };

  const requestScrollUpdate = () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  };

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateScrollUI();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };
  if (toTop) toTop.addEventListener("click", scrollToTop);
  if (footerTop) footerTop.addEventListener("click", scrollToTop);

  /* -------------------------------------------------------
     4. Scroll reveal with staggered groups
     ------------------------------------------------------- */
  $$("[data-stagger]").forEach((group) => {
    Array.from(group.children).forEach((child, index) => {
      child.style.setProperty("--d", `${Math.min(index * 90, 450)}ms`);
    });
  });

  const revealEls = $$(".reveal");
  const revealTimers = new WeakMap();

  const settleReveal = (el) => {
    const running = revealTimers.get(el);
    if (running) window.clearTimeout(running);
    const timer = window.setTimeout(() => {
      if (el.classList.contains("is-visible")) el.classList.add("is-revealed");
    }, 1000);
    revealTimers.set(el, timer);
  };

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible", "is-revealed"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const el = entry.target;

          if (entry.isIntersecting) {
            el.classList.add("is-visible");
            settleReveal(el);
          } else {
            const timer = revealTimers.get(el);
            if (timer) window.clearTimeout(timer);
            el.classList.remove("is-visible", "is-revealed");
          }
        });
      },
      { threshold: 0, rootMargin: "-6% 0px -10% 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* -------------------------------------------------------
     5. Hero typing animation
     ------------------------------------------------------- */
  const typedEl = $("#typedText");
  const phrases = ["Web Development", "Creative Thinking", "Clean Interfaces", "The Future"];

  if (typedEl) {
    if (reduceMotion) {
      typedEl.textContent = phrases[0];
    } else {
      const TYPE_SPEED = 78;
      const DELETE_SPEED = 42;
      const HOLD_FULL = 1700;
      const HOLD_EMPTY = 380;

      let phraseIndex = 0;
      let charIndex = 0;
      let deleting = false;

      const typeStep = () => {
        const phrase = phrases[phraseIndex];

        if (!deleting) {
          charIndex += 1;
          typedEl.textContent = phrase.slice(0, charIndex);

          if (charIndex >= phrase.length) {
            deleting = true;
            window.setTimeout(typeStep, HOLD_FULL);
            return;
          }
          window.setTimeout(typeStep, TYPE_SPEED + Math.random() * 45);
        } else {
          charIndex -= 1;
          typedEl.textContent = phrase.slice(0, charIndex);

          if (charIndex <= 0) {
            deleting = false;
            phraseIndex = (phraseIndex + 1) % phrases.length;
            window.setTimeout(typeStep, HOLD_EMPTY);
            return;
          }
          window.setTimeout(typeStep, DELETE_SPEED);
        }
      };

      window.setTimeout(typeStep, 750);
    }
  }

  /* -------------------------------------------------------
     6. Custom cursor glow (desktop / fine pointers only)
     ------------------------------------------------------- */
  const cursorGlow = $("#cursorGlow");

  if (cursorGlow && finePointer && !reduceMotion) {
    let targetX = -300;
    let targetY = -300;
    let currentX = -300;
    let currentY = -300;
    let glowFrame = null;
    let glowVisible = false;

    const renderGlow = () => {
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;
      cursorGlow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;

      if (Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5) {
        glowFrame = window.requestAnimationFrame(renderGlow);
      } else {
        glowFrame = null;
      }
    };

    window.addEventListener(
      "pointermove",
      (event) => {
        targetX = event.clientX;
        targetY = event.clientY;

        if (!glowVisible) {
          glowVisible = true;
          currentX = targetX;
          currentY = targetY;
          cursorGlow.classList.add("is-active");
        }

        if (!glowFrame) glowFrame = window.requestAnimationFrame(renderGlow);
      },
      { passive: true }
    );

    document.documentElement.addEventListener("mouseleave", () => {
      glowVisible = false;
      cursorGlow.classList.remove("is-active");
    });
  }

  /* -------------------------------------------------------
     7. Subtle 3D tilt on the hero photo (desktop only)
     ------------------------------------------------------- */
  const visualStage = $("#visualStage");

  if (visualStage && finePointer && !reduceMotion) {
    let tiltFrame = null;
    let rotateX = 0;
    let rotateY = 0;

    const applyTilt = () => {
      visualStage.style.setProperty("--rx", `${rotateX.toFixed(2)}deg`);
      visualStage.style.setProperty("--ry", `${rotateY.toFixed(2)}deg`);
      tiltFrame = null;
    };

    visualStage.addEventListener(
      "pointermove",
      (event) => {
        const rect = visualStage.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;

        rotateY = px * 8;
        rotateX = py * -8;

        if (!tiltFrame) tiltFrame = window.requestAnimationFrame(applyTilt);
      },
      { passive: true }
    );

    visualStage.addEventListener("pointerleave", () => {
      rotateX = 0;
      rotateY = 0;
      if (!tiltFrame) tiltFrame = window.requestAnimationFrame(applyTilt);
    });
  }

  /* -------------------------------------------------------
     8. Card spotlight that follows the pointer
     ------------------------------------------------------- */
  if (finePointer && !reduceMotion) {
    $$(".skill-card, .project").forEach((card) => {
      let cardFrame = null;
      let pointX = 0;
      let pointY = 0;

      const applyCardTilt = () => {
        cardFrame = null;
        const rect = card.getBoundingClientRect();
        const px = Math.min(1, Math.max(0, (pointX - rect.left) / rect.width));
        const py = Math.min(1, Math.max(0, (pointY - rect.top) / rect.height));

        card.style.setProperty("--mx", `${pointX - rect.left}px`);
        card.style.setProperty("--my", `${pointY - rect.top}px`);
        card.style.setProperty("--cry", `${((px - 0.5) * 10).toFixed(2)}deg`);
        card.style.setProperty("--crx", `${((0.5 - py) * 8).toFixed(2)}deg`);
      };

      card.addEventListener(
        "pointermove",
        (event) => {
          pointX = event.clientX;
          pointY = event.clientY;
          if (card.classList.contains("is-visible")) card.classList.add("is-revealed");
          card.classList.add("is-tilting");
          if (!cardFrame) cardFrame = window.requestAnimationFrame(applyCardTilt);
        },
        { passive: true }
      );

      card.addEventListener("pointerleave", () => {
        card.classList.remove("is-tilting");
        card.style.setProperty("--crx", "0deg");
        card.style.setProperty("--cry", "0deg");
      });
    });
  }

  /* -------------------------------------------------------
     9. Ambient particles canvas
     ------------------------------------------------------- */
  const canvas = $("#particles");

  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let particles = [];
    let particleFrame = null;
    let resizeTimer = null;

    const createParticles = () => {
      const count = Math.min(72, Math.max(26, Math.round(width / 24)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.5 + 0.4,
        vx: (Math.random() - 0.5) * 0.2,
        vy: (Math.random() - 0.5) * 0.2,
        alpha: Math.random() * 0.42 + 0.12,
        color: Math.random() > 0.68 ? "37, 227, 255" : "110, 150, 255",
      }));
    };

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      createParticles();
    };

    const drawParticles = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        if (p.y < -12) p.y = height + 12;
        if (p.y > height + 12) p.y = -12;

        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      });

      particleFrame = window.requestAnimationFrame(drawParticles);
    };

    resizeCanvas();
    drawParticles();

    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resizeCanvas, 200);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (particleFrame) window.cancelAnimationFrame(particleFrame);
        particleFrame = null;
      } else if (!particleFrame) {
        drawParticles();
      }
    });
  }
})();
