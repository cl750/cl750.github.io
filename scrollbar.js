(() => {
  const root = document.documentElement;
  const track = document.querySelector(".page-scrollbar");
  // Older browsers scrub the same paused tint animation with the scrollbar.
  const tintEffects = CSS.supports("animation-timeline: scroll(root block)") ? [] :
    [...document.querySelectorAll(".wave-band")].flatMap(band => band.getAnimations())
      .filter(effect => effect.animationName === "wave-tint");
  const thumb = track.querySelector(".scroll-thumb");
  const forcedColors = matchMedia("(forced-colors: active)");
  let frame = 0;
  let drag = null;
  let scrollRange = 0;
  let travel = 0;
  let needsMeasure = true;

  function render() {
    frame = 0;
    if (needsMeasure) {
      needsMeasure = false;
      const viewport = root.clientHeight;
      const content = document.scrollingElement.scrollHeight;
      scrollRange = Math.max(0, content - viewport);
      track.hidden = forcedColors.matches || scrollRange === 0;
      const height = track.clientHeight;
      const size = Math.min(height, Math.max(24, height * viewport / content));
      travel = height - size;
      thumb.style.height = size + "px";
    }
    const fraction = scrollRange ? Math.max(0, Math.min(1, window.scrollY / scrollRange)) : 0;
    for (const effect of tintEffects) effect.currentTime = fraction * 1000;
    if (track.hidden) return;
    thumb.style.transform = "translateY(" + fraction * travel + "px)";
    thumb.style.setProperty("--shine-position", fraction * 100 + "%");
    track.setAttribute("aria-valuenow", String(Math.round(fraction * 100)));
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function scheduleMeasure() {
    needsMeasure = true;
    schedule();
  }

  function scrollToPointer(clientY) {
    if (travel <= 0) return;
    const offset = clientY - track.getBoundingClientRect().top - drag.grabOffset;
    const fraction = Math.max(0, Math.min(1, offset / travel));
    window.scrollTo({ top: fraction * scrollRange, behavior: "instant" });
    schedule();
  }

  track.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    const rect = thumb.getBoundingClientRect();
    const onThumb = event.clientY >= rect.top && event.clientY <= rect.bottom;
    drag = { id: event.pointerId, grabOffset: onThumb ? event.clientY - rect.top : rect.height / 2 };
    track.setPointerCapture(event.pointerId);
    track.classList.add("dragging");
    track.focus({ preventScroll: true });
    event.preventDefault();
    if (!onThumb) scrollToPointer(event.clientY);
  });
  track.addEventListener("pointermove", event => {
    if (event.pointerId === drag?.id) scrollToPointer(event.clientY);
  });
  function finishDrag(event) {
    if (event.pointerId !== drag?.id) return;
    drag = null;
    track.classList.remove("dragging");
  }
  track.addEventListener("pointerup", finishDrag);
  track.addEventListener("pointercancel", finishDrag);
  track.addEventListener("lostpointercapture", finishDrag);

  // Handle scroll keys locally when the scrollbar itself has keyboard focus.
  track.addEventListener("keydown", event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const page = root.clientHeight * .9;
    const y = window.scrollY;
    const targets = {
      ArrowUp: y - 40, ArrowDown: y + 40, PageUp: y - page, PageDown: y + page,
      Home: 0, End: scrollRange, " ": y + (event.shiftKey ? -page : page)
    };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    window.scrollTo({ top: targets[event.key], behavior: "instant" });
  });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", scheduleMeasure);
  forcedColors.addEventListener("change", scheduleMeasure);
  new ResizeObserver(scheduleMeasure).observe(document.body, { box: "border-box" });
  root.classList.add("custom-scroll");
  render();
})();
