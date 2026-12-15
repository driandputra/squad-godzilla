// Use the same Three.js runtime and voxel rig as the game.
import {
  x as Renderer, z as Scene, P as PerspectiveCamera, J as HemisphereLight,
  K as Sun, Q as PointLight, h as Filmic
} from '../assets/three-BBkNbYY9.js';
import {c as character, p as pose} from '../assets/voxel-DP8x-78z.js';

export async function buildTitan(canvas, compact) {
  const renderer = new Renderer({
    canvas, alpha:true, antialias:true, powerPreference:'low-power'
  });
  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 16/9, .2, 100);
  camera.position.set(-23,6.2,-16);
  camera.lookAt(0,12.2,-1.2);
  camera.setViewOffset(1600,900,-376,-58.5,1600,900);
  renderer.toneMapping = Filmic;
  renderer.shadowMap.enabled = !compact;
  renderer.shadowMap.type = 1;
  const beast = character();
  const detail = compact ? 1 : 2;
  let then = performance.now();
  for (const step of beast.generate([detail])) {
    if (performance.now()-then>9) {
      await new Promise(resolve=>requestAnimationFrame(resolve));
      then = performance.now();
    }
  }
  beast.detail(detail);
  beast.root.traverse(part => {
    if (!part.isMesh || !part.material.isMeshStandardMaterial) return;
    part.receiveShadow = part.castShadow = !compact;
    part.material.metalness = .34;
    part.material.roughness = .49;
  });
  scene.add(beast.root, new HemisphereLight(0x779ed7,0x9c569a,.56));

  function sun(x,y,z,color,power) {
    const lamp = new Sun(color,power);
    lamp.position.set(x,13+y,z);
    lamp.target.position.set(0,13,0);
    scene.add(lamp,lamp.target);
    return lamp;
  }
  const moon = sun(18,19,3,0x75cfff,10.5);
  if (!compact) {
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024,1024);
    Object.assign(moon.shadow.camera, {left:-15,right:15,top:15,bottom:-15,near:.1,far:80});
    moon.shadow.normalBias = .04;
    moon.shadow.bias = -.00018;
  }
  sun(-12,15,-17,0x769ed8,1.55);
  sun(-9,6,16,0x1388ff,7);
  sun(8,1,-18,0x4db4ff,4.9);
  const chest = new PointLight(0x008cff,250,9);
  chest.position.set(-4,14,2);
  const ember = new PointLight(0xff6432,65,13);
  ember.position.set(-6,7,-8);
  const breath = new PointLight(0x01caff,35,6);
  breath.position.set(-2,12,-7);
  scene.add(chest,ember,breath);

  const rest = {time:0,speed:0,charge:.9,action:'',elapsed:0,turn:0,
                recoil:0,pitch:0,footLevel:[0,0],height:0};
  function resize() {
    const size = Math.max(canvas.clientWidth,canvas.clientHeight*16/9);
    const w = 16*Math.round(Math.min(compact?992:1920,size*Math.min(1.45,devicePixelRatio))/16);
    renderer.setSize(w, w*9/16, false);
  }
  resize();
  // Follow the near eye through the neck and head transforms.
  const eye = beast.root.position.clone();
  function draw(time,dt) {
    const t = time+1;
    const inhale = Math.sin(1.85*t);
    const lift = ((1-Math.cos(.68*time))*.5)**5;
    rest.time = t;
    pose(beast,rest,dt);
    beast.body.rotation.y = .045*Math.sin(.78*time);
    beast.body.position.y += .07*inhale + .12*lift;
    beast.neck.rotation.x = -.115 + .035*inhale + .08*lift;
    beast.head.rotation.set(.044+.04*Math.sin(1.6*t)+.092*lift,
      .055+.13*Math.sin(.92*time),-.06-.033*Math.cos(t));
    beast.jaw.rotation.x = -.46-.13*inhale-.38*lift;
    beast.arms[0].rotation.x = .41+.07*inhale;
    beast.plates.forEach((mat,i) => {
      const power = .94+.16*Math.sin(time*2+i*.5)+lift*.35;
      mat.color.setRGB(.02,1.85*power,5.3*power);
    });
    chest.intensity = 245+50*inhale;
    breath.intensity = 25+30*lift;
    ember.intensity = 61+6*Math.sin(time*8)+3*Math.sin(time*13);
    renderer.render(scene,camera);
    eye.set(-2.33,.73,-1.91).applyMatrix4(beast.head.matrixWorld).project(camera);
    return eye;
  }
  return {draw,resize,dispose() {
    beast.dispose();
    moon.shadow.dispose();
    renderer.dispose();
  }};
}
