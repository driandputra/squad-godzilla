(() => {
  const area = document.querySelector('.scene');
  const surface = document.querySelector('#drizzle');
  const canvas = document.querySelector('#titan');
  const rain = surface.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
  const layers = [[],[],[]];
  let scale, left, top;
  let width, height, live = null, loading = false, visible = false;
  let clock = 0, previous = 0, frame = 0, lastModel = -1, lost = false;
  const fps = compact ? 24 : 30;

  function size() {
    width = area.clientWidth;
    height = area.clientHeight;
    const ratio = Math.min(devicePixelRatio, compact ? 1.35 : 1.5);
    surface.width = Math.round(width*ratio);
    surface.height = Math.round(height*ratio);
    rain.setTransform(ratio,0,0,ratio,0,0);
    const count = Math.min(compact?210:700,Math.round(width*height/2450));
    layers.forEach((drops,i) => {
      drops.length = 0;
      for (let k=0; k<count*[.56,.33,.11][i]; k++) {
        drops.push({x:Math.random()*(width+100),y:Math.random()*height,
          speed: (425+290*i)*(.72+.56*Math.random()),length: (8+9*i)*(.58+.88*Math.random())});
      }
    });
    // The same object-fit: cover mapping as the poster and the WebGL layer.
    const [px, py] = getComputedStyle(canvas).objectPosition.split(' ').map(parseFloat);
    scale = Math.max(width/1600,height/900);
    left = (width-1600*scale)*px/100;
    top = (height-900*scale)*py/100;
    live?.resize();
  }
  function shower(dt) {
    rain.clearRect(0,0,width,height);
    const wind = .19+.038*Math.sin(clock*.76);
    layers.forEach((drops,i) => {
      rain.strokeStyle = ['#a8daff2d','#c7edff46','#c7eaff54'][i];
      rain.lineWidth = [.65,.94,1.22][i];
      rain.beginPath();
      for (const d of drops) {
        d.y += dt*d.speed;
        d.x -= dt*d.speed*wind;
        if (d.y > height+32 || d.x < -24) {
          d.x = Math.random()*(width+115);
          d.y = -32;
        }
        rain.moveTo(d.x,d.y);
        rain.lineTo(d.x-d.length*wind,d.y+d.length);
      }
      rain.stroke();
    });
  }
  async function prepare() {
    if (loading || live || !visible || reduce.matches) return;
    loading = true;
    try {
      const photos = ['sky','towers'].map(name => {
        const img = area.querySelector('.'+name);
        img.src = './intro/'+name+'.webp';
        return img.decode();
      });
      const [module] = await Promise.all([import('./titan.js'), ...photos]);
      live = await module.buildTitan(canvas,compact);
    } catch (error) {
      console.warn('Menampilkan poster dengan efek hujan.',error);
    }
  }
  function render(now) {
    frame = requestAnimationFrame(render);
    if (previous && now-previous < 1000/fps-1) return;
    const dt = previous ? Math.min(.09,(now-previous)/1000) : 0;
    previous = now;
    clock += dt;
    shower(dt);
    if (live && !lost) {
      try {
        const eye = live.draw(clock,lastModel < 0 ? 0 : clock-lastModel);
        const x = left + (eye.x+1)*800*scale;
        const y = top + (1-eye.y)*450*scale;
        const radius = (65+7*Math.sin(clock*1.85))*scale;
        const glow = rain.createRadialGradient(x,y,0,x,y,radius);
        glow.addColorStop(0,'#c7fcffef');
        glow.addColorStop(.25,'#08c7ffc7');
        glow.addColorStop(1,'#005bff00');
        rain.fillStyle = glow;
        rain.fillRect(x-radius,y-radius,2*radius,2*radius);
        if (lastModel < 0) area.classList.add('playing');
        lastModel = clock;
      } catch (error) {
        area.classList.remove('playing');
        live.dispose();
        live = null;
        console.warn('Animasi 3D dihentikan.',error);
      }
    }
  }
  function sync() {
    const active = visible && !document.hidden && !reduce.matches;
    if (active && !frame) {
      prepare();
      frame = requestAnimationFrame(render);
    } else if (!active) {
      cancelAnimationFrame(frame);
      previous = frame = 0;
      if (reduce.matches) {
        rain.clearRect(0,0,width,height);
        area.classList.remove('playing');
        lastModel = -1;
      }
    }
  }
  new ResizeObserver(size).observe(area);
  new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    sync();
  }).observe(area);
  reduce.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    lost = true;
    area.classList.remove('playing');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lastModel=-1;
    lost=false;
  });
  addEventListener('pagehide', event => {
    cancelAnimationFrame(frame);
    previous = frame = 0;
    if (!event.persisted) live?.dispose();
  });
  addEventListener('pageshow',sync);
  size();
})();
