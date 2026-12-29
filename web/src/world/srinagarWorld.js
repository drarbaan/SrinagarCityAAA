import * as THREE from 'three';
import { createKashmirTextures } from '../textures/pbrProcedural.js';
import { createDalWaterMaterial } from '../shaders/dalWaterShader.js';

export const SRINAGAR_DISTRICTS = [
  { id: 'lal_chowk', name: 'Lal Chowk (Ghanta Ghar)', x: -135, z: 35, color: '#f59e0b' },
  { id: 'polo_view', name: 'Polo View & Zero Bridge', x: -20, z: 40, color: '#38bdf8' },
  { id: 'boulevard', name: 'Boulevard Ghat', x: 75, z: 25, color: '#22c55e' },
  { id: 'dal_lake', name: 'Dal Lake Houseboats', x: 165, z: -20, color: '#06b6d4' },
  { id: 'old_city', name: 'Jamia Masjid (Old City)', x: -120, z: -135, color: '#fb7185' },
  { id: 'hazratbal', name: 'Hazratbal Shrine', x: 120, z: -185, color: '#e2e8f0' },
  { id: 'shankaracharya', name: 'Shankaracharya Hill', x: 95, z: 145, color: '#a78bfa' }
];

export function isWaterArea(x, z) {
  // Dal Lake occupies East/North-East basin; Jhelum River runs roughly along z = 75..100 for x < 70
  const inDal = x > 86 && z > -240 && z < 110 && (x - 86) + Math.max(0, 50 - (z + 200)) > 12;
  const inJhelum = x < 92 && z > 66 && z < 96;
  return inDal || inJhelum;
}

export function getGroundHeightAt(x, z) {
  // Zero Bridge deck spans Jhelum River around x in [-30, -10], z in [64, 98]
  if (x >= -29 && x <= -11 && z >= 64 && z <= 98) {
    const t = Math.sin(((z - 64) / 34) * Math.PI);
    return 1.2 + t * 2.1;
  }
  // Shankaracharya Hill rise in SE
  const dxS = x - 95;
  const dzS = z - 155;
  const distS = Math.hypot(dxS, dzS);
  if (distS < 68) {
    return Math.max(0, (1 - distS / 68) * 34);
  }
  // Hari Parbat hill in NW
  const dxH = x - (-55);
  const dzH = z - (-165);
  const distH = Math.hypot(dxH, dzH);
  if (distH < 48) {
    return Math.max(0, (1 - distH / 48) * 22);
  }
  if (isWaterArea(x, z)) {
    return -0.25;
  }
  return 0.0;
}

