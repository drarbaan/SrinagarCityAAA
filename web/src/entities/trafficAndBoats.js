import * as THREE from 'three';

export function buildSculptedVehicle(bodyColorHex, isAmbulance = false) {
  const g = new THREE.Group();
  const paintMat = new THREE.MeshStandardMaterial({
    color: bodyColorHex,
    roughness: 0.24,
    metalness: 0.55,
    envMapIntensity: 1.75
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x101826,
    roughness: 0.08,
    metalness: 0.2,
    envMapIntensity: 2.2
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.65, metalness: 0.3 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.25, metalness: 0.85, envMapIntensity: 1.5 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5d6, emissiveIntensity: 2.4 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1e1e, emissiveIntensity: 2.0 });

  const len = isAmbulance ? 5.2 : 4.5;
  const wid = isAmbulance ? 2.2 : 1.96;

  // Lower sculpted body & front/rear bumpers
  const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, 0.72, len), paintMat);
  lower.position.y = 0.64;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.06, 0.28, 0.32), trimMat);
  frontBumper.position.set(0, 0.42, len / 2 + 0.05);
  g.add(frontBumper);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.06, 0.28, 0.28), trimMat);
  rearBumper.position.set(0, 0.42, -len / 2 - 0.04);
  g.add(rearBumper);

  // Cabin / sloped windshield profile
  if (isAmbulance) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(wid - 0.08, 1.05, 3.25), paintMat);
    box.position.set(0, 1.48, -0.78);
    box.castShadow = true;
    g.add(box);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(wid + 0.03, 0.26, len + 0.02),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
    );
    stripe.position.y = 0.78;
    g.add(stripe);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(wid - 0.14, 0.75, 1.25), paintMat);
    cab.position.set(0, 1.32, 1.2);
    cab.castShadow = true;
    g.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(wid - 0.24, 0.62, 0.14), glassMat);
    windshield.position.set(0, 1.36, 1.85);
    windshield.rotation.x = -0.35;
    g.add(windshield);
  } else {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid - 0.24, 0.62, 2.15), paintMat);
    cabin.position.set(0, 1.28, -0.15);
    cabin.castShadow = true;
    g.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(wid - 0.3, 0.58, 0.12), glassMat);
    windshield.position.set(0, 1.26, 0.96);
    windshield.rotation.x = -0.52;
    g.add(windshield);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(wid - 0.32, 0.55, 0.12), glassMat);
    rearGlass.position.set(0, 1.26, -1.25);
    rearGlass.rotation.x = 0.48;
    g.add(rearGlass);

    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(wid - 0.19, 0.44, 1.85), glassMat);
    sideGlass.position.set(0, 1.28, -0.15);
    g.add(sideGlass);
  }

  // Headlights & Taillights
  for (const sx of [-wid * 0.34, wid * 0.34]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), headMat);
    hl.position.set(sx, 0.72, len / 2 + 0.02);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), tailMat);
    tl.position.set(sx, 0.74, -len / 2 - 0.02);
    g.add(tl);
  }

  // Wheels + Alloy Rims
  const wheels = [];
  const wzOffset = isAmbulance ? 1.65 : 1.38;
  const wxOffset = wid / 2 - 0.06;
  for (const [wx, wz] of [[-wxOffset, wzOffset], [wxOffset, wzOffset], [-wxOffset, -wzOffset], [wxOffset, -wzOffset]]) {
    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.28, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(rim);

    wheelGroup.position.set(wx, 0.4, wz);
    g.add(wheelGroup);
    wheels.push(wheelGroup);
  }

  return { group: g, wheels };
}

export class TrafficAndShikaras {
  constructor(scene) {
    this.scene = scene;
    this.cars = [];
    this.shikaras = [];
    this._spawnCars();
    this._spawnShikaras();
  }

  _spawnCars() {
    const colors = [0xb91c1c, 0xe2e8f0, 0x1d4ed8, 0xd97706, 0x047857, 0x334155];

    for (let i = 0; i < 6; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneX = dir > 0 ? 78.5 : 71.5;
      const z = -170 + i * 38;
      const { group, wheels } = buildSculptedVehicle(colors[i % colors.length], false);
      group.position.set(laneX, 0.02, z);
      group.rotation.y = dir > 0 ? 0 : Math.PI;
      this.scene.add(group);
      this.cars.push({ mesh: group, wheels, axis: 'z', dir, speed: 12 + (i % 3) * 3, min: -190, max: 35 });
    }

    for (let i = 0; i < 5; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneZ = dir > 0 ? 38.5 : 31.5;
      const x = -140 + i * 48;
      const { group, wheels } = buildSculptedVehicle(colors[(i + 2) % colors.length], false);
      group.position.set(x, 0.02, laneZ);
      group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(group);
      this.cars.push({ mesh: group, wheels, axis: 'x', dir, speed: 11 + (i % 2) * 3, min: -155, max: 72 });
    }
  }

  _spawnShikaras() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.72 });
    const canopyColors = [0xe11d48, 0xf59e0b, 0x0284c7, 0x059669];

    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 5.6), woodMat);
      hull.castShadow = true;
      g.add(hull);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.85, 2.5),
        new THREE.MeshStandardMaterial({ color: canopyColors[i % canopyColors.length], roughness: 0.55 })
      );
      canopy.position.set(0, 0.65, 0);
      g.add(canopy);

      const cx = 135 + (i % 3) * 26;
      const cz = -150 + i * 32;
      g.position.set(cx, -0.18, cz);
      this.scene.add(g);
      this.shikaras.push({
        mesh: g, cx, cz, rx: 14 + (i % 3) * 6, rz: 18 + (i % 2) * 8, phase: i * 1.1, speed: 0.16 + (i % 3) * 0.04
      });
    }
  }

  update(dt, elapsed, sirenActive, playerPos) {
    for (const c of this.cars) {
      let spd = c.speed;
      const dist = c.mesh.position.distanceTo(playerPos);
      if (sirenActive && dist < 24) spd *= 0.2;
      else if (dist < 7.5) spd = 0;

      for (const w of c.wheels) w.rotation.x += spd * dt * 1.6;

      if (c.axis === 'z') {
        c.mesh.position.z += c.dir * spd * dt;
        if (c.mesh.position.z > c.max) c.mesh.position.z = c.min;
        if (c.mesh.position.z < c.min) c.mesh.position.z = c.max;
      } else {
        c.mesh.position.x += c.dir * spd * dt;
        if (c.mesh.position.x > c.max) c.mesh.position.x = c.min;
        if (c.mesh.position.x < c.min) c.mesh.position.x = c.max;
      }
    }

    for (const s of this.shikaras) {
      const ang = elapsed * s.speed + s.phase;
      const nx = s.cx + Math.cos(ang) * s.rx;
      const nz = s.cz + Math.sin(ang) * s.rz;
      const dx = -Math.sin(ang) * s.rx;
      const dz = Math.cos(ang) * s.rz;
      s.mesh.position.set(nx, -0.22 + Math.sin(elapsed * 2.1 + s.phase) * 0.06, nz);
      s.mesh.rotation.y = Math.atan2(dx, dz);
    }
  }
}
