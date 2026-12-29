import * as THREE from 'three';

function makeCanvas(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createKashmirTextures() {
  // 1. Taq Masonry: Kashmiri kiln brick + horizontal Deodar timber runner bands
  const taqWall = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6d3f2c';
    ctx.fillRect(0, 0, w, h);
    const brickH = 16;
    const brickW = 32;
    for (let y = 0; y < h; y += brickH) {
      const offset = ((y / brickH) % 2) * (brickW / 2);
      for (let x = -brickW; x < w + brickW; x += brickW) {
        const shade = ((x * 13 + y * 7) % 25) - 12;
        ctx.fillStyle = `rgb(${115 + shade}, ${64 + Math.floor(shade * 0.6)}, ${45 + Math.floor(shade * 0.4)})`;
        ctx.fillRect(x + offset + 1, y + 1, brickW - 2, brickH - 2);
      }
    }
    // Horizontal Deodar timber runner bands (Taq seismic lacing)
    for (const bandY of [48, 128, 208]) {
      ctx.fillStyle = '#3d281a';
      ctx.fillRect(0, bandY, w, 18);
      ctx.fillStyle = '#523724';
      ctx.fillRect(0, bandY + 3, w, 4);
      ctx.fillRect(0, bandY + 11, w, 3);
    }
  });
  taqWall.repeat.set(2, 2);

  // 2. Dhajji-Dewari: Timber-braced plaster & brick infill
  const dhajjiWall = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cfc4b2';
    ctx.fillRect(0, 0, w, h);
    // Subtle plaster grain
    for (let i = 0; i < 600; i++) {
      const px = (i * 73) % w;
      const py = (i * 137) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(px, py, 4, 4);
    }
    // Timber frame & diagonal braces
    ctx.strokeStyle = '#40291a';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.lineWidth = 8;
    ctx.moveTo(0, 0); ctx.lineTo(w / 2, h / 2);
    ctx.moveTo(w, 0); ctx.lineTo(w / 2, h / 2);
    ctx.moveTo(0, h); ctx.lineTo(w / 2, h / 2);
    ctx.moveTo(w, h); ctx.lineTo(w / 2, h / 2);
    ctx.stroke();
  });
  dhajjiWall.repeat.set(2, 1);

  // 3. Pinjrakari Lattice Window Texture
  const pinjraWindow = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#241811';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e2a856';
    ctx.fillRect(10, 10, w - 20, h - 20);
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 4;
    for (let i = 16; i < w - 10; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 10); ctx.lineTo(i, h - 10);
      ctx.moveTo(10, i); ctx.lineTo(w - 10, i);
      ctx.stroke();
    }
    // Diamond lattice
    ctx.lineWidth = 2;
    for (let d = -w; d < w * 2; d += 24) {
      ctx.beginPath();
      ctx.moveTo(d, 10); ctx.lineTo(d + h, h - 10);
      ctx.moveTo(d, h - 10); ctx.lineTo(d + h, 10);
      ctx.stroke();
    }
  });

  // 4. Corrugated Galvanized Zinc Roof
  const zincRoof = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#5c6670';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = (x / 8) % 2 === 0 ? '#6e7883' : '#4a535c';
      ctx.fillRect(x, 0, 4, h);
    }
  });
  zincRoof.repeat.set(3, 3);

  // 5. Boulevard Road Asphalt with center divider
  const asphaltRoad = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2b2f36';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const px = (i * 97) % w;
      const py = (i * 53) % h;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(px, py, 3, 3);
    }
    // Side curbs
    ctx.fillStyle = '#8b8e94';
    ctx.fillRect(0, 0, 14, h);
    ctx.fillRect(w - 14, 0, 14, h);
    // Dashed center line
    ctx.fillStyle = '#e6c35c';
    for (let y = 8; y < h; y += 44) {
      ctx.fillRect(w / 2 - 3, y, 6, 24);
    }
  });
  asphaltRoad.repeat.set(1, 20);

  // 6. Cedarwood planks (Houseboats & Shikaras & Zero Bridge)
  const cedarWood = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4e3220';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 24) {
      const shade = ((y * 19) % 16) - 8;
      ctx.fillStyle = `rgb(${82 + shade}, ${52 + shade}, ${32 + Math.floor(shade * 0.6)})`;
      ctx.fillRect(0, y + 1, w, 22);
    }
  });

  // 7. Devri Cobblestone
  const cobblestone = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c5a57';
    ctx.fillRect(0, 0, w, h);
    const s = 32;
    for (let y = 0; y < h; y += s) {
      const off = ((y / s) % 2) * (s / 2);
      for (let x = -s; x < w + s; x += s) {
        const v = 98 + ((x * 7 + y * 11) % 24);
        ctx.fillStyle = `rgb(${v}, ${v - 2}, ${v - 5})`;
        ctx.fillRect(x + off + 2, y + 2, s - 4, s - 4);
      }
    }
  });
  cobblestone.repeat.set(12, 12);

  return { taqWall, dhajjiWall, pinjraWindow, zincRoof, asphaltRoad, cedarWood, cobblestone };
}
