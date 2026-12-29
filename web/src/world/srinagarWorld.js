import * as THREE from 'three';
import { createKashmirTextures } from '../textures/pbrProcedural.js';
import { createDalWaterMaterial } from '../shaders/dalWaterShader.js';
import { OSM_BUILDINGS } from './srinagarOsmData.js';

export const SRINAGAR_DISTRICTS = [
  { id: 'lal_chowk', name: 'Lal Chowk (Ghanta Ghar)', x: -135, z: 35, color: '#f59e0b' },
  { id: 'polo_view', name: 'Polo View & Zero Bridge', x: -20, z: 40, color: '#38bdf8' },
  { id: 'boulevard', name: 'Boulevard Ghat', x: 75, z: 25, color: '#22c55e' },
  { id: 'dal_lake', name: 'Dal Lake Houseboats', x: 145, z: -20, color: '#06b6d4' },
  { id: 'old_city', name: 'Jamia Masjid (Old City)', x: -120, z: -135, color: '#fb7185' },
  { id: 'hazratbal', name: 'Hazratbal Shrine', x: 120, z: -185, color: '#e2e8f0' },
  { id: 'shankaracharya', name: 'Shankaracharya Hill', x: 95, z: 145, color: '#a78bfa' }
];

export function isWaterArea(x, z) {
  const inDal = x >= 88 && z >= -240 && z <= 110;
  const inJhelum = x <= 88 && z >= 67 && z <= 95;
  return inDal || inJhelum;
}

function fbmNoise(x, z) {
  const s1 = Math.sin(x * 0.014) * Math.cos(z * 0.013);
  const s2 = Math.sin(x * 0.031 + 1.4) * Math.cos(z * 0.029 - 0.8) * 0.5;
  const s3 = Math.sin(x * 0.067 - 2.1) * Math.cos(z * 0.062 + 1.9) * 0.25;
  return (s1 + s2 + s3) / 1.75;
}

export function getTerrainElevation(x, z) {
  // Carve Dal Lake & Jhelum River basins cleanly below water surface (-0.25m)
  if (x >= 87 && z >= -245 && z <= 112) {
    // East Zabarwan foothills rise steeply past x > 265
    if (x > 265) {
      const m = (x - 265) / 170;
      const ridge = Math.abs(fbmNoise(x * 0.8, z * 0.8)) * 0.75 + 0.35;
      return Math.pow(m, 1.2) * 125 * ridge;
    }
    return -3.8;
  }
  if (x < 87 && z >= 66 && z <= 96) {
    return -3.5;
  }

  let h = 0;
  const dShank = Math.hypot(x - 95, z - 155);
  if (dShank < 72) {
    h = Math.max(h, Math.pow(1 - dShank / 72, 1.4) * 38 + Math.max(0, fbmNoise(x, z)) * 4);
  }
  const dHari = Math.hypot(x + 55, z + 165);
  if (dHari < 50) {
    h = Math.max(h, Math.pow(1 - dHari / 50, 1.4) * 24 + Math.max(0, fbmNoise(x, z)) * 2.5);
  }
  const zabarwanMask =
    Math.max(0, (x - 255) / 175) +
    Math.max(0, (-z - 235) / 165) +
    Math.max(0, (z - 220) / 185) * 0.65;
  if (zabarwanMask > 0) {
    const ridge = Math.abs(fbmNoise(x * 0.8, z * 0.8)) * 0.75 + 0.35;
    h = Math.max(h, Math.pow(zabarwanMask, 1.25) * 125 * ridge);
  }
  return h;
}

export function getGroundHeightAt(x, z) {
  if (x >= -29 && x <= -11 && z >= 64 && z <= 98) {
    const t = Math.sin(((z - 64) / 34) * Math.PI);
    return 1.2 + t * 2.1;
  }
  if (isWaterArea(x, z)) return -0.25;
  return getTerrainElevation(x, z);
}

