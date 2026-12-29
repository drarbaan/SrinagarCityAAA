import * as THREE from 'three';

export class TrafficAndShikaras {
  constructor(scene) {
    this.scene = scene;
    this.cars = [];
    this.shikaras = [];
    this._spawnCars();
    this._spawnShikaras();
  }

  _spawnCars() {
    const colors = [0xd9463e, 0xf1f5f9, 0x3b82f6, 0xeab308, 0x10b981];
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.9 });

    // Boulevard N-S lane cars
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneX = dir > 0 ? 78.5 : 71.5;
      const z = -170 + i * 38;
      const mesh = this._buildCarMesh(colors[i % colors.length], wheelMat);
      mesh.position.set(laneX, 0.45, z);
      mesh.rotation.y = dir > 0 ? 0 : Math.PI;
      this.scene.add(mesh);
      this.cars.push({ mesh, axis: 'z', dir, speed: 12 + (i % 3) * 3, min: -190, max: 35 });
    }

    // Lal Chowk <-> Boulevard E-W lane cars
    for (let i = 0; i < 5; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneZ = dir > 0 ? 38.5 : 31.5;
      const x = -140 + i * 48;
      const mesh = this._buildCarMesh(colors[(i + 2) % colors.length], wheelMat);
      mesh.position.set(x, 0.45, laneZ);
      mesh.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.scene.add(mesh);
      this.cars.push({ mesh, axis: 'x', dir, speed: 11 + (i % 2) * 3, min: -155, max: 72 });
    }
  }

  _buildCarMesh(colorHex, wheelMat) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.9, 4.2),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.4 })
    );
    body.position.y = 0.55;
    body.castShadow = true;
    g.add(body);

    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.72, 2.1),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25 })
    );
    cab.position.set(0, 1.32, -0.15);
    g.add(cab);

    for (const [wx, wz] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 10), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.12, wz);
      g.add(w);
    }
    return g;
  }

  _spawnShikaras() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.75 });
    const canopyColors = [0xe11d48, 0xf59e0b, 0x0ea5e9, 0x10b981];

    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.45, 5.4), woodMat);
      hull.castShadow = true;
      g.add(hull);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.85, 2.4),
        new THREE.MeshStandardMaterial({ color: canopyColors[i % canopyColors.length], roughness: 0.6 })
      );
      canopy.position.set(0, 0.68, 0);
      g.add(canopy);

      const cx = 135 + (i % 3) * 26;
      const cz = -150 + i * 32;
      g.position.set(cx, -0.18, cz);
      this.scene.add(g);
      this.shikaras.push({
        mesh: g,
        cx,
        cz,
        rx: 14 + (i % 3) * 6,
        rz: 18 + (i % 2) * 8,
        phase: i * 1.1,
        speed: 0.16 + (i % 3) * 0.04
      });
    }
  }

  update(dt, elapsed, sirenActive, playerPos) {
    for (const c of this.cars) {
      let spd = c.speed;
      const dist = c.mesh.position.distanceTo(playerPos);
      // Yield/slow if player ambulance siren is nearby or player is right in front
      if (sirenActive && dist < 24) spd *= 0.2;
      else if (dist < 7.5) spd = 0;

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
