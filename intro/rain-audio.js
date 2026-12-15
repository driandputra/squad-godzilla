// Suara hujan dibuat langsung di Web Audio tanpa file media eksternal.
(() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const toggle = document.querySelector('#rainSound');
  const home = document.querySelector('#beranda');
  const guide = document.querySelector('#guide');
  if (!Audio) return;

  let context, volume, last = -1, stopTimer, leaving = false, off = false;
  let unlocked = false;
  try { off = localStorage.getItem('zilloria-rain-off') === '1'; } catch {}
  toggle.hidden = false;

  function updateButton() {
    toggle.setAttribute('aria-pressed', String(unlocked && !off));
    toggle.title = unlocked && !off ? 'Matikan suara hujan' : 'Aktifkan suara hujan';
  }

  function createRain() {
    context = new Audio();
    volume = context.createGain();
    volume.gain.value = 0;
    volume.connect(context.destination);

    // Two decorrelated channels. Mix distant weather with small, close splashes.
    const rate = 24000;
    const bed = context.createBuffer(2, rate * 7, rate);
    for (let channel=0; channel<2; channel++) {
      const data = bed.getChannelData(channel);
      let wind=0, rain=0;
      for (let i=0; i<data.length; i++) {
        const n = Math.random()*2-1;
        wind += .033*(n-wind);
        rain += .57*(n-rain);
        data[i] = wind*.27 + rain*.086;
      }
      for (let n=0; n<1150; n++) {
        const start = Math.floor(Math.random()*data.length);
        const frequency = 900 + Math.random()*4300;
        const amp = .025 + .16*Math.random()**4;
        let a = 0;
        for (let i=0; i<580; i++) {
          a += 2*Math.PI*(frequency+i*1.2)/rate;
          const env = Math.min(i/22,1)*Math.exp(-i/85);
          data[(start+i)%data.length] += amp*env*(Math.sin(a)*.52 + Math.random()-.5);
        }
      }
    }
    const source = context.createBufferSource();
    source.buffer = bed;
    source.loop = true;
    const breeze = context.createGain();
    breeze.gain.value = .93;
    const pulse = context.createOscillator();
    pulse.frequency.value = .133;
    const amount = context.createGain();
    amount.gain.value = .07;
    pulse.connect(amount).connect(breeze.gain);
    pulse.start();
    source.connect(breeze).connect(volume);
    source.start();
    context.addEventListener('statechange', () => {
      if (context.state === 'running') {
        unlocked = true;
        updateButton();
        adjust();
      }
    });
  }

  function level() {
    if (off || leaving || guide.open || document.hidden) return 0;
    const bounds = home.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, -bounds.top / (bounds.height*.76)));
    return .48*(1 - t*t*(3-2*t));
  }

  function adjust() {
    if (!context) return;
    const target = level();
    if (target === last) return;
    last = target;
    clearTimeout(stopTimer);
    if (target > 0 && unlocked && context.state === 'suspended') {
      context.resume().catch(()=>{});
    }
    const now = context.currentTime;
    const gain = volume.gain;
    const from = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(from, now);
    const duration = leaving ? .5 : target === 0 ? .4 : from === 0 ? .85 : .19;
    gain.linearRampToValueAtTime(target, now + duration);
    if (target === 0) {
      stopTimer = setTimeout(() => {
        if (last !== 0) return;
        gain.cancelScheduledValues(context.currentTime);
        gain.setValueAtTime(0, context.currentTime);
        if (context.state === 'running') context.suspend().catch(()=>{});
      }, duration*1000+80);
    }
  }

  function enable() {
    if (off || leaving || document.hidden) return;
    try {
      if (!context) createRain();
      if (context.state === 'running') unlocked = true;
      else context.resume().catch(()=>{});
      updateButton();
      adjust();
    } catch {
      toggle.hidden = true;
    }
  }

  // Browsers with autoplay restrictions wait for a real, non-navigation gesture.
  function firstGesture(event) {
    if (off || unlocked || event.target.closest?.('a[href="./game.html"],#rainSound,summary,dialog') || window.scrollY >= home.clientHeight) return;
    if (event.type === 'keydown' && ['Tab','Escape','Shift','Alt','Control','Meta'].includes(event.key)) return;
    enable();
  }
  addEventListener('click', firstGesture);
  addEventListener('keydown', firstGesture);
  toggle.addEventListener('click', () => {
    off = unlocked && !off;
    try { localStorage.setItem('zilloria-rain-off', off ? '1':'0'); } catch {}
    if (!off) enable();
    updateButton();
    adjust();
  });
  // If the user opens the page partway down, wait until the hero is visible.
  addEventListener('scroll', adjust, {passive:true});
  addEventListener('resize', adjust);
  new MutationObserver(adjust).observe(guide, {attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange', adjust);

  // Keep the document alive only for the audible part of the transition.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href="./game.html"]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (leaving) { event.preventDefault(); return; }
    const audible = context?.state === 'running' && volume.gain.value > .001;
    leaving = true;
    adjust();
    if (!audible) return;
    event.preventDefault();
    document.documentElement.classList.add('entering');
    setTimeout(() => location.assign(link.href), 535);
  });
  addEventListener('pagehide', () => {
    if (!context) return;
    clearTimeout(stopTimer);
    volume.gain.cancelScheduledValues(context.currentTime);
    volume.gain.setValueAtTime(0,context.currentTime);
    context.suspend().catch(()=>{});
  });
  addEventListener('pageshow', event => {
    if (!event.persisted) return;
    leaving = false;
    document.documentElement.classList.remove('entering');
    if (guide.open) guide.close();
    last = -1;
    adjust();
  });
  updateButton();
  if (!off && level() > 0) enable();
})();
