(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const cards = document.querySelectorAll(".project-card, .featured-role, .education");
  const header = document.querySelector(".masthead");
  const nav = header.querySelector("nav");
  const indicator = nav.querySelector(".nav-indicator");
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.hash));

  for (const card of cards) {
    const edge = document.createElement("span");
    edge.className = "glass-edge";
    edge.setAttribute("aria-hidden", "true");
    card.append(edge);
    card.addEventListener("pointermove", event => {
      if (!finePointer.matches || reduced.matches || event.pointerType === "touch" || card.inert) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mouse-x", (event.clientX - rect.left) + "px");
      card.style.setProperty("--mouse-y", (event.clientY - rect.top) + "px");
      card.classList.add("lit");
    }, { passive: true });
    card.addEventListener("pointerleave", () => card.classList.remove("lit"));
  }

  if ("IntersectionObserver" in window) {
    let spy;
    let reveal;
    let revealInset;
    const revealItems = document.querySelectorAll([
      ".hero-copy > *, .hero-portrait, .portrait-ring, .hero .location, .hero .actions a",
      ".section-art, .heading-dots, .section-head h2, .carousel-arrow, .project-card, .project-image",
      ".project-meta > *, .project-body > h3, .project-body > p, .notes summary, .notes > p, .notes-scroll, .tree-replay, .hash-demo > *",
      ".featured-role, .role-heading > *, .contributions > li, .education, .toolkit",
      ".about-grid h3, .education-program > *, .education h4, .plain-list > li, .coursework > li",
      ".toolkit dt, .glass-tags > *, .footer-inner h2, .footer-contact a"
    ].join(", "));

    function observeReveals(inset) {
      if (inset === revealInset) return;
      revealInset = inset;
      reveal?.disconnect();
      reveal = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const visible = entry.isIntersecting && (entry.intersectionRatio >= .1 ||
            entry.intersectionRect.height >= (entry.rootBounds?.height ?? innerHeight) * .5);
          entry.target.classList.toggle("in-view", visible);
          if (visible) entry.target.classList.add("has-entered");
        }
      }, { rootMargin: `-${inset}px 0px -12px 0px`, threshold: [0, .1] });
      for (const item of revealItems) {
        item.classList.add("reveal-item");
        reveal.observe(item);
      }
    }

    function positionPill() {
      const boundary = header.getBoundingClientRect().bottom + 40;
      const section = sections.filter(item => item.getBoundingClientRect().top <= boundary).pop();
      for (const link of links) {
        if (link.hash === "#" + section?.id) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      }
      const active = nav.querySelector('[aria-current="location"]');
      indicator.classList.toggle("visible", Boolean(active));
      if (!active) return;
      indicator.style.transform = "translate(" + active.offsetLeft + "px," + active.offsetTop + "px)";
      indicator.style.width = active.offsetWidth + "px";
      indicator.style.height = active.offsetHeight + "px";
    }
    function measure() {
      const height = header.offsetHeight;
      document.documentElement.style.setProperty("--nav-height", height + "px");
      observeReveals(Math.min(height, Math.floor(innerHeight / 2)));
      const line = Math.min(height + 40, innerHeight - 1);
      spy?.disconnect();
      spy = new IntersectionObserver(positionPill, {
        rootMargin: "-" + line + "px 0px -" + Math.max(0, innerHeight - line - 2) + "px 0px"
      });
      sections.forEach(section => spy.observe(section));
      positionPill();
    }
    measure();
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(header);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
  }

  const tree = document.querySelector(".tree");
  const card = tree.closest(".project-card");
  const replay = tree.querySelector("button");
  replay.hidden = false;
  function trace() {
    tree.classList.remove("tracing");
    // Commit the reset before replaying the staggered CSS transitions.
    tree.getBoundingClientRect();
    tree.classList.add("tracing");
  }
  card.addEventListener("pointerenter", event => {
    if (finePointer.matches && event.pointerType !== "touch" && !card.inert) trace();
  });
  card.addEventListener("pointerleave", () => tree.classList.remove("tracing"));
  replay.addEventListener("click", trace);
  tree.querySelector("svg").addEventListener("click", trace);
  new MutationObserver(() => {
    if (card.inert) tree.classList.remove("tracing");
  }).observe(card, { attributes: true, attributeFilter: ["inert"] });

  const demo = document.querySelector(".hash-demo");
  const input = demo.querySelector("input");
  const output = demo.querySelector("output");
  const encoder = new TextEncoder();
  let revision = 0;
  async function hash() {
    const request = ++revision;
    try {
      const bytes = await crypto.subtle.digest("SHA-256", encoder.encode(input.value));
      if (request === revision) output.value = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
    } catch {
      if (request === revision) output.value = "Open this page on HTTPS or localhost to compute a digest.";
    }
  }
  demo.hidden = false;
  input.addEventListener("input", hash);
  hash();
})();
