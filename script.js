// Change prices here AND in index.html (hero buttons and the Sizes list).
const SIZES = {
  small:  { name: 'Small',  slices: 8,   price: '₱250',   cols: 2,  rows: 4,  scale: 0.5 },
  family: { name: 'Family', slices: 16,  price: '₱420',   cols: 4,  rows: 4,  scale: 0.6 },
  tropa:  { name: 'Tropa',  slices: 24,  price: '₱520',   cols: 4,  rows: 6,  scale: 0.7 },
  xl:     { name: 'XL',     slices: 96,  price: '₱1,350', cols: 8,  rows: 12, scale: 0.92 },
  party:  { name: 'Party',  slices: 120, price: '₱1,900', cols: 10, rows: 12, scale: 1 },
};
const MESSENGER_URL = 'https://m.me/JongsPizza';

const $ = (selector) => document.querySelector(selector);
const tray = $('#tray');
const form = $('#orderForm');
const heroOrder = $('#heroOrder');
const heroPrice = $('#heroPrice');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

let countRun = 0;
function countTo(targets) { // [[element, from, to, prefix], ...]
  const run = ++countRun;
  const start = performance.now();
  const show = (t) => targets.forEach(([el, from, to, prefix]) => {
    el.textContent = prefix + Math.round(from + (to - from) * t).toLocaleString('en-PH');
  });
  if (reduced.matches) return show(1);
  (function tick(now) {
    if (run !== countRun) return; // a newer choice took over
    const t = Math.min(1, Math.max(0, (now - start) / 600));
    show(1 - (1 - t) ** 3);
    if (t < 1) requestAnimationFrame(tick);
  })(start);
}
const toNumber = (text) => Number(text.replace(/[^0-9]/g, ''));

function cutTray(size, announce) {
  const { cols, rows, scale, slices, name, price } = size;
  tray.style.setProperty('--cols', cols);
  tray.style.setProperty('--rows', rows);
  tray.style.setProperty('--scale', scale);
  $('#burst').style.setProperty('--scale', scale);
  $('#burstName').textContent = name;

  const step = 700 / (cols + rows); // the cut sweeps corner to corner in 0.7s
  const pieces = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const piece = document.createElement('i');
      piece.style.backgroundPosition = `${(c / (cols - 1)) * 100}% ${(r / (rows - 1)) * 100}%`;
      piece.style.setProperty('--d', Math.round((r + c) * step));
      pieces.push(piece);
    }
  }
  tray.replaceChildren(...pieces);
  tray.classList.add('cut');

  tray.classList.toggle('intro', !announce); // the opening turns the whole pizza; later picks re-cut it
  const count = $('#count');
  if (announce) {
    const burst = $('#burst');
    burst.classList.remove('pop');
    void burst.offsetWidth; // restart the pop when sizes are picked quickly
    burst.classList.add('pop');
    countTo([[count, toNumber(count.textContent), slices, ''], [heroPrice, toNumber(heroPrice.textContent), toNumber(price), '₱']]);
  } else {
    count.textContent = slices;
    heroPrice.textContent = price;
  }
  heroOrder.textContent = `Order a${name === 'XL' ? 'n' : ''} ${name} pizza`;
  heroOrder.dataset.item = `1 ${name} pizza (${slices} slices, ${price}), flavor: `;
  if (announce) $('#sizeStatus').textContent = `${name}, ${slices} slices, ${price}`;
}

document.querySelectorAll('input[name="size"]').forEach((input) => {
  input.addEventListener('change', () => cutTray(SIZES[input.value], true));
});
// Browsers may restore an earlier choice on reload, so read it instead of assuming Party.
cutTray(SIZES[$('input[name="size"]:checked').value], false);

// Order buttons fill in the form
document.querySelectorAll('a[href="#order"]').forEach((link) => {
  link.addEventListener('click', () => {
    if (!link.dataset.item) return;
    form.elements.items.value = link.dataset.item;
    updatePreview();
  });
});

