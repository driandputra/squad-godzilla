const el = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];

const header = el('header');
const toggle = el('#toggle');
function menu(open) {
  header.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', open);
  toggle.setAttribute('aria-label', open ? 'Tutup navigasi' : 'Buka navigasi');
}
toggle.addEventListener('click', () => menu(!header.classList.contains('open')));
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) menu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
header.addEventListener('focusout', e => {
  if (e.relatedTarget && !header.contains(e.relatedTarget)) menu(false);
});

const links = all('nav a:not([hidden])');
const sections = links.map(a => el(a.hash));
let previous = -1;
function updateNav() {
  header.classList.toggle('solid', window.scrollY > 12);
  let active = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= innerHeight * 0.42) active = i;
  });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = sections.length - 1;
  if (active === previous) return;
  if (previous >= 0) links[previous].removeAttribute('aria-current');
  links[active].setAttribute('aria-current','location');
  previous = active;
}
addEventListener('scroll', updateNav, {passive:true});
addEventListener('resize', updateNav);
updateNav();

const full = el('#full');

// Tombol fullscreen di bawah Masuk ke Game
const gameFull = full.cloneNode(true);
gameFull.id = 'gameFull';
gameFull.className = 'guide';
gameFull.style.marginTop = '12px';

el('#beranda .actions').after(gameFull);

const fullscreenButtons = [full, gameFull];

function updateFullscreenUI() {
  const active =
    document.fullscreenElement ||
    document.webkitFullscreenElement;

  const label = active
    ? 'Keluar Layar Penuh'
    : 'Layar Penuh';

  fullscreenButtons.forEach(button => {
    button.querySelector('span').textContent = label;
    button.setAttribute('aria-label', label);
  });
}

async function toggleFullscreen() {
  try {
    const root = document.documentElement;

    if (
      document.fullscreenElement ||
      document.webkitFullscreenElement
    ) {
      await (
        document.exitFullscreen ||
        document.webkitExitFullscreen
      ).call(document);
    } else {
      await (
        root.requestFullscreen ||
        root.webkitRequestFullscreen
      ).call(root);
    }
  } catch (error) {
    console.error('Fullscreen gagal:', error);
  }
}

if (
  document.fullscreenEnabled ||
  document.webkitFullscreenEnabled
) {
  fullscreenButtons.forEach(button => {
    button.hidden = false;
    button.addEventListener('click', toggleFullscreen);
  });

  document.addEventListener(
    'fullscreenchange',
    updateFullscreenUI
  );

  document.addEventListener(
    'webkitfullscreenchange',
    updateFullscreenUI
  );

  updateFullscreenUI();
}

const guide = el('#guide');
function selectMode(mode) {
  for (const button of all('[data-mode]')) {
    const selected = button.dataset.mode === mode;
    button.setAttribute('aria-pressed', selected);
    el('#' + button.dataset.mode).hidden = !selected;
  }
}
selectMode(matchMedia('(pointer:coarse)').matches ? 'hp' : 'pc');
all('[data-mode]').forEach(button => button.addEventListener('click', () => selectMode(button.dataset.mode)));
all('[data-controls]').forEach(button => button.addEventListener('click', () => {
  guide.showModal();
  guide.scrollTop = 0;
}));
guide.addEventListener('click', e => {
  if (e.target !== guide) return;
  const box = guide.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) guide.close();
});

const skills = all('.skills details');
const pic = el('#movePic');
skills.forEach((detail, index) => {
  const summary = detail.querySelector('summary');
  detail.addEventListener('toggle', () => {
    if (!detail.open) return;
    skills.forEach(item => { if (item !== detail) item.open = false; });
    pic.src = './intro/' + detail.dataset.pic + '.webp';
    pic.alt = detail.dataset.alt;
    el('#moveName').textContent = '0' + (index+1) + ' / ' + summary.textContent.slice(2).trim();
  });
});
