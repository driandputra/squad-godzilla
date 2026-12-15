// Untuk mengganti foto, timpa gambar JPG di folder foto/ dengan nama file yang sama.
// Rasio potret 3:4 disarankan. Titik fokus bisa diubah lewat properti posisi.
(() => {
  const tim = [
    { nama: 'Adrian Diva Syaputra', foto: 'adrian.jpg' },
    { nama: 'Andreas Konipasema', foto: 'andre.jpg' },
    { nama: 'Agus Ferianto', foto: 'agus.jpg' },
    { nama: 'Davin Kriswanto', foto: 'davin.jpg' },
    { nama: 'M. Luthfi Anshari', foto: 'luthfi.jpg' },
    { nama: 'Nur Alamsyah', foto: 'alam.jpg' },
    { nama: 'Xaristo Julson Thenu', foto: 'xaristo.jpg' }
  ];

  const list = document.querySelector('#tim .members');
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reveal = motion && 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        let delay = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const item = entry.target;
          item.style.setProperty('--delay', delay + 'ms');
          item.classList.add('in-view');
          reveal.unobserve(item);
          delay += 65;
        }
      }, {threshold: .08})
    : null;

  for (const {nama, foto, posisi} of tim) {
    const item = document.createElement('li');
    const frame = document.createElement('div');
    frame.className = 'portrait';
    const img = new Image();
    img.width = 450;
    img.height = 600;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    if (posisi) img.style.objectPosition = posisi;
    img.addEventListener('error', () => {
      const fallback = document.createElement('span');
      fallback.setAttribute('aria-hidden','true');
      fallback.textContent = nama.split(' ').map(word => word[0]).join('');
      frame.replaceChildren(fallback);
    }, {once:true});
    img.src = './foto/' + foto;
    const label = document.createElement('span');
    label.className = 'member-name';
    label.textContent = nama;
    frame.append(img);
    item.append(frame, label);
    list.append(item);
    reveal?.observe(item);
  }
})();
