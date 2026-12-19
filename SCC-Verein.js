(() => {
  const header = document.querySelector('header');
  const strip = document.querySelector('#portraets');
  const [back, forward] = document.querySelectorAll('.blaettern button');

  function updateButtons() {
    back.disabled = strip.scrollLeft < 2;
    forward.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
  }

  function move(direction) {
    const step = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
    strip.scrollBy({ left: direction * step });
  }

  back.onclick = () => move(-1);
  forward.onclick = () => move(1);
  strip.addEventListener('scroll', updateButtons);
  const observer = new ResizeObserver(() => {
    document.documentElement.style.setProperty('--kopf', header.offsetHeight + 'px');
    updateButtons();
  });
  observer.observe(header);
  observer.observe(strip);
})();