export function buildSrinagarWorld(scene) {
  const tex = createKashmirTextures();
  const colliders = []; // { minX, maxX, minZ, maxZ, maxY }

  const addCollider = (cx, cz, w, d, h = 10) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      maxY: h
    });
  };

  // Materials
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x6f5938, roughness: 0.92 });
  const plazaMat = new THREE.MeshStandardMaterial({ map: tex.cobblestone, roughness: 0.85 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: tex.asphaltRoad, roughness: 0.72 });
  const taqMat = new THREE.MeshStandardMaterial({ map: tex.taqWall, roughness: 0.86 });
  const dhajjiMat = new THREE.MeshStandardMaterial({ map: tex.dhajjiWall, roughness: 0.88 });
  const cedarMat = new THREE.MeshStandardMaterial({ map: tex.cedarWood, roughness: 0.75 });
  const snowRoofMat = new THREE.MeshStandardMaterial({ map: tex.zincRoof, color: 0x5c6670, roughness: 0.5, metalness: 0.6 });
  const chinarMat = new THREE.MeshStandardMaterial({ color: 0xc94a1f, roughness: 0.82 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.95 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf0eee9, roughness: 0.35 });
  const lampEmissiveMat = new THREE.MeshStandardMaterial({
    color: 0xffdf9e,
    emissive: 0xffb84d,
    emissiveIntensity: 0.6,
    roughness: 0.2
  });
  const windowMat = new THREE.MeshStandardMaterial({
    map: tex.pinjraWindow,
    emissive: 0xffa73b,
    emissiveMap: tex.pinjraWindow,
    emissiveIntensity: 0.4,
    roughness: 0.4
  });

  // 1. Valley Ground Plane
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Dal Lake & Jhelum River Water Shader Surface
  const waterMaterial = createDalWaterMaterial();
  const dalWater = new THREE.Mesh(new THREE.PlaneGeometry(340, 380, 72, 72), waterMaterial);
  dalWater.rotation.x = -Math.PI / 2;
  dalWater.position.set(245, -0.35, -75);
  scene.add(dalWater);

  const jhelumWater = new THREE.Mesh(new THREE.PlaneGeometry(360, 34, 48, 8), waterMaterial);
  jhelumWater.rotation.x = -Math.PI / 2;
  jhelumWater.position.set(-88, -0.35, 81);
  scene.add(jhelumWater);

  // 3. Zabarwan Mountain Amphitheater (East & North-East Ridge)
  const mountainMat = new THREE.MeshStandardMaterial({ color: 0x4d5a66, roughness: 0.92, flatShading: true });
  const snowPeakMat = new THREE.MeshStandardMaterial({ color: 0xdce6f0, roughness: 0.85, flatShading: true });
  const peakDefs = [
    [340, -240, 120, 110],
    [365, -110, 130, 125],
    [350, 20, 115, 95],
    [310, 145, 110, 88],
    [200, 240, 120, 84],
    [260, -320, 135, 120],
    [90, -340, 130, 95],
    [-120, -330, 140, 90]
  ];
  for (const [px, pz, rad, h] of peakDefs) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), mountainMat);
    cone.position.set(px, h / 2 - 4, pz);
    cone.rotation.y = px * 0.1;
    scene.add(cone);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.44, h * 0.42, 7), snowPeakMat);
    cap.position.set(px, h * 0.78 - 4, pz);
    cap.rotation.y = px * 0.1;
    scene.add(cap);
  }

  // 4. Shankaracharya Hill + Temple Spire
  const shankHill = new THREE.Mesh(new THREE.ConeGeometry(68, 35, 14), groundMat);
  shankHill.position.set(95, 17, 155);
  shankHill.receiveShadow = true;
  scene.add(shankHill);

  const templeBase = new THREE.Mesh(new THREE.CylinderGeometry(5, 6.5, 6, 8), marbleMat);
  templeBase.position.set(95, 36.5, 155);
  templeBase.castShadow = true;
  scene.add(templeBase);
  const templeSpire = new THREE.Mesh(new THREE.ConeGeometry(4.5, 7, 8), new THREE.MeshStandardMaterial({ color: 0xb88644, roughness: 0.5 }));
  templeSpire.position.set(95, 42.5, 155);
  scene.add(templeSpire);

  // 5. Hari Parbat Hill & Fort Walls
  const hariHill = new THREE.Mesh(new THREE.ConeGeometry(48, 23, 12), groundMat);
  hariHill.position.set(-55, 11, -165);
  scene.add(hariHill);
  const fortWall = new THREE.Mesh(new THREE.BoxGeometry(18, 5, 14), taqMat);
  fortWall.position.set(-55, 23, -165);
  fortWall.castShadow = true;
  scene.add(fortWall);

  // 6. Road Network (Lal Chowk -> Residency -> Polo View -> Boulevard Rd -> Hazratbal)
  const addRoad = (x, z, w, l, rotY = 0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, l), asphaltMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rotY;
    mesh.position.set(x, 0.02, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  // Main East-West Avenue (Lal Chowk to Boulevard)
  addRoad(-35, 35, 14, 240, Math.PI / 2);
  // North-South Boulevard along Dal Lake shore
  addRoad(75, -75, 14, 240, 0);
  // North-South Lal Chowk to Old City
  addRoad(-125, -60, 12, 200, 0);
  // South link across Zero Bridge to Sonwar
  addRoad(-20, 125, 12, 65, 0);

  // Lal Chowk Cobblestone Plaza
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-135, 0.03, 35);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // 7. Lal Chowk Ghanta Ghar (Clock Tower)
  const ghantaBase = new THREE.Mesh(new THREE.BoxGeometry(8, 7, 8), taqMat);
  ghantaBase.position.set(-135, 3.5, 35);
  ghantaBase.castShadow = true;
  scene.add(ghantaBase);
  const ghantaMid = new THREE.Mesh(new THREE.BoxGeometry(6, 10, 6), dhajjiMat);
  ghantaMid.position.set(-135, 12, 35);
  ghantaMid.castShadow = true;
  scene.add(ghantaMid);
  const ghantaClock = new THREE.Mesh(new THREE.BoxGeometry(6.3, 3.2, 6.3), lampEmissiveMat);
  ghantaClock.position.set(-135, 15.2, 35);
  scene.add(ghantaClock);
  const ghantaRoof = new THREE.Mesh(new THREE.ConeGeometry(5.5, 5.5, 4), snowRoofMat);
  ghantaRoof.rotation.y = Math.PI / 4;
  ghantaRoof.position.set(-135, 19.7, 35);
  ghantaRoof.castShadow = true;
  scene.add(ghantaRoof);
  addCollider(-135, 35, 8.2, 8.2, 22);

  // 8. Zero Bridge (Timber Kadal arch bridge over Jhelum)
  const bridgeGroup = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const z = 65 + i * 3.1;
    const t = Math.sin((i / 10) * Math.PI);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(16, 0.7, 3.3), cedarMat);
    plank.position.set(-20, 1.0 + t * 2.1, z);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridgeGroup.add(plank);
    // Railings
    for (const rx of [-27.6, -12.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.3, 3.3), cedarMat);
      rail.position.set(rx, 2.0 + t * 2.1, z);
      bridgeGroup.add(rail);
    }
  }
  scene.add(bridgeGroup);

  // 9. Procedural Kashmiri Buildings (Taq + Dhajji-Dewari + Pitched Zinc Roofs + Pinjrakari Windows)
  const addKashmirBuilding = (x, z, w, d, floors, style = 'taq') => {
    const h = floors * 3.4;
    const wallMat = style === 'taq' ? taqMat : dhajjiMat;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.set(x, h / 2, z);
    body.castShadow = true;
    body.receiveShadow = true;
    scene.add(body);

    // Pitched Kashmiri roof
    const roofH = Math.min(w, d) * 0.36;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, roofH, 4), snowRoofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roof.position.set(x, h + roofH / 2, z);
    roof.castShadow = true;
    scene.add(roof);

    // Glowing Pinjrakari window strip on front/back
    for (let fl = 0; fl < floors; fl++) {
      const wy = 1.9 + fl * 3.4;
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.3, d + 0.14), windowMat);
      winBand.position.set(x, wy, z);
      scene.add(winBand);
    }

    addCollider(x, z, w, d, h + roofH);
  };

  // Lal Chowk & Residency Road blocks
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
    // Boulevard west-side heritage hotels
    [52, -25, 15, 22, 4, 'dhajji'],
    [52, -65, 16, 20, 3, 'taq'],
    [52, -108, 15, 22, 4, 'dhajji'],
    [52, -150, 16, 20, 3, 'taq'],
    // Old City Shehr-e-Khaas narrow street grid
    [-148, -35, 14, 14, 3, 'taq'],
    [-148, -68, 14, 16, 4, 'dhajji'],
    [-148, -102, 15, 14, 3, 'taq'],
    [-102, -38, 14, 14, 3, 'dhajji'],
    [-102, -72, 14, 15, 4, 'taq'],
    [-102, -104, 14, 14, 3, 'taq']
  ];
  for (const b of cityBlocks) {
    addKashmirBuilding(...b);
  }

  // 10. Jamia Masjid Courtyard (Old City)
  const jamiaBase = new THREE.Mesh(new THREE.BoxGeometry(34, 4.5, 34), taqMat);
  jamiaBase.position.set(-125, 2.25, -142);
  jamiaBase.castShadow = true;
  scene.add(jamiaBase);
  const jamiaSpire = new THREE.Mesh(new THREE.ConeGeometry(8, 11, 4), snowRoofMat);
  jamiaSpire.rotation.y = Math.PI / 4;
  jamiaSpire.position.set(-125, 10, -142);
  jamiaSpire.castShadow = true;
  scene.add(jamiaSpire);
  addCollider(-125, -142, 34, 34, 15);

  // 11. Hazratbal Shrine (White Marble Dome + Minaret)
  const hazBase = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 22), marbleMat);
  hazBase.position.set(118, 4.5, -185);
  hazBase.castShadow = true;
  scene.add(hazBase);
  const hazDome = new THREE.Mesh(new THREE.SphereGeometry(7.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), marbleMat);
  hazDome.position.set(118, 9, -185);
  hazDome.castShadow = true;
  scene.add(hazDome);
  const hazMinaret = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 20, 12), marbleMat);
  hazMinaret.position.set(132, 10, -177);
  hazMinaret.castShadow = true;
  scene.add(hazMinaret);
  addCollider(118, -185, 24, 22, 16);

  // 12. Dal Lake Houseboat Row + Ghats + Floating Gardens (Rad)
  const addHouseboat = (x, z, rotY = 0) => {
    const hb = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 5.2), cedarMat);
    hull.position.y = 1.0;
    hull.castShadow = true;
    hb.add(hull);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(16, 2.6, 4.4), dhajjiMat);
    cabin.position.set(-1, 3.2, 0);
    cabin.castShadow = true;
    hb.add(cabin);

    const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(13, 1.1, 4.55), windowMat);
    cabinWin.position.set(-1, 3.3, 0);
    hb.add(cabinWin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.4, 4.9), snowRoofMat);
    roof.position.set(-1, 4.7, 0);
    hb.add(roof);

    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), lampEmissiveMat);
    lantern.position.set(9.2, 3.4, 0);
    hb.add(lantern);

    hb.position.set(x, -0.35, z);
    hb.rotation.y = rotY;
    scene.add(hb);
  };

  for (const [hx, hz, rot] of [
    [122, -10, 0.1],
    [124, -26, 0.05],
    [123, -44, -0.08],
    [152, -55, 0.25],
    [164, -85, -0.15],
    [146, -120, 0.18],
    [172, 18, -0.12]
  ]) {
    addHouseboat(hx, hz, rot);
  }

  // Boulevard Timber Ghat Pier
  const ghat = new THREE.Mesh(new THREE.BoxGeometry(16, 0.7, 8), cedarMat);
  ghat.position.set(88, 0.2, 25);
  ghat.receiveShadow = true;
  scene.add(ghat);

  // Floating Rad gardens (lily patches)
  const radMat = new THREE.MeshStandardMaterial({ color: 0x3b6e38, roughness: 0.9 });
  for (const [rx, rz] of [[140, 12], [185, -35], [135, -80], [180, -135]]) {
    const rad = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 7, 0.35, 9), radMat);
    rad.position.set(rx, -0.15, rz);
    scene.add(rad);
  }

  // 13. Chinar Trees & Streetlamps along Boulevard & Polo View
  const addChinarTree = (x, z, scale = 1.0) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * scale, 0.75 * scale, 4.5 * scale, 7), trunkMat);
    trunk.position.y = 2.25 * scale;
    trunk.castShadow = true;
    tree.add(trunk);
    for (const [cx, cy, cz, r] of [
      [0, 6.2, 0, 3.6],
      [-1.8, 5.2, 1.2, 2.5],
      [1.7, 5.4, -1.1, 2.6]
    ]) {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), chinarMat);
      crown.position.set(cx * scale, cy * scale, cz * scale);
      crown.castShadow = true;
      tree.add(crown);
    }
    tree.position.set(x, getGroundHeightAt(x, z), z);
    scene.add(tree);
  };

  for (let z = -170; z <= 30; z += 24) {
    addChinarTree(83, z, 1.05);
    if (z % 48 === 0) addChinarTree(66, z, 0.95);
  }
  for (let x = -110; x <= 60; x += 28) {
    addChinarTree(x, 26, 0.9);
  }

  // Streetlamps
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x22262b, metalness: 0.7, roughness: 0.4 });
  const addLamp = (x, z) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.2, 6), poleMat);
    pole.position.set(x, 2.6, z);
    scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), lampEmissiveMat);
    bulb.position.set(x, 5.3, z);
    scene.add(bulb);
  };
  for (let z = -160; z <= 30; z += 30) addLamp(68, z);
  for (let x = -140; x <= 60; x += 32) addLamp(x, 42);

  return {
    waterMaterial,
    colliders,
    worldRefs: {
      groundMat,
      chinarMat,
      snowRoofMat,
      lampEmissiveMat,
      windowMat
    }
  };
}
