(() => {
  const carousel = document.querySelector("[data-carousel]");
  if (!carousel) return;

  const track = carousel.querySelector(".carousel-track");
  const cards = Array.from(track.children);
  if (cards.length < 3) return;

  const previous = carousel.querySelector(".carousel-arrow.previous");
  const next = carousel.querySelector(".carousel-arrow.next");
  const slides = cards.map(card => {
    const slide = document.createElement("div");
    slide.className = "carousel-slide";
    card.replaceWith(slide);
    slide.append(card);
    return slide;
  });
  let current = 0;

  function select(index) {
    if (cards[current].contains(document.activeElement)) carousel.focus({ preventScroll: true });
    cards[current].querySelector("details").open = false;
    current = (index + cards.length) % cards.length;
    slides.forEach((slide, i) => {
      const offset = (i - current + cards.length) % cards.length;
      const active = offset === 0;
      let position = "hidden";
      if (active) position = "active";
      else if (offset === 1) position = "next";
      else if (offset === cards.length - 1) position = "previous";
      slide.dataset.position = position;
      slide.setAttribute("aria-hidden", String(!active));
      cards[i].inert = !active;
    });
    carousel.querySelector(".carousel-announcement").textContent =
      (cards[current].querySelector("h3, h4") || cards[current]).textContent.trim();
  }

  previous.addEventListener("click", () => select(current - 1));
  next.addEventListener("click", () => select(current + 1));
  track.addEventListener("click", event => {
    const slide = event.target.closest(".carousel-slide");
    if (slide && ["previous", "next"].includes(slide.dataset.position)) select(slides.indexOf(slide));
  });
  carousel.addEventListener("keydown", event => {
    if (event.target.closest("input, textarea, select, [contenteditable=true]")) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    select(current + (event.key === "ArrowRight" ? 1 : -1));
  });

  carousel.tabIndex = 0;
  carousel.setAttribute("aria-roledescription", "carousel");
  carousel.classList.add("carousel-ready");
  previous.hidden = false;
  next.hidden = false;
  select(0);
})();
