import * as THREE from 'three';

function heightToNormalCanvas(heightData, w, h, strength = 2.6) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;

  const sample = (x, y) => heightData[((y + h) % h) * w + ((x + w) % w)];

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      d[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function finalizeTexture(canvas, { repeat = [1, 1], srgb = true, anisotropy = 16 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePBRSet(size, drawFn, repeat = [1, 1], normalStrength = 2.4, anisotropy = 16) {
  const albedoC = document.createElement('canvas');
  albedoC.width = size;
  albedoC.height = size;
  const actx = albedoC.getContext('2d');

  const roughC = document.createElement('canvas');
  roughC.width = size;
  roughC.height = size;
  const rctx = roughC.getContext('2d');

  const height = new Float32Array(size * size);
  drawFn(actx, rctx, height, size);

  const normalC = heightToNormalCanvas(height, size, size, normalStrength);

  return {
    map: finalizeTexture(albedoC, { repeat, srgb: true, anisotropy }),
    normalMap: finalizeTexture(normalC, { repeat, srgb: false, anisotropy }),
    roughnessMap: finalizeTexture(roughC, { repeat, srgb: false, anisotropy })
  };
}

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function createKashmirTextures(maxAnisotropy = 16) {
  // 1. High-Res Taq Brick + Deodar Timber Runner Bands (1024x1024)
  const taq = makePBRSet(512, (actx, rctx, height, s) => {
    // Mortar base
    actx.fillStyle = '#8b7e72';
    actx.fillRect(0, 0, s, s);
    rctx.fillStyle = 'rgb(235,235,235)';
    rctx.fillRect(0, 0, s, s);

    const bh = 24;
    const bw = 56;
    for (let y = 0; y < s; y += bh) {
      const row = Math.floor(y / bh);
      const off = (row % 2) * (bw / 2);
      for (let x = -bw; x < s + bw; x += bw) {
        const h = hash2(x + off, y);
        const r = Math.round(118 + h * 36);
        const g = Math.round(58 + h * 22);
        const b = Math.round(40 + h * 16);
        actx.fillStyle = `rgb(${r},${g},${b})`;
        actx.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);

        const rg = Math.round(180 + h * 45);
        rctx.fillStyle = `rgb(${rg},${rg},${rg})`;
        rctx.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);

        for (let py = Math.max(0, y + 2); py < Math.min(s, y + bh - 2); py++) {
          for (let px = Math.max(0, x + off + 2); px < Math.min(s, x + off + bw - 2); px++) {
            height[py * s + px] = 0.68 + h * 0.16;
          }
        }
      }
    }

    // Horizontal Deodar timber lacing (hatab)
    for (const bandY of [88, 256, 424]) {
      actx.fillStyle = '#3b2416';
      actx.fillRect(0, bandY, s, 28);
      rctx.fillStyle = 'rgb(165,165,165)';
      rctx.fillRect(0, bandY, s, 28);
      for (let py = bandY; py < bandY + 28; py++) {
        const grain = Math.sin(py * 0.7) * 0.08;
        actx.fillStyle = py % 4 === 0 ? 'rgba(255,220,180,0.06)' : 'rgba(0,0,0,0.08)';
        actx.fillRect(0, py, s, 1);
        for (let px = 0; px < s; px++) {
          height[py * s + px] = 0.92 + grain;
        }
      }
    }
  }, [2, 2], 2.8, maxAnisotropy);

  // 2. Dhajji-Dewari Timber Frame & Lime Plaster
  const dhajji = makePBRSet(512, (actx, rctx, height, s) => {
    actx.fillStyle = '#d5cab8';
    actx.fillRect(0, 0, s, s);
    rctx.fillStyle = 'rgb(225,225,225)';
    rctx.fillRect(0, 0, s, s);

    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        const n = hash2(x, y);
        const v = Math.round(205 + n * 24);
        actx.fillStyle = `rgb(${v}, ${v - 10}, ${v - 24})`;
        actx.fillRect(x, y, 2, 2);
        const hv = 0.45 + n * 0.1;
        height[y * s + x] = hv;
        height[y * s + x + 1] = hv;
      }
    }

    const drawBeam = (x0, y0, x1, y1, w) => {
      actx.strokeStyle = '#3a2315';
      actx.lineWidth = w;
      actx.beginPath();
      actx.moveTo(x0, y0);
      actx.lineTo(x1, y1);
      actx.stroke();

      rctx.strokeStyle = 'rgb(155,155,155)';
      rctx.lineWidth = w;
      rctx.beginPath();
      rctx.moveTo(x0, y0);
      rctx.lineTo(x1, y1);
      rctx.stroke();
    };
    drawBeam(0, 12, s, 12, 24);
    drawBeam(0, s - 12, s, s - 12, 24);
    drawBeam(12, 0, 12, s, 24);
    drawBeam(s - 12, 0, s - 12, s, 24);
    drawBeam(s / 2, 0, s / 2, s, 18);
    drawBeam(0, s / 2, s, s / 2, 18);
    drawBeam(0, 0, s / 2, s / 2, 14);
    drawBeam(s, 0, s / 2, s / 2, 14);
    drawBeam(0, s, s / 2, s / 2, 14);
    drawBeam(s, s, s / 2, s / 2, 14);

    // Raise timber height in heightfield
    const imgData = actx.getImageData(0, 0, s, s).data;
    for (let i = 0; i < s * s; i++) {
      if (imgData[i * 4] < 95) height[i] = 0.95;
    }
  }, [2, 1], 2.5, maxAnisotropy);

  // 3. Boulevard Asphalt with Aggregate + Puddle Roughness Map
  const asphalt = makePBRSet(512, (actx, rctx, height, s) => {
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        const n = hash2(x, y);
        const puddle = Math.sin(x * 0.025) * Math.cos(y * 0.03) + n * 0.2;
        const isWet = puddle > 0.65;
        const base = isWet ? 26 + n * 10 : 44 + n * 18;
        actx.fillStyle = `rgb(${base},${base + 2},${base + 5})`;
        actx.fillRect(x, y, 2, 2);
        const rg = isWet ? 24 : Math.round(175 + n * 50);
        rctx.fillStyle = `rgb(${rg},${rg},${rg})`;
        rctx.fillRect(x, y, 2, 2);
        const hv = isWet ? 0.35 : 0.48 + n * 0.16;
        height[y * s + x] = hv;
        height[y * s + x + 1] = hv;
      }
    }
    // Sidewalks / gutters & crisp double yellow/white markings
    actx.fillStyle = '#9aa1ab';
    actx.fillRect(0, 0, 22, s);
    actx.fillRect(s - 22, 0, 22, s);
    actx.fillStyle = '#f5f5f4';
    actx.fillRect(26, 0, 6, s);
    actx.fillRect(s - 32, 0, 6, s);
    actx.fillStyle = '#eab308';
    for (let y = 12; y < s; y += 64) {
      actx.fillRect(s / 2 - 4, y, 8, 36);
    }
  }, [1, 18], 1.6, maxAnisotropy);

  // 4. Devri Cobblestone Plaza
  const cobblestone = makePBRSet(512, (actx, rctx, height, s) => {
    actx.fillStyle = '#2d3138';
    actx.fillRect(0, 0, s, s);
    rctx.fillStyle = 'rgb(210,210,210)';
    rctx.fillRect(0, 0, s, s);

    const step = 42;
    for (let y = 0; y < s; y += step) {
      const off = (Math.floor(y / step) % 2) * (step / 2);
      for (let x = -step; x < s + step; x += step) {
        const h = hash2(x + off, y);
        const wet = h > 0.72;
        const c = Math.round((wet ? 58 : 82) + h * 30);
        actx.fillStyle = `rgb(${c}, ${c + 2}, ${c + 6})`;
        actx.fillRect(x + off + 3, y + 3, step - 6, step - 6);

        const rg = wet ? 45 : Math.round(150 + h * 55);
        rctx.fillStyle = `rgb(${rg},${rg},${rg})`;
        rctx.fillRect(x + off + 3, y + 3, step - 6, step - 6);

        for (let py = Math.max(0, y + 3); py < Math.min(s, y + step - 3); py++) {
          for (let px = Math.max(0, x + off + 3); px < Math.min(s, x + off + step - 3); px++) {
            height[py * s + px] = 0.75 + h * 0.15;
          }
        }
      }
    }
  }, [14, 14], 2.5, maxAnisotropy);

  // 5. Corrugated Galvanized Zinc Roof
  const zincRoof = makePBRSet(256, (actx, rctx, height, s) => {
    for (let x = 0; x < s; x++) {
      const wave = Math.sin((x / s) * Math.PI * 24);
      const c = Math.round(105 + wave * 24);
      actx.fillStyle = `rgb(${c},${c + 4},${c + 10})`;
      actx.fillRect(x, 0, 1, s);
      const rg = Math.round(115 - wave * 25);
      rctx.fillStyle = `rgb(${rg},${rg},${rg})`;
      rctx.fillRect(x, 0, 1, s);
      for (let y = 0; y < s; y++) {
        height[y * s + x] = 0.5 + wave * 0.35;
      }
    }
  }, [4, 4], 2.2, maxAnisotropy);

  // 6. Cedarwood Planks
  const cedar = makePBRSet(256, (actx, rctx, height, s) => {
    actx.fillStyle = '#5c3a23';
    actx.fillRect(0, 0, s, s);
    rctx.fillStyle = 'rgb(165,165,165)';
    rctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 24) {
      const h = hash2(0, y);
      const r = Math.round(86 + h * 26);
      const g = Math.round(52 + h * 18);
      const b = Math.round(31 + h * 12);
      actx.fillStyle = `rgb(${r},${g},${b})`;
      actx.fillRect(0, y + 1, s, 22);
      for (let py = y + 1; py < Math.min(s, y + 23); py++) {
        for (let px = 0; px < s; px++) {
          height[py * s + px] = 0.72 + Math.sin(px * 0.15 + h * 6) * 0.05;
        }
      }
    }
  }, [2, 2], 2.0, maxAnisotropy);

  // 7. Pinjrakari Lattice & Reflective Glass Windows
  const pinjraWindow = makePBRSet(256, (actx, rctx, height, s) => {
    actx.fillStyle = '#19222d';
    actx.fillRect(0, 0, s, s);
    rctx.fillStyle = 'rgb(28,28,28)'; // glossy reflective glass!
    rctx.fillRect(0, 0, s, s);

    // Warm interior glow behind lattice
    const grad = actx.createRadialGradient(s / 2, s / 2, 12, s / 2, s / 2, s * 0.55);
    grad.addColorStop(0, '#ffcf7d');
    grad.addColorStop(0.65, '#c47b35');
    grad.addColorStop(1, '#261a14');
    actx.fillStyle = grad;
    actx.fillRect(14, 14, s - 28, s - 28);

    // Carved Deodar lattice grid
    actx.strokeStyle = '#3b2416';
    actx.lineWidth = 10;
    actx.strokeRect(10, 10, s - 20, s - 20);
    actx.lineWidth = 5;
    for (let i = 32; i < s - 16; i += 32) {
      actx.beginPath();
      actx.moveTo(i, 12); actx.lineTo(i, s - 12);
      actx.moveTo(12, i); actx.lineTo(s - 12, i);
      actx.stroke();
    }
    actx.lineWidth = 3;
    for (let d = -s; d < s * 2; d += 36) {
      actx.beginPath();
      actx.moveTo(d, 12); actx.lineTo(d + s, s - 12);
      actx.moveTo(d, s - 12); actx.lineTo(d + s, 12);
      actx.stroke();
    }

    const img = actx.getImageData(0, 0, s, s).data;
    for (let i = 0; i < s * s; i++) {
      const isWood = img[i * 4] < 80 && img[i * 4 + 1] < 60;
      if (isWood) {
        height[i] = 0.9;
        rctx.fillStyle = 'rgb(190,190,190)';
        rctx.fillRect(i % s, Math.floor(i / s), 1, 1);
      } else {
        height[i] = 0.25;
      }
    }
  }, [1, 1], 2.2, maxAnisotropy);

  // 8. Kashmiri Shopfront Signs
  const makeSignTex = (title, sub, bgHex, fgHex) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = fgHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = fgHex;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 62);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(sub, 256, 98);
    return finalizeTexture(c, { repeat: [1, 1], srgb: true, anisotropy: maxAnisotropy });
  };

  const shopSigns = [
    makeSignTex('KASHMIR SAFFRON & SHAWLS', 'LAL CHOWK HERITAGE EMPORIUM', '#3b1518', '#fbbf24'),
    makeSignTex('DAL LAKE SHIKARA GHAT', 'BOULEVARD ROAD • SRINAGAR', '#0c2d48', '#38bdf8'),
    makeSignTex('J&K EMERGENCY 108', 'RESIDENCY ROAD DISPATCH', '#1e293b', '#f87171'),
    makeSignTex('CHINAR ARTISAN CAFE', 'POLO VIEW PROMENADE', '#143628', '#a7f3d0')
  ];

  return { taq, dhajji, asphalt, cobblestone, zincRoof, cedar, pinjraWindow, shopSigns };
}