function buildMessage() {
  const f = form.elements;
  const lines = ['Hi Jong’s Pizza House! I’d like to order:', f.items.value.trim() || '(your order)', '', f.how.value];
  const when = [];
  if (f.date.value) {
    when.push(new Date(`${f.date.value}T00:00`).toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' }));
  }
  if (f.time.value) {
    when.push(new Date(`2000-01-01T${f.time.value}`).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' }));
  }
  if (when.length) lines.push(when.join(', '));
  lines.push(`Name: ${f.name.value.trim() || '(your name)'}`);
  return lines.join('\n');
}

function updatePreview() {
  $('#preview').textContent = buildMessage();
  $('#orderStatus').textContent = '';
}

const now = new Date();
form.elements.date.min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
form.addEventListener('input', updatePreview);
updatePreview();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const status = $('#orderStatus');
  let copied = true;
  try {
    await navigator.clipboard.writeText(buildMessage());
  } catch {
    copied = false;
    getSelection().selectAllChildren($('#preview'));
  }
  const link = Object.assign(document.createElement('a'), { href: MESSENGER_URL, target: '_blank', rel: 'noopener', textContent: 'Open Messenger' });
  status.replaceChildren(
    copied ? 'Message copied. Paste it in the chat and send. ' : 'Copy the selected message above, then paste it in the chat. ',
    link
  );
  if (copied) window.open(MESSENGER_URL, '_blank', 'noopener');
});

// Menu rows with a photo: hover shows it by the cursor, a tap or Enter opens it in the list
const floater = Object.assign(new Image(), { className: 'floater', alt: '' });
document.body.append(floater);
document.querySelectorAll('.list li[data-photo]').forEach((row) => {
  const src = row.dataset.photo;
  const label = row.querySelector('span');
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'peek' });
  button.setAttribute('aria-expanded', 'false');
  label.replaceWith(button);
  button.append(Object.assign(new Image(), { src, alt: '' }), label);
  const panel = Object.assign(document.createElement('div'), { className: 'peek-open' });
  const inner = document.createElement('div');
  inner.append(Object.assign(new Image(), { src, alt: `Photo: ${label.firstChild.textContent.trim()}` }));
  panel.append(inner);
  row.append(panel);

  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  button.addEventListener('click', () => {
    button.setAttribute('aria-expanded', String(!isOpen()));
    floater.classList.remove('on');
  });
  button.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || isOpen()) return;
    if (!floater.src.endsWith(src)) floater.src = src;
    const x = Math.min(event.clientX + 24, innerWidth - 280);
    const y = Math.max(90, Math.min(event.clientY - 130, innerHeight - 280));
    floater.style.transform = `translate(${x}px, ${y}px)`;
    floater.classList.add('on');
  });
  button.addEventListener('pointerleave', () => floater.classList.remove('on'));
});

