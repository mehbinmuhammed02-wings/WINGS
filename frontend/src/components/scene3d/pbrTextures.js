import * as THREE from 'three';

function createCanvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function makeTiledTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

let cachedSet = null;

/**
 * Generates lightweight procedural PBR textures once per app session
 * for sunlit lawns, textured asphalt, Bauhaus stucco, roof gravel, foliage, water, and paving stones.
 */
export function getArchitecturalTextures() {
  if (cachedSet) return cachedSet;

  // 1. Sunlit Lawn Grass (organic variation + subtle warm mower bands)
  const grassCanvas = createCanvas(256);
  const gCtx = grassCanvas.getContext('2d');
  gCtx.fillStyle = '#4A6B30';
  gCtx.fillRect(0, 0, 256, 256);
  for (let s = 0; s < 8; s++) {
    gCtx.fillStyle = s % 2 === 0 ? 'rgba(98, 134, 56, 0.14)' : 'rgba(42, 68, 28, 0.14)';
    gCtx.fillRect(s * 32, 0, 32, 256);
  }
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const pick = Math.random();
    gCtx.fillStyle =
      pick > 0.65 ? '#5E843C' : pick > 0.3 ? '#3A5825' : '#739148';
    gCtx.fillRect(x, y, 2, 2);
  }
  const grassMap = makeTiledTexture(grassCanvas, 18, 18, true);

  // 2. Textured Warm Asphalt Road
  const roadCanvas = createCanvas(256);
  const rCtx = roadCanvas.getContext('2d');
  rCtx.fillStyle = '#53585D';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const v = 64 + Math.floor(Math.random() * 38);
    rCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    rCtx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  const asphaltMap = makeTiledTexture(roadCanvas, 10, 4, true);

  // 3. Architectural Stucco Plaster (Micro grain + warmth)
  const stuccoCanvas = createCanvas(128);
  const sCtx = stuccoCanvas.getContext('2d');
  sCtx.fillStyle = '#F3F2EC';
  sCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2000; i++) {
    const shade = 228 + Math.floor(Math.random() * 24);
    sCtx.fillStyle = `rgb(${shade},${shade - 1},${shade - 6})`;
    sCtx.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5);
  }
  const stuccoMap = makeTiledTexture(stuccoCanvas, 2, 2, true);

  // 4. Flat Roof Ballast Gravel
  const roofCanvas = createCanvas(128);
  const rfCtx = roofCanvas.getContext('2d');
  rfCtx.fillStyle = '#50555B';
  rfCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) {
    const shade = 62 + Math.floor(Math.random() * 52);
    rfCtx.fillStyle = `rgb(${shade},${shade + 1},${shade + 3})`;
    rfCtx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const roofGravelMap = makeTiledTexture(roofCanvas, 3, 3, true);

  // 5. Block Stone Driveway Pavers
  const paverCanvas = createCanvas(128);
  const pCtx = paverCanvas.getContext('2d');
  pCtx.fillStyle = '#737980';
  pCtx.fillRect(0, 0, 128, 128);
  pCtx.strokeStyle = 'rgba(40, 45, 50, 0.32)';
  pCtx.lineWidth = 1;
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 24) {
      const offset = (y / 16) % 2 === 0 ? 0 : 12;
      const v = 104 + ((x + y) % 18);
      pCtx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      pCtx.fillRect((x + offset) % 128, y, 23, 15);
      pCtx.strokeRect((x + offset) % 128, y, 24, 16);
    }
  }
  const paverMap = makeTiledTexture(paverCanvas, 3, 3, true);

  // 6. Botanical Leaf / Hedge Cluster Texture
  const leafCanvas = createCanvas(128);
  const lCtx = leafCanvas.getContext('2d');
  lCtx.fillStyle = '#365828';
  lCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1600; i++) {
    const pick = Math.random();
    lCtx.fillStyle =
      pick > 0.65 ? '#558239' : pick > 0.3 ? '#2B4A1E' : '#436A2E';
    lCtx.beginPath();
    lCtx.arc(Math.random() * 128, Math.random() * 128, 1.5 + Math.random() * 2, 0, Math.PI * 2);
    lCtx.fill();
  }
  const foliageMap = makeTiledTexture(leafCanvas, 3, 3, true);

  // 7. Swimming Pool Rippled Turquoise Water
  const poolCanvas = createCanvas(128);
  const wCtx = poolCanvas.getContext('2d');
  wCtx.fillStyle = '#1D8CB4';
  wCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) {
    wCtx.strokeStyle = 'rgba(148, 235, 255, 0.28)';
    wCtx.lineWidth = 2;
    wCtx.beginPath();
    wCtx.ellipse(
      Math.random() * 128,
      Math.random() * 128,
      10 + Math.random() * 16,
      4 + Math.random() * 8,
      0.3,
      0,
      Math.PI * 2
    );
    wCtx.stroke();
  }
  const waterMap = makeTiledTexture(poolCanvas, 2, 2, true);

  // 8. Architectural Cedar Wood Grain
  const woodCanvas = createCanvas(128);
  const wdCtx = woodCanvas.getContext('2d');
  wdCtx.fillStyle = '#8F6442';
  wdCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    wdCtx.fillStyle = y % 16 === 0 ? 'rgba(65, 40, 22, 0.25)' : 'rgba(180, 130, 88, 0.16)';
    wdCtx.fillRect(0, y, 128, 7);
  }
  const woodMap = makeTiledTexture(woodCanvas, 2, 2, true);

  // 8b. Architectural Dressed Stone / Sandstone Cladding
  const stoneCanvas = createCanvas(128);
  const stCtx = stoneCanvas.getContext('2d');
  stCtx.fillStyle = '#CEC2AE';
  stCtx.fillRect(0, 0, 128, 128);
  stCtx.strokeStyle = 'rgba(72, 64, 54, 0.24)';
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 32) {
      const off = (y / 16) % 2 === 0 ? 0 : 16;
      const v = 188 + ((x * 3 + y) % 26);
      stCtx.fillStyle = `rgb(${v},${v - 8},${v - 20})`;
      stCtx.fillRect((x + off) % 128, y, 31, 15);
      stCtx.strokeRect((x + off) % 128, y, 32, 16);
    }
  }
  const stoneMap = makeTiledTexture(stoneCanvas, 2, 2, true);

  // 9. Procedural Equirectangular Environment Reflection Map (zero CDN fetches!)
  const envCanvas = createCanvas(256);
  envCanvas.height = 128;
  const eCtx = envCanvas.getContext('2d');
  const grad = eCtx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, '#72B0DA'); // Zenith sky
  grad.addColorStop(0.45, '#DFDFC7'); // Warm golden haze horizon
  grad.addColorStop(0.52, '#FFE0A3'); // Sunlit glow band
  grad.addColorStop(0.58, '#4F6C3A'); // Distant sunlit foliage ground bounce
  grad.addColorStop(1.0, '#273524'); // Dark earth bounce
  eCtx.fillStyle = grad;
  eCtx.fillRect(0, 0, 256, 128);
  // Subtle warm sun disc reflection spot
  const sunGrad = eCtx.createRadialGradient(185, 52, 2, 185, 52, 32);
  sunGrad.addColorStop(0, 'rgba(255, 248, 224, 1)');
  sunGrad.addColorStop(0.4, 'rgba(255, 220, 148, 0.6)');
  sunGrad.addColorStop(1, 'rgba(255, 220, 148, 0)');
  eCtx.fillStyle = sunGrad;
  eCtx.fillRect(0, 0, 256, 128);

  const envMap = new THREE.CanvasTexture(envCanvas);
  envMap.mapping = THREE.EquirectangularReflectionMapping;
  envMap.colorSpace = THREE.SRGBColorSpace;
  envMap.needsUpdate = true;

  cachedSet = {
    grassMap,
    asphaltMap,
    stuccoMap,
    roofGravelMap,
    paverMap,
    foliageMap,
    waterMap,
    woodMap,
    stoneMap,
    envMap,
  };
  return cachedSet;
}
