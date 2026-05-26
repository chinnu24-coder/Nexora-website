/* Nexora — cinematic single-file implementation (no build tools required)
   Tech used via CDN:
   - Three.js for 3D floating objects
   - GSAP + ScrollTrigger for cinematic animations
   - Lenis for smooth scrolling
   - tsParticles for particle background

   Notes:
   - Videos lazy-load and autoplay on hover.
   - Tilt + neon mouse highlights are GPU-friendly (transforms/opacity).
*/

(() => {
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

  // ----------------------------
  // Smooth scrolling (Lenis)
  // ----------------------------
  let lenis = null;
  if (!prefersReducedMotion && window.Lenis) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      smoothWheel: true,
      syncTouch: true,
      touchMultiplier: 1.2,
    });
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }

  // Make in-page anchors use Lenis when available.
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href^='#']");
    if (!a) return;
    const id = a.getAttribute("href");
    if (!id || id === "#") return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { offset: -88 });
    else el.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // ----------------------------
  // Header mobile menu
  // ----------------------------
  const menuBtn = document.getElementById("menuBtn");
  const mobileMenu = document.getElementById("mobileMenu");
  const closeMenu = () => {
    mobileMenu?.classList.remove("open");
    mobileMenu?.setAttribute("aria-hidden", "true");
  };
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
      const open = mobileMenu.classList.toggle("open");
      mobileMenu.setAttribute("aria-hidden", open ? "false" : "true");
    });
    mobileMenu.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closeMenu));
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });
  }

  // ----------------------------
  // Custom cursor (glow trail)
  // ----------------------------
  const cursor = document.getElementById("cursor");
  const dot = cursor?.querySelector(".cursor-dot");
  const ring = cursor?.querySelector(".cursor-ring");
  const trail = cursor?.querySelector(".cursor-trail");

  let mx = window.innerWidth * 0.5;
  let my = window.innerHeight * 0.5;
  let rx = mx;
  let ry = my;
  let tx = mx;
  let ty = my;

  const updateCursor = () => {
    if (!cursor || prefersReducedMotion) return;
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    tx += (mx - tx) * 0.08;
    ty += (my - ty) * 0.08;

    dot.style.left = `${mx}px`;
    dot.style.top = `${my}px`;
    ring.style.left = `${rx}px`;
    ring.style.top = `${ry}px`;
    trail.style.left = `${tx}px`;
    trail.style.top = `${ty}px`;

    requestAnimationFrame(updateCursor);
  };

  if (cursor && dot && ring && trail && !prefersReducedMotion) {
    document.addEventListener(
      "pointermove",
      (e) => {
        mx = e.clientX;
        my = e.clientY;
      },
      { passive: true }
    );
    requestAnimationFrame(updateCursor);
  }

  // Make cursor react to interactive elements.
  const cursorify = () => {
    if (!cursor || prefersReducedMotion) return;
    const setBig = () => ring && (ring.style.transform = "translate(-50%, -50%) scale(1.25)");
    const setNormal = () => ring && (ring.style.transform = "translate(-50%, -50%) scale(1)");
    document.querySelectorAll("a, button, input, textarea, .tilt, .video-card, .service-3d, .service-inner").forEach((el) => {
      el.addEventListener("pointerenter", setBig);
      el.addEventListener("pointerleave", setNormal);
    });
  };
  cursorify();

  // ----------------------------
  // Particles background
  // ----------------------------
  const initParticles = async () => {
    if (prefersReducedMotion || !window.tsParticles) return;
    await tsParticles.load("particles", {
      background: { color: { value: "transparent" } },
      fpsLimit: 60,
      detectRetina: true,
      particles: {
        number: { value: 46, density: { enable: true, area: 900 } },
        color: { value: ["#67e8f9", "#a78bfa", "#fb7185"] },
        opacity: { value: 0.15 },
        size: { value: { min: 1, max: 2.4 } },
        move: { enable: true, speed: 0.35, direction: "none", outModes: { default: "out" } },
        links: { enable: true, distance: 140, opacity: 0.08, color: "#a78bfa", width: 1 },
      },
      interactivity: {
        events: { onHover: { enable: true, mode: "repulse" } },
        modes: { repulse: { distance: 110, duration: 0.25 } },
      },
    });
  };
  initParticles();

  // ----------------------------
  // GSAP cinematic animations
  // ----------------------------
  const initGSAP = () => {
    if (!window.gsap || prefersReducedMotion) {
      document.querySelectorAll(".reveal").forEach((el) => {
        el.style.opacity = "1";
        el.style.transform = "none";
      });
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    // Loader timeline
    const loader = document.getElementById("loader");
    const loaderBar = loader?.querySelector(".loader-bar span");
    const loaderTL = gsap.timeline({ defaults: { ease: "power3.out" } });
    loaderTL
      .to(loaderBar, { width: "100%", duration: 1.1 })
      .to(loader, { opacity: 0, duration: 0.6 }, "+=0.15")
      .set(loader, { display: "none" });

    // Intro reveal
    gsap.fromTo(
      ".hero .reveal",
      { opacity: 0, y: 18, filter: "blur(6px)" },
      {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        duration: 0.9,
        stagger: 0.08,
        delay: 0.15,
        ease: "power3.out",
      }
    );

    // Section reveals
    document.querySelectorAll(".section .reveal").forEach((el) => {
      const inHero = el.closest(".hero");
      if (inHero) return;
      gsap.fromTo(
        el,
        { opacity: 0, y: 16, filter: "blur(6px)" },
        {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.85,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            toggleActions: "play none none reverse",
          },
        }
      );
    });

    // Subtle parallax on hero card
    gsap.to(".hero-card", {
      y: -10,
      duration: 1.8,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
    });
  };
  initGSAP();

  // ----------------------------
  // Animated counters (About)
  // ----------------------------
  const animateCounters = () => {
    const counters = document.querySelectorAll(".counter-num[data-count]");
    if (!counters.length) return;

    const run = (el) => {
      const target = Number(el.getAttribute("data-count") || "0");
      const isK = target >= 1000;
      const duration = 1.2;
      const start = performance.now();

      const tick = (t) => {
        const p = Math.min(1, (t - start) / (duration * 1000));
        const eased = 1 - Math.pow(1 - p, 4);
        const val = Math.round(target * eased);
        el.textContent = isK ? `${val.toLocaleString()}+` : `${val}+`;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          run(entry.target);
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach((el) => io.observe(el));
  };
  animateCounters();

  // ----------------------------
  // Videos: smooth hover play (no mid-play stutter)
  // ----------------------------
  const initVideos = () => {
    const vids = Array.from(document.querySelectorAll("video.vid"));
    if (!vids.length) return;

    const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;

    const setSrc = (v) => {
      if (v.dataset._loaded) return;
      const src = v.getAttribute("data-src");
      if (!src) return;
      v.src = src;
      v.preload = v.dataset.lazy === "hover" ? "auto" : "metadata";
      v.dataset._loaded = "1";
    };

    const whenCanPlay = (v) =>
      new Promise((resolve) => {
        if (v.readyState >= 2) {
          resolve();
          return;
        }
        const done = () => resolve();
        v.addEventListener("canplay", done, { once: true });
        v.addEventListener("loadeddata", done, { once: true });
        v.load();
      });

    // Short-form: load metadata only when near viewport (lightweight preview).
    const shortIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const v = entry.target;
          if (v.dataset.lazy === "hover") return;
          setSrc(v);
          v.muted = true;
          v.load();
          shortIo.unobserve(v);
        });
      },
      { rootMargin: "80px 0px", threshold: 0.15 }
    );
    vids.forEach((v) => {
      if (v.dataset.lazy !== "hover") shortIo.observe(v);
    });

    vids.forEach((v) => {
      v.muted = true;
      v.volume = 1;
      v.playsInline = true;
    });

    let activeVideo = null;
    const leaveTimers = new WeakMap();

    const playWithSound = async (v) => {
      try {
        if (v.paused) {
          v.muted = true;
          await v.play();
        }
        v.muted = false;
        v.volume = 1;
      } catch {
        v.muted = true;
        try {
          await v.play();
        } catch {
          /* ignore */
        }
      }
    };

    const stopVideo = (v, { hardReset = false } = {}) => {
      const card = v.closest(".video-card");
      v.pause();
      if (hardReset) v.currentTime = 0;
      v.muted = true;
      card?.classList.remove("is-playing");
      if (activeVideo === v) activeVideo = null;
    };

    vids.forEach((v) => {
      const card = v.closest(".video-card");
      if (!card) return;

      let starting = false;

      const start = async () => {
        const leaveTimer = leaveTimers.get(card);
        if (leaveTimer) {
          clearTimeout(leaveTimer);
          leaveTimers.delete(card);
        }

        if (activeVideo && activeVideo !== v) stopVideo(activeVideo);

        if (!v.paused && !v.muted && activeVideo === v) return;

        starting = true;
        setSrc(v);
        card.classList.add("is-playing");

        try {
          await whenCanPlay(v);
          await playWithSound(v);
          activeVideo = v;
        } catch {
          /* ignore */
        } finally {
          starting = false;
        }
      };

      const scheduleStop = () => {
        if (starting) return;
        const t = setTimeout(() => {
          if (activeVideo === v) stopVideo(v);
        }, 280);
        leaveTimers.set(card, t);
      };

      if (!isTouch) {
        card.addEventListener("mouseenter", start);
        card.addEventListener("mouseleave", scheduleStop);
      } else {
        card.addEventListener(
          "click",
          (e) => {
            e.preventDefault();
            if (!v.paused && !v.muted) stopVideo(v, { hardReset: true });
            else start();
          },
          { passive: false }
        );
      }
    });
  };
  initVideos();

  // ----------------------------
  // Founder image — 3D tilt + depth
  // ----------------------------
  const initFounder3D = () => {
    const root = document.getElementById("founder3d");
    const inner = root?.querySelector(".founder-3d-inner");
    if (!root || !inner || prefersReducedMotion) return;

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const maxX = 16;
    const maxY = 20;
    const lift = 14;

    let raf = 0;
    let active = false;
    let last = { x: 0, y: 0 };

    const apply = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      const px = (last.x - r.left) / r.width;
      const py = (last.y - r.top) / r.height;
      const rx = clamp((0.5 - py) * maxX * 2, -maxX, maxX);
      const ry = clamp((px - 0.5) * maxY * 2, -maxY, maxY);

      inner.style.transform = `translate3d(0, ${active ? -lift : 0}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;
      root.style.setProperty("--mx", `${px * 100}%`);
      root.style.setProperty("--my", `${py * 100}%`);

      // Parallax on image layer
      const img = inner.querySelector(".founder-img");
      if (img) {
        img.style.transform = `translateZ(24px) scale(1.03) translate(${ry * 0.4}px, ${rx * 0.35}px)`;
      }
    };

    const onMove = (e) => {
      last.x = e.clientX;
      last.y = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };

    const onEnter = () => {
      active = true;
      root.classList.add("is-active");
    };

    const onLeave = () => {
      active = false;
      root.classList.remove("is-active");
      inner.style.transform = "rotateX(0deg) rotateY(0deg)";
      const img = inner.querySelector(".founder-img");
      if (img) img.style.transform = "translateZ(12px) scale(1.02)";
      root.style.setProperty("--mx", "50%");
      root.style.setProperty("--my", "30%");
    };

    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
  };
  initFounder3D();

  // ----------------------------
  // Service cards — 3D tilt + depth
  // ----------------------------
  const initService3D = () => {
    const cards = document.querySelectorAll("[data-service-3d]");
    if (!cards.length || prefersReducedMotion) return;

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const maxX = 14;
    const maxY = 16;
    const lift = 10;

    cards.forEach((root) => {
      const inner = root.querySelector(".service-inner");
      const content = root.querySelector(".service-content");
      if (!inner) return;

      let raf = 0;
      let active = false;
      let last = { x: 0, y: 0 };

      const apply = () => {
        raf = 0;
        const r = root.getBoundingClientRect();
        const px = (last.x - r.left) / r.width;
        const py = (last.y - r.top) / r.height;
        const rx = clamp((0.5 - py) * maxX * 2, -maxX, maxX);
        const ry = clamp((px - 0.5) * maxY * 2, -maxY, maxY);

        inner.style.transform = `translate3d(0, ${active ? -lift : 0}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;
        root.style.setProperty("--mx", `${px * 100}%`);
        root.style.setProperty("--my", `${py * 100}%`);

        if (content) {
          content.style.transform = `translateZ(28px) translate(${ry * 0.25}px, ${rx * 0.2}px)`;
        }
      };

      const onMove = (e) => {
        last.x = e.clientX;
        last.y = e.clientY;
        if (!raf) raf = requestAnimationFrame(apply);
      };

      const onEnter = () => {
        active = true;
        root.classList.add("is-active");
      };

      const onLeave = () => {
        active = false;
        root.classList.remove("is-active");
        inner.style.transform = "rotateX(0deg) rotateY(0deg)";
        if (content) content.style.transform = "translateZ(24px)";
        root.style.setProperty("--mx", "50%");
        root.style.setProperty("--my", "40%");
      };

      root.addEventListener("pointerenter", onEnter);
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
    });
  };
  initService3D();

  // ----------------------------
  // Tilt + mouse reactive glow (GPU-friendly)
  // ----------------------------
  const initTilt = () => {
    const tiltEls = document.querySelectorAll("[data-tilt]:not(.video-card)");
    if (!tiltEls.length) return;

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const strength = 10; // deg
    const lift = 8; // px

    tiltEls.forEach((el) => {
      let raf = 0;
      let active = false;
      let last = { x: 0, y: 0 };

      const onMove = (e) => {
        if (prefersReducedMotion) return;
        last.x = e.clientX;
        last.y = e.clientY;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = el.getBoundingClientRect();
          const px = (last.x - r.left) / r.width;
          const py = (last.y - r.top) / r.height;
          const rx = clamp((0.5 - py) * strength, -strength, strength);
          const ry = clamp((px - 0.5) * strength, -strength, strength);
          el.style.transform = `translate3d(0, ${active ? -lift : 0}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;
          el.style.setProperty("--mx", `${px * 100}%`);
          el.style.setProperty("--my", `${py * 100}%`);
        });
      };

      const onEnter = () => {
        active = true;
        el.style.transition = "transform 200ms cubic-bezier(.2,.85,.2,1)";
      };

      const onLeave = () => {
        active = false;
        el.style.transition = "transform 500ms cubic-bezier(.2,.85,.2,1)";
        el.style.transform = "translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg)";
      };

      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
    });
  };
  initTilt();

  // ----------------------------
  // Three.js floating objects background
  // ----------------------------
  const initThree = () => {
    if (!window.THREE || prefersReducedMotion) return;
    const canvas = document.getElementById("bg3d");
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0.1, 7.2);

    // Lights (neon ambient)
    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0x67e8f9, 1.0);
    key.position.set(3, 3, 2);
    scene.add(key);
    const rim = new THREE.PointLight(0xa78bfa, 1.2, 30);
    rim.position.set(-3, -1, 4);
    scene.add(rim);
    const pink = new THREE.PointLight(0xfb7185, 0.9, 25);
    pink.position.set(2, -2, 3);
    scene.add(pink);

    // Materials
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0b0f1a"),
      roughness: 0.25,
      metalness: 0.65,
      clearcoat: 0.9,
      clearcoatRoughness: 0.25,
      transmission: 0.10,
      thickness: 0.5,
      emissive: new THREE.Color("#0a1020"),
      emissiveIntensity: 0.55,
    });

    const edgesMat = new THREE.LineBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.20,
    });

    const group = new THREE.Group();
    scene.add(group);

    const geometries = [
      new THREE.IcosahedronGeometry(0.9, 0),
      new THREE.TorusKnotGeometry(0.55, 0.18, 120, 14),
      new THREE.OctahedronGeometry(0.75, 0),
      new THREE.DodecahedronGeometry(0.75, 0),
      new THREE.TorusGeometry(0.7, 0.18, 18, 90),
    ];

    const objects = [];
    for (let i = 0; i < 9; i++) {
      const g = geometries[i % geometries.length];
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.set((Math.random() - 0.5) * 7.2, (Math.random() - 0.5) * 4.0, (Math.random() - 0.5) * 3.0);
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      mesh.scale.setScalar(0.55 + Math.random() * 0.55);

      // Wireframe edges (subtle neon)
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g, 18), edgesMat);
      mesh.add(edges);

      group.add(mesh);
      objects.push({
        mesh,
        speed: 0.25 + Math.random() * 0.55,
        offset: Math.random() * 10,
      });
    }

    // Soft fog for cinematic depth
    scene.fog = new THREE.FogExp2(0x05060a, 0.08);

    // Resize
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // Mouse parallax
    let pmx = 0,
      pmy = 0;
    window.addEventListener(
      "pointermove",
      (e) => {
        pmx = (e.clientX / window.innerWidth - 0.5) * 2;
        pmy = (e.clientY / window.innerHeight - 0.5) * 2;
      },
      { passive: true }
    );

    // Animate
    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();

      // Subtle group drift
      group.rotation.y = t * 0.08 + pmx * 0.15;
      group.rotation.x = t * 0.05 + -pmy * 0.12;
      group.position.x = pmx * 0.25;
      group.position.y = -pmy * 0.18;

      objects.forEach((o, idx) => {
        const m = o.mesh;
        const s = o.speed;
        m.rotation.x += 0.0035 * s;
        m.rotation.y += 0.0042 * s;
        m.position.y += Math.sin(t * 0.8 + o.offset + idx) * 0.0009;
        m.position.x += Math.cos(t * 0.6 + o.offset + idx) * 0.0006;
      });

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  };
  initThree();

  // ----------------------------
  // Contact form (premium UX)
  // ----------------------------
  // EmailJS — contact form
  const EMAILJS_PUBLIC_KEY = "1hy63jnK-gOPxYpWc";
  const EMAILJS_SERVICE_ID = "service_tsm7kv7";
  const EMAILJS_TEMPLATE_ID = "template_j9qpfb2";

  const initForm = () => {
    const form = document.getElementById("contactForm");
    const note = document.getElementById("formNote");
    const submitBtn = document.getElementById("formSubmitBtn");
    const btnLabel = submitBtn?.querySelector(".btn-label");
    if (!form || !note) return;

    if (!window.emailjs) {
      note.textContent = "Email service failed to load. Please email us directly.";
      note.classList.add("form-note--error");
      return;
    }

    emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const message = String(data.get("message") || "").trim();
      if (!name || !email || !message) return;

      if (submitBtn) submitBtn.disabled = true;
      if (btnLabel) btnLabel.textContent = "Sending…";
      note.classList.remove("form-note--error", "form-note--success");
      note.textContent = "Sending your message…";

      // Template variables — match these in your EmailJS template ({{name}}, etc.)
      const templateParams = {
        name,
        from_name: name,
        user_name: name,
        email,
        from_email: email,
        reply_to: email,
        user_email: email,
        message,
      };

      try {
        await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams);
        note.textContent = "Message sent! We’ll get back to you within 24 hours.";
        note.classList.add("form-note--success");
        form.reset();
      } catch (err) {
        console.error("EmailJS error:", err);
        note.textContent = "Could not send. Try again or email podineninagasai24@gmail.com directly.";
        note.classList.add("form-note--error");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (btnLabel) btnLabel.textContent = "Send Message";
        setTimeout(() => {
          note.textContent = "";
          note.classList.remove("form-note--error", "form-note--success");
        }, 7000);
      }
    });
  };
  initForm();

  // ----------------------------
  // Button glow follows pointer
  // ----------------------------
  const initButtonGlow = () => {
    document.querySelectorAll(".btn").forEach((btn) => {
      btn.addEventListener(
        "pointermove",
        (e) => {
          const r = btn.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * 100;
          const py = ((e.clientY - r.top) / r.height) * 100;
          btn.style.setProperty("--mx", `${px}%`);
          btn.style.setProperty("--my", `${py}%`);
        },
        { passive: true }
      );
    });
  };
  initButtonGlow();

  // ----------------------------
  // Footer year
  // ----------------------------
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();

