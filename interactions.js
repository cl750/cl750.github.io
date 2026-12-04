(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const cards = document.querySelectorAll(".project-card, .featured-role");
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
      const line = Math.min(height + 40, innerHeight - 1);
      spy?.disconnect();
      spy = new IntersectionObserver(positionPill, {
        rootMargin: "-" + line + "px 0px -" + Math.max(0, innerHeight - line - 2) + "px 0px"
      });
      sections.forEach(section => spy.observe(section));
      positionPill();
    }
    measure();
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(nav);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);

    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove("reveal-pending");
        reveal.unobserve(entry.target);
      }
    });
    for (const section of document.querySelectorAll("main > section, footer")) {
      if (reduced.matches || section.getBoundingClientRect().top < innerHeight) continue;
      section.classList.add("reveal-section", "reveal-pending");
      reveal.observe(section);
    }
    reduced.addEventListener("change", () => {
      if (reduced.matches) {
        reveal.disconnect();
        document.querySelectorAll(".reveal-pending").forEach(el => el.classList.remove("reveal-pending"));
      }
    });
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