// Everything below is movement only. Without it the page is complete and still.
if (!reduced.matches) {
  // Flavor strip: a second copy makes the loop seamless
  const strip = $('#strip');
  const list = strip.querySelector('ul');
  const copy = list.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  const toggle = Object.assign(document.createElement('button'), { type: 'button', className: 'strip-toggle' });
  const drawToggle = () => {
    const paused = strip.classList.contains('paused');
    toggle.setAttribute('aria-label', paused ? 'Play moving flavors' : 'Pause moving flavors');
    toggle.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paused ? 'M6 4l14 8-14 8z' : 'M5 4h5v16H5zM14 4h5v16h-5z'}"/></svg>`;
  };
  toggle.addEventListener('click', () => { strip.classList.toggle('paused'); drawToggle(); });
  drawToggle();
  strip.append(copy, toggle);
  strip.classList.add('moving');

  // Photos uncover once. Ones already on screen are left alone.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
        target.classList.replace('wait', 'seen');
        observer.unobserve(target);
        setTimeout(() => target.classList.remove('seen'), 1200);
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.photo').forEach((photo) => {
      if (photo.getBoundingClientRect().top < innerHeight) return;
      photo.classList.add('wait');
      observer.observe(photo);
    });
  }

  // The commercial: each scene's photo arrives in square slices while its panel wipes up
  const ad = $('#ad');
  const adStage = $('.ad-stage');
  const scenes = [...ad.querySelectorAll('.scene')];
  const GRID = 6;
  const slices = scenes.map((scene, index) => {
    if (index === 0) return [];
    const photo = scene.querySelector('.scene-photo');
    const pieces = Array.from({ length: GRID * GRID }, (_, n) => {
      const el = document.createElement('i');
      const row = Math.floor(n / GRID);
      const col = n % GRID;
      return { el, row, col, wait: (row + (GRID - 1 - col)) / (2 * GRID - 2) };
    });
    photo.append(...pieces.map((piece) => piece.el));
    return pieces;
  });
  const progress = scenes.map(() => -1);

  const layAd = () => {
    const nav = $('.nav').offsetHeight;
    ad.style.setProperty('--nav', `${nav}px`);
    ad.style.setProperty('--stage', `calc(100svh - ${nav}px)`);
    ad.style.setProperty('--scenes', scenes.length - 0.5);
    scenes.forEach((scene, index) => {
      const photo = scene.querySelector('.scene-photo');
      const img = photo.querySelector('img');
      if (!img.naturalWidth) return;
      const { offsetWidth: w, offsetHeight: h } = photo;
      const zoom = Math.max(w / img.naturalWidth, h / img.naturalHeight); // same maths as object-fit: cover
      const bw = img.naturalWidth * zoom;
      const bh = img.naturalHeight * zoom;
      slices[index].forEach(({ el, row, col }) => {
        const x = (w / GRID) * col;
        const y = (h / GRID) * row;
        el.style.cssText = `left:${x}px;top:${y}px;width:${w / GRID + 0.5}px;height:${h / GRID + 0.5}px;` +
          `background-image:url("${img.src}");background-size:${bw}px ${bh}px;` +
          `background-position:${(w - bw) / 2 - x}px ${(h - bh) / 2 - y}px;transform:scale(0)`;
      });
      progress[index] = -1;
    });
  };
  const playAd = () => {
    const box = ad.getBoundingClientRect();
    if (box.top > innerHeight || box.bottom < 0) return;
    const run = ad.offsetHeight - adStage.offsetHeight;
    const at = ((adStage.offsetTop) / run) * (scenes.length - 0.5);
    scenes.forEach((scene, index) => {
      // each scene holds for a while, then the next one takes 0.65 of a step to arrive
      const p = index === 0 ? 1 : Math.min(1, Math.max(0, (at - (index - 0.65)) / 0.65));
      if (p === progress[index]) return;
      progress[index] = p;
      scene.style.setProperty('--p', p);
      scene.style.visibility = p === 0 ? 'hidden' : '';
      scene.querySelector('.scene-photo').classList.toggle('slicing', p < 1);
      slices[index].forEach(({ el, wait }) => {
        const t = Math.min(1, Math.max(0, (p - wait * 0.6) / 0.4));
        el.style.transform = `rotate(${(1 - t) * -50}deg) scale(${t})`;
      });
    });
  };
  ad.classList.add('pinned');
  layAd();
  scenes.forEach((scene) => {
    const img = scene.querySelector('img');
    if (!img.complete) img.addEventListener('load', () => { layAd(); playAd(); }, { once: true });
  });

  // Scroll: turn the pizza, fill the outlined headings
  const stage = $('.tray-stage');
  const hero = $('.hero');
  const fills = [...document.querySelectorAll('.fill')];
  fills.forEach((heading) => heading.classList.add('outline'));
  let queued = false;
  const onScroll = () => {
    queued = false;
    playAd();
    if (scrollY < hero.offsetHeight + 100) {
      stage.style.transform = `rotate(${(scrollY / hero.offsetHeight) * 16}deg)`;
    }
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    fills.forEach((heading) => {
      const box = heading.getBoundingClientRect();
      if (box.top > innerHeight || box.bottom < 0) return;
      // starts as the heading enters, full by the time its middle passes 45% of the screen
      const middle = box.top + box.height / 2;
      const done = atEnd ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.9 - middle) / (innerHeight * 0.45)));
      heading.style.setProperty('--fill', `${done * 100}%`);
    });
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { layAd(); queue(); });
  onScroll();
}
// If someone switches reduced motion on or off mid-visit, start again in the right mode
reduced.addEventListener('change', () => location.reload());

$('#year').textContent = now.getFullYear();