export function buildSrinagarWorld(scene, maxAnisotropy = 8) {
  const tex = createKashmirTextures(maxAnisotropy);
  const colliders = [];

  const addCollider = (cx, cz, w, d, h = 12) => {
    colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, maxY: h });
  };

  const plazaMat = new THREE.MeshStandardMaterial({
    map: tex.cobblestone.map,
    normalMap: tex.cobblestone.normalMap,
    roughnessMap: tex.cobblestone.roughnessMap,
    roughness: 0.88,
    envMapIntensity: 0.85
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: tex.asphalt.map,
    normalMap: tex.asphalt.normalMap,
    roughnessMap: tex.asphalt.roughnessMap,
    roughness: 0.9,
    envMapIntensity: 0.95
  });
  const taqMat = new THREE.MeshStandardMaterial({
    map: tex.taq.map,
    normalMap: tex.taq.normalMap,
    roughnessMap: tex.taq.roughnessMap,
    roughness: 0.92
  });
  const dhajjiMat = new THREE.MeshStandardMaterial({
    map: tex.dhajji.map,
    normalMap: tex.dhajji.normalMap,
    roughnessMap: tex.dhajji.roughnessMap,
    roughness: 0.92
  });
  const cedarMat = new THREE.MeshStandardMaterial({
    map: tex.cedar.map,
    normalMap: tex.cedar.normalMap,
    roughnessMap: tex.cedar.roughnessMap,
    roughness: 0.86
  });
  const snowRoofMat = new THREE.MeshStandardMaterial({
    map: tex.zincRoof.map,
    normalMap: tex.zincRoof.normalMap,
    roughnessMap: tex.zincRoof.roughnessMap,
    metalness: 0.55,
    roughness: 0.68,
    envMapIntensity: 0.9
  });
  const windowMat = new THREE.MeshStandardMaterial({
    map: tex.pinjraWindow.map,
    normalMap: tex.pinjraWindow.normalMap,
    roughnessMap: tex.pinjraWindow.roughnessMap,
    emissive: 0xffa73b,
    emissiveMap: tex.pinjraWindow.map,
    emissiveIntensity: 0.45,
    metalness: 0.15,
    roughness: 0.35,
    envMapIntensity: 1.25
  });

  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x7b8089, roughness: 0.85 });
  const chinarMat = new THREE.MeshStandardMaterial({ color: 0xd1491d, roughness: 0.85 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x453224, roughness: 0.95 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xece8df, roughness: 0.3, envMapIntensity: 0.9 });
  const lampEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xffe4ad,
    emissive: 0xffb84d,
    emissiveIntensity: 1.1,
    roughness: 0.25
  });

  // 1. Displaced FBM Valley & Zabarwan Mountain Amphitheater Terrain
  const terrainGeom = new THREE.PlaneGeometry(1100, 1100, 128, 128);
  terrainGeom.rotateX(-Math.PI / 2);
  const posAttr = terrainGeom.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);

  const paintTerrain = (winterMode) => {
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = getTerrainElevation(vx, vz);
      posAttr.setY(i, vy - 0.05);

      const snowLine = winterMode ? 4 : 44;
      let col;
      if (vy < -0.5) {
        col = new THREE.Color(0x1f363d);
      } else if (vy > snowLine) {
        col = new THREE.Color(0xdde7f0);
      } else if (vy > 14) {
        const t = (vy - 14) / (snowLine - 14);
        col = new THREE.Color(0x3a4f38).lerp(new THREE.Color(0x5a636e), t);
      } else {
        col = winterMode ? new THREE.Color(0xcfdbe6) : new THREE.Color(0x4b5c3b);
      }
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    terrainGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeom.computeVertexNormals();
  };
  paintTerrain(false);

  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.02 });
  const terrain = new THREE.Mesh(terrainGeom, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);

  // 2. Dal Lake & Jhelum River
  const waterMaterial = createDalWaterMaterial();
  const dalWater = new THREE.Mesh(new THREE.PlaneGeometry(240, 360, 56, 56), waterMaterial);
  dalWater.rotation.x = -Math.PI / 2;
  dalWater.position.set(205, -0.25, -65);
  scene.add(dalWater);

  const jhelumWater = new THREE.Mesh(new THREE.PlaneGeometry(360, 32, 42, 6), waterMaterial);
  jhelumWater.rotation.x = -Math.PI / 2;
  jhelumWater.position.set(-92, -0.25, 81);
  scene.add(jhelumWater);

  // Stone Lakefront Promenade Retaining Wall along Boulevard (x=87.5)
  const seawall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 340), sidewalkMat);
  seawall.position.set(87, -0.3, -65);
  seawall.receiveShadow = true;
  scene.add(seawall);

  // 3. Shankaracharya Temple & Hari Parbat Fort
  const templeBase = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7, 6.5, 8), marbleMat);
  templeBase.position.set(95, getTerrainElevation(95, 155) + 2.8, 155);
  templeBase.castShadow = true;
  scene.add(templeBase);
  const templeSpire = new THREE.Mesh(new THREE.ConeGeometry(4.8, 7.5, 8), new THREE.MeshStandardMaterial({ color: 0xc59247, roughness: 0.42, metalness: 0.25 }));
  templeSpire.position.set(95, templeBase.position.y + 6.8, 155);
  scene.add(templeSpire);

  const fortWall = new THREE.Mesh(new THREE.BoxGeometry(20, 6, 15), taqMat);
  fortWall.position.set(-55, getTerrainElevation(-55, -165) + 2.5, -165);
  fortWall.castShadow = true;
  scene.add(fortWall);

  // 4. Asphalt Roads with Raised Stone Sidewalks & Crosswalks
  const addRoad = (x, z, w, l, rotY = 0) => {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, l), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = rotY;
    road.position.set(x, 0.03, z);
    road.receiveShadow = true;
    scene.add(road);

    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, l), sidewalkMat);
      if (rotY === 0) {
        curb.position.set(x + side * (w / 2 + 1.3), 0.11, z);
      } else {
        curb.rotation.y = rotY;
        curb.position.set(x, 0.11, z + side * (w / 2 + 1.3));
      }
      curb.receiveShadow = true;
      scene.add(curb);
    }
  };
  addRoad(-35, 35, 14, 240, Math.PI / 2);
  addRoad(75, -75, 14, 240, 0);
  addRoad(-125, -60, 12, 200, 0);
  addRoad(-20, 125, 12, 65, 0);

  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  for (let i = -5; i <= 5; i += 2) {
    const cw1 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.6), stripeMat);
    cw1.rotation.x = -Math.PI / 2;
    cw1.position.set(-20 + i, 0.045, 27.5);
    scene.add(cw1);
    const cw2 = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.1), stripeMat);
    cw2.rotation.x = -Math.PI / 2;
    cw2.position.set(66.5, 0.045, 35 + i);
    scene.add(cw2);
  }

  // Lal Chowk Cobblestone Plaza
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(58, 58), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-135, 0.04, 35);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // 5. Lal Chowk Ghanta Ghar (Clock Tower)
  const ghantaGroup = new THREE.Group();
  const gBase = new THREE.Mesh(new THREE.BoxGeometry(8.4, 6.5, 8.4), taqMat);
  gBase.position.y = 3.25;
  gBase.castShadow = true;
  gBase.receiveShadow = true;
  ghantaGroup.add(gBase);

  const gBalcony = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.7, 9.6), cedarMat);
  gBalcony.position.y = 6.7;
  gBalcony.castShadow = true;
  ghantaGroup.add(gBalcony);

  const gMid = new THREE.Mesh(new THREE.BoxGeometry(6.4, 9.5, 6.4), dhajjiMat);
  gMid.position.y = 11.6;
  gMid.castShadow = true;
  ghantaGroup.add(gMid);

  for (const [cx, cz, ry] of [[0, 3.28, 0], [0, -3.28, Math.PI], [3.28, 0, Math.PI / 2], [-3.28, 0, -Math.PI / 2]]) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.18, 20), lampEmissiveMat);
    dial.rotation.x = Math.PI / 2;
    dial.rotation.z = ry;
    dial.position.set(cx, 14.2, cz);
    ghantaGroup.add(dial);
  }

  const gEave = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.5, 7.8), cedarMat);
  gEave.position.y = 16.5;
  ghantaGroup.add(gEave);

  const gRoof = new THREE.Mesh(new THREE.ConeGeometry(5.8, 6.0, 4), snowRoofMat);
  gRoof.rotation.y = Math.PI / 4;
  gRoof.position.y = 19.7;
  gRoof.castShadow = true;
  ghantaGroup.add(gRoof);

  ghantaGroup.position.set(-135, 0, 35);
  scene.add(ghantaGroup);
  addCollider(-135, 35, 8.6, 8.6, 23);

  // 6. Zero Bridge
  const bridgeGroup = new THREE.Group();
  for (const pz of [72, 90]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(17, 4.5, 3.2), plazaMat);
    pier.position.set(-20, 0.5, pz);
    pier.castShadow = true;
    bridgeGroup.add(pier);
  }
  for (let i = 0; i < 14; i++) {
    const z = 64.5 + i * 2.5;
    const t = Math.sin((i / 13) * Math.PI);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(16, 0.65, 2.7), cedarMat);
    plank.position.set(-20, 1.05 + t * 2.1, z);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridgeGroup.add(plank);
    for (const rx of [-27.6, -12.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.25, 2.7), cedarMat);
      rail.position.set(rx, 2.0 + t * 2.1, z);
      bridgeGroup.add(rail);
    }
  }
  scene.add(bridgeGroup);

  // 7. Detailed Kashmiri Buildings
  const awningColors = [0x991b1b, 0x1e40af, 0x065f46, 0x92400e];
  const addKashmirBuilding = (x, z, w, d, floors, style = 'taq', idx = 0) => {
    const h = floors * 3.5;
    const wallMat = style === 'taq' ? taqMat : dhajjiMat;
    const g = new THREE.Group();

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.85, 0.35, d + 1.8),
      new THREE.MeshStandardMaterial({ color: awningColors[idx % awningColors.length], roughness: 0.75 })
    );
    awning.position.y = 3.2;
    awning.castShadow = true;
    g.add(awning);

    for (let fl = 1; fl < floors; fl++) {
      const wy = 1.9 + fl * 3.5;
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, 1.45, d + 0.18), windowMat);
      winBand.position.y = wy;
      g.add(winBand);
      const winBandSide = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, 1.45, d * 0.65), windowMat);
      winBandSide.position.y = wy;
      g.add(winBandSide);

      if (fl === 1) {
        const dub = new THREE.Mesh(new THREE.BoxGeometry(w * 0.5, 0.45, d + 1.2), cedarMat);
        dub.position.y = wy - 0.85;
        dub.castShadow = true;
        g.add(dub);
      }
    }

    const eaves = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.45, d + 1.4), cedarMat);
    eaves.position.y = h + 0.2;
    eaves.castShadow = true;
    g.add(eaves);

    const roofH = Math.min(w, d) * 0.38;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, roofH, 4), snowRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roof.position.y = h + 0.4 + roofH / 2;
    roof.castShadow = true;
    g.add(roof);

    g.position.set(x, 0, z);
    scene.add(g);
    addCollider(x, z, w, d, h + roofH);
  };

  const cityBlocks = [
    [-162, 12, 16, 14, 4, 'taq'],
    [-162, 58, 18, 14, 3, 'dhajji'],
    [-108, 12, 16, 14, 4, 'dhajji'],
    [-108, 56, 16, 12, 3, 'taq'],
    [-74, 15, 18, 12, 3, 'taq'],
    [-46, 15, 16, 12, 4, 'dhajji'],
    [-6, 15, 14, 12, 3, 'dhajji'],
    [25, 15, 18, 12, 3, 'taq'],
    [52, 14, 14, 12, 4, 'dhajji'],
    [52, -25, 15, 22, 4, 'dhajji'],
    [52, -65, 16, 20, 3, 'taq'],
    [52, -108, 15, 22, 4, 'dhajji'],
    [52, -150, 16, 20, 3, 'taq'],
    [-148, -35, 14, 14, 3, 'taq'],
    [-148, -68, 14, 16, 4, 'dhajji'],
    [-148, -102, 15, 14, 3, 'taq'],
    [-102, -38, 14, 14, 3, 'dhajji'],
    [-102, -72, 14, 15, 4, 'taq'],
    [-102, -104, 14, 14, 3, 'taq']
  ];
  cityBlocks.forEach((b, idx) => addKashmirBuilding(...b, idx));

  // 8. Jamia Masjid & Hazratbal Shrine
  const jamiaBase = new THREE.Mesh(new THREE.BoxGeometry(34, 5, 34), taqMat);
  jamiaBase.position.set(-125, 2.5, -142);
  jamiaBase.castShadow = true;
  scene.add(jamiaBase);
  const jamiaSpire = new THREE.Mesh(new THREE.ConeGeometry(8.5, 11, 4), snowRoofMat);
  jamiaSpire.rotation.y = Math.PI / 4;
  jamiaSpire.position.set(-125, 10.5, -142);
  jamiaSpire.castShadow = true;
  scene.add(jamiaSpire);
  addCollider(-125, -142, 34, 34, 16);

  const hazBase = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 22), marbleMat);
  hazBase.position.set(118, 4.5, -185);
  hazBase.castShadow = true;
  scene.add(hazBase);
  const hazDome = new THREE.Mesh(new THREE.SphereGeometry(7.4, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), marbleMat);
  hazDome.position.set(118, 9, -185);
  hazDome.castShadow = true;
  scene.add(hazDome);
  const hazMinaret = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 22, 14), marbleMat);
  hazMinaret.position.set(132, 11, -177);
  hazMinaret.castShadow = true;
  scene.add(hazMinaret);
  addCollider(118, -185, 24, 22, 18);

  // 9. Dal Lake Ornate Houseboats & Boulevard Ghat Pier
  const addHouseboat = (x, z, rotY = 0) => {
    const hb = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(22, 2.0, 5.2), cedarMat);
    hull.position.y = 0.9;
    hull.castShadow = true;
    hb.add(hull);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(16, 2.7, 4.4), dhajjiMat);
    cabin.position.set(-1, 3.2, 0);
    cabin.castShadow = true;
    hb.add(cabin);
    const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.15, 4.55), windowMat);
    cabinWin.position.set(-1, 3.3, 0);
    hb.add(cabinWin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.45, 5.0), snowRoofMat);
    roof.position.set(-1, 4.75, 0);
    hb.add(roof);
    const veranda = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 4.8), cedarMat);
    veranda.position.set(8.8, 2.0, 0);
    hb.add(veranda);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), lampEmissiveMat);
    lantern.position.set(9.8, 3.5, 0);
    hb.add(lantern);

    hb.position.set(x, -0.35, z);
    hb.rotation.y = rotY;
    scene.add(hb);
  };
  for (const [hx, hz, rot] of [
    [126, -10, 0.1], [128, -26, 0.05], [127, -44, -0.08],
    [154, -55, 0.25], [166, -85, -0.15], [148, -120, 0.18], [174, 18, -0.12]
  ]) {
    addHouseboat(hx, hz, rot);
  }

  const ghat = new THREE.Mesh(new THREE.BoxGeometry(16, 0.7, 8), cedarMat);
  ghat.position.set(90, 0.2, 25);
  ghat.receiveShadow = true;
  scene.add(ghat);

  // 10. Multi-cluster Chinar Trees (clear gap at Boulevard Ghat z in [14, 36]) & Streetlamps
  const addChinarTree = (x, z, scale = 1.0) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * scale, 0.78 * scale, 5.0 * scale, 8), trunkMat);
    trunk.position.y = 2.5 * scale;
    trunk.castShadow = true;
    tree.add(trunk);
    for (const [cx, cy, cz, r] of [
      [0, 6.8, 0, 3.2], [-2.1, 5.6, 1.4, 2.3], [2.0, 5.8, -1.2, 2.4], [0.8, 6.1, 2.1, 2.1], [-1.3, 6.3, -1.8, 2.2]
    ]) {
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), chinarMat);
      crown.position.set(cx * scale, cy * scale, cz * scale);
      crown.castShadow = true;
      tree.add(crown);
    }
    tree.position.set(x, getGroundHeightAt(x, z), z);
    scene.add(tree);
  };
  for (let z = -170; z <= 30; z += 24) {
    if (z < 12 || z > 38) addChinarTree(84, z, 1.08);
    if (z % 48 === 0) addChinarTree(65, z, 0.95);
  }
  for (let x = -110; x <= 60; x += 28) addChinarTree(x, 26, 0.92);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, metalness: 0.8, roughness: 0.35 });
  const addLamp = (x, z) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 5.6, 8), poleMat);
    pole.position.set(x, 2.8, z);
    pole.castShadow = true;
    scene.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.12), poleMat);
    arm.position.set(x + 0.45, 5.5, z);
    scene.add(arm);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), lampEmissiveMat);
    bulb.position.set(x + 0.9, 5.4, z);
    scene.add(bulb);
  };
  for (let z = -160; z <= 30; z += 28) addLamp(66.5, z);
  for (let x = -140; x <= 60; x += 30) addLamp(x, 43.5);

  // 11. Kashmiri Shopfront Signs on key avenue buildings
  const signMats = tex.shopSigns.map(
    (st) => new THREE.MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.35, roughness: 0.4 })
  );
  const signPlacements = [
    [-162, 19.3, 0, 10, 2.2, 0],
    [-108, 19.3, 0, 10, 2.2, 2],
    [44.2, 14, Math.PI / 2, 9.5, 2.2, 1],
    [-6, 21.3, 0, 9.5, 2.2, 3]
  ];
  for (const [sx, sz, ry, sw, sh, idx] of signPlacements) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), signMats[idx % signMats.length]);
    sign.position.set(sx, 3.9, sz);
    sign.rotation.y = ry;
    scene.add(sign);
  }

  // 12. Real OpenStreetMap Outer-District Kashmiri Building Blocks (non-blocking)
  const osmGroup = new THREE.Group();
  let osmPlaced = 0;
  for (const ob of OSM_BUILDINGS) {
    const ox = ob[0] + 50;
    const oz = ob[1] - 50;
    // Skip main drivable roads, plazas, and water basins
    if (isWaterArea(ox, oz)) continue;
    if (Math.abs(oz - 35) < 20 && ox > -175 && ox < 90) continue;
    if (Math.abs(ox - 75) < 24 && oz > -205 && oz < 50) continue;
    if (Math.abs(ox + 125) < 24 && oz > -175 && oz < 65) continue;
    if (Math.hypot(ox + 135, oz - 35) < 38) continue;
    if (ox < -250 || ox > 80 || oz < -240 || oz > 190) continue;

    const w = Math.min(18, Math.max(5, ob[2]));
    const d = Math.min(18, Math.max(5, ob[3]));
    const h = ob[4] * 3.2;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ob[6] ? taqMat : dhajjiMat);
    mesh.position.set(ox, h / 2, oz);
    mesh.rotation.y = ob[5];
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    osmGroup.add(mesh);
    addCollider(ox, oz, w, d, h);
    osmPlaced++;
    if (osmPlaced >= 90) break;
  }
  scene.add(osmGroup);

  // 13. Traffic Signals at Lal Chowk & Polo View Intersections
  const signalHeads = [];
  const sigGreenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.6 });
  const sigRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.2 });
  for (const [tx, tz] of [[-112, 26], [-28, 26], [66, 26]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.8, 8), poleMat);
    post.position.set(tx, 2.4, tz);
    scene.add(post);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.5), poleMat);
    box.position.set(tx, 4.6, tz);
    scene.add(box);
    const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), sigGreenMat);
    gBulb.position.set(tx, 4.3, tz + 0.26);
    scene.add(gBulb);
    const rBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), sigRedMat);
    rBulb.position.set(tx, 4.9, tz + 0.26);
    scene.add(rBulb);
    signalHeads.push({ gBulb, rBulb });
  }

  // 14. Instanced Sidewalk Pedestrians (40 citizens walking Lal Chowk & Boulevard)
  const pedCount = 40;
  const pedGeom = new THREE.CylinderGeometry(0.24, 0.34, 1.55, 8);
  const pedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
  const pedInst = new THREE.InstancedMesh(pedGeom, pedMat, pedCount);
  pedInst.castShadow = true;
  const pedStates = [];
  const pedPalette = [0x334155, 0x7c2d12, 0x1e3a8a, 0x3f6212, 0x581c87, 0x78350f];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < pedCount; i++) {
    const onBoulevard = i % 2 === 0;
    const base = onBoulevard
      ? { x: 65.8, z: -150 + i * 9, axis: 'z', min: -165, max: 32, dir: i % 4 === 0 ? 1 : -1 }
      : { x: -150 + i * 5.2, z: 26.2, axis: 'x', min: -160, max: 62, dir: i % 3 === 0 ? 1 : -1 };
    pedStates.push({ ...base, speed: 1.4 + (i % 4) * 0.35, phase: i * 0.7 });
    pedInst.setColorAt(i, new THREE.Color(pedPalette[i % pedPalette.length]));
  }
  pedInst.instanceColor.needsUpdate = true;
  scene.add(pedInst);

  const updateCityDetails = (dt, elapsed) => {
    // Cycle traffic lights every 8s
    const greenOn = Math.floor(elapsed / 8) % 2 === 0;
    sigGreenMat.emissiveIntensity = greenOn ? 1.8 : 0.15;
    sigRedMat.emissiveIntensity = greenOn ? 0.15 : 1.8;

    for (let i = 0; i < pedCount; i++) {
      const p = pedStates[i];
      if (p.axis === 'z') {
        p.z += p.dir * p.speed * dt;
        if (p.z > p.max) p.z = p.min;
        if (p.z < p.min) p.z = p.max;
      } else {
        p.x += p.dir * p.speed * dt;
        if (p.x > p.max) p.x = p.min;
        if (p.x < p.min) p.x = p.max;
      }
      const bob = Math.abs(Math.sin(elapsed * 6.5 + p.phase)) * 0.08;
      dummy.position.set(p.x, 0.85 + bob, p.z);
      dummy.rotation.y = p.axis === 'z' ? (p.dir > 0 ? 0 : Math.PI) : (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      dummy.updateMatrix();
      pedInst.setMatrixAt(i, dummy.matrix);
    }
    pedInst.instanceMatrix.needsUpdate = true;
  };

  return {
    waterMaterial,
    colliders,
    updateCityDetails,
    worldRefs: {
      chinarMat,
      snowRoofMat,
      lampEmissiveMat,
      windowMat,
      updateTerrainSnow: paintTerrain
    }
  };
}
