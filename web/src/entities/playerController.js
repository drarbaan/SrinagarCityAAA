import * as THREE from 'three';
import { getGroundHeightAt, isWaterArea } from '../world/srinagarWorld.js';
import { buildSculptedVehicle } from './trafficAndBoats.js';

export class PlayerController {
  constructor(scene, camera, colliders, atmosphere) {
    this.scene = scene;
    this.camera = camera;
    this.colliders = colliders;
    this.atmosphere = atmosphere;

    this.mode = 'foot';
    this.keys = {};
    this.yaw = Math.PI * 0.55;
    this.pitch = 0.22;
    this.camPos = new THREE.Vector3(-118, 6, 42);
    this.camLook = new THREE.Vector3(-135, 3, 35);

    this.footPos = new THREE.Vector3(-124, 0, 35);
    this.footVelY = 0;
    this.onGround = true;

    this.ambPos = new THREE.Vector3(-118, 0, 35);
    this.ambYaw = Math.PI / 2;
    this.ambSpeed = 0;
    this.sirenOn = false;

    // Moored in Dal Lake off Boulevard Ghat facing the Houseboat rows
    this.boatPos = new THREE.Vector3(108, -0.2, 25);
    this.boatYaw = Math.PI;
    this.boatSpeed = 0;

    this._buildPlayerAvatar();
    this._buildAmbulance();
    this._buildPlayerShikara();
    this._bindInputs();
  }

  _buildPlayerAvatar() {
    const g = new THREE.Group();
    const coat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.30, 0.42, 1.25, 12),
      new THREE.MeshStandardMaterial({ color: 0x2b3648, roughness: 0.78 })
    );
    coat.position.y = 0.82;
    coat.castShadow = true;
    g.add(coat);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xd9a787, roughness: 0.62 })
    );
    head.position.y = 1.66;
    head.castShadow = true;
    g.add(head);

    this.footMesh = g;
    this.footMesh.position.copy(this.footPos);
    this.scene.add(this.footMesh);
  }

  _buildAmbulance() {
    const { group, wheels } = buildSculptedVehicle(0xf8fafc, true);
    this.ambWheels = wheels;

    this.sirenRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.22, 0.46),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.3 })
    );
    this.sirenRed.position.set(-0.42, 2.08, 0.85);
    group.add(this.sirenRed);

    this.sirenBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.22, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.3 })
    );
    this.sirenBlue.position.set(0.42, 2.08, 0.85);
    group.add(this.sirenBlue);

    this.ambMesh = group;
    this.ambMesh.position.copy(this.ambPos);
    this.ambMesh.rotation.y = this.ambYaw;
    this.scene.add(this.ambMesh);
  }

  _buildPlayerShikara() {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.48, 6.2),
      new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.68 })
    );
    hull.castShadow = true;
    g.add(hull);
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.95, 2.6),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.58 })
    );
    canopy.position.set(0, 0.75, 0);
    g.add(canopy);

    this.boatMesh = g;
    this.boatMesh.position.copy(this.boatPos);
    this.boatMesh.rotation.y = this.boatYaw;
    this.scene.add(this.boatMesh);
  }

  _bindInputs() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyH' && this.mode === 'ambulance') this.sirenOn = !this.sirenOn;
      if (e.code === 'KeyF') this.toggleNearestVehicle();
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    window.addEventListener('mousedown', (e) => {
      if (e.target.tagName !== 'CANVAS') return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('mouseup', () => { dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement) {
        this.yaw -= e.movementX * 0.0028;
        this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * 0.0022, -0.1, 1.05);
      } else if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        this.yaw -= dx * 0.0055;
        this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0045, -0.1, 1.05);
      }
    });
  }

  setTouchInput(code, pressed) {
    this.keys[code] = pressed;
  }

  setMode(newMode) {
    if (newMode === this.mode) return;
    if (this.mode === 'foot') this.footMesh.visible = false;
    this.mode = newMode;
    if (newMode === 'foot') {
      this.footMesh.visible = true;
      const anchor = this.ambPos.distanceTo(this.footPos) < this.boatPos.distanceTo(this.footPos) ? this.ambPos : this.boatPos;
      this.footPos.set(anchor.x + 2.5, Math.max(0, getGroundHeightAt(anchor.x + 2.5, anchor.z)), anchor.z);
    } else if (newMode === 'ambulance') {
      this.footMesh.visible = false;
      this.yaw = this.ambYaw + Math.PI;
    } else if (newMode === 'shikara') {
      this.footMesh.visible = false;
      this.yaw = this.boatYaw + Math.PI;
    }
  }

  toggleNearestVehicle() {
    if (this.mode !== 'foot') {
      const exitOrigin = this.mode === 'ambulance' ? this.ambPos : this.boatPos;
      this.footPos.set(exitOrigin.x - 2.6, Math.max(0, getGroundHeightAt(exitOrigin.x - 2.6, exitOrigin.z)), exitOrigin.z);
      this.mode = 'foot';
      this.footMesh.visible = true;
      return;
    }
    if (this.footPos.distanceTo(this.ambPos) < 8.5) this.setMode('ambulance');
    else if (this.footPos.distanceTo(this.boatPos) < 13.0) this.setMode('shikara');
  }

  teleportTo(x, z) {
    const y = Math.max(0, getGroundHeightAt(x, z));
    if (this.mode === 'ambulance') {
      this.ambPos.set(x, y, z);
      this.ambSpeed = 0;
    } else if (this.mode === 'shikara') {
      if (isWaterArea(x, z)) this.boatPos.set(x, -0.2, z);
      else {
        this.setMode('foot');
        this.footPos.set(x, y, z);
      }
    } else {
      this.footPos.set(x, y, z);
    }
  }

  getActivePosition() {
    if (this.mode === 'ambulance') return this.ambPos;
    if (this.mode === 'shikara') return this.boatPos;
    return this.footPos;
  }

  getSpeedKmh() {
    if (this.mode === 'ambulance') return Math.abs(this.ambSpeed) * 3.6;
    if (this.mode === 'shikara') return Math.abs(this.boatSpeed) * 3.6;
    return 0;
  }

  _resolveColliders(pos, radius) {
    for (const c of this.colliders) {
      if (pos.y > c.maxY) continue;
      const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const push = (radius - dist) / dist;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -260, 290);
    pos.z = THREE.MathUtils.clamp(pos.z, -260, 240);
  }

  update(dt, elapsed) {
    if (this.keys.KeyQ) this.yaw += 1.9 * dt;
    if (this.keys.KeyE) this.yaw -= 1.9 * dt;

    const fwdInput = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
    const turnInput = (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) - (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0);

    if (this.mode === 'foot') {
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const move = new THREE.Vector3().addScaledVector(forward, fwdInput).addScaledVector(right, -turnInput);
      if (move.lengthSq() > 0.001) {
        move.normalize();
        const spd = this.keys.ShiftLeft || this.keys.ShiftRight ? 14 : 7.5;
        this.footPos.addScaledVector(move, spd * dt);
        this.footMesh.rotation.y = Math.atan2(move.x, move.z);
      }
      if (this.keys.Space && this.onGround) {
        this.footVelY = 7.5;
        this.onGround = false;
      }
      this.footVelY -= 20 * dt;
      this.footPos.y += this.footVelY * dt;
      this._resolveColliders(this.footPos, 0.75);
      const groundY = getGroundHeightAt(this.footPos.x, this.footPos.z);
      if (this.footPos.y <= groundY) {
        this.footPos.y = groundY;
        this.footVelY = 0;
        this.onGround = true;
      }
      this.footMesh.position.copy(this.footPos);
    } else if (this.mode === 'ambulance') {
      const grip = this.atmosphere.tireGrip;
      const accel = 24 * grip;
      if (fwdInput !== 0) this.ambSpeed += fwdInput * accel * dt;
      else this.ambSpeed *= Math.exp(-3.2 * grip * dt);
      this.ambSpeed = THREE.MathUtils.clamp(this.ambSpeed, -14, 30);

      if (Math.abs(this.ambSpeed) > 0.35) {
        this.ambYaw += turnInput * 2.05 * grip * Math.sign(this.ambSpeed) * dt;
      }
      for (const w of this.ambWheels) w.rotation.x += this.ambSpeed * dt * 1.8;

      const nextX = this.ambPos.x + Math.sin(this.ambYaw) * this.ambSpeed * dt;
      const nextZ = this.ambPos.z + Math.cos(this.ambYaw) * this.ambSpeed * dt;
      if (!isWaterArea(nextX, nextZ)) {
        this.ambPos.x = nextX;
        this.ambPos.z = nextZ;
      } else {
        this.ambSpeed *= -0.25;
      }
      this._resolveColliders(this.ambPos, 1.85);
      this.ambPos.y = Math.max(0, getGroundHeightAt(this.ambPos.x, this.ambPos.z));
      this.ambMesh.position.copy(this.ambPos);
      this.ambMesh.rotation.y = this.ambYaw;
    } else if (this.mode === 'shikara') {
      if (fwdInput !== 0) this.boatSpeed += fwdInput * 11 * dt;
      else this.boatSpeed *= Math.exp(-1.6 * dt);
      this.boatSpeed = THREE.MathUtils.clamp(this.boatSpeed, -5, 13);
      this.boatYaw += turnInput * 1.45 * dt;

      const nextX = this.boatPos.x + Math.sin(this.boatYaw) * this.boatSpeed * dt;
      const nextZ = this.boatPos.z + Math.cos(this.boatYaw) * this.boatSpeed * dt;
      if (isWaterArea(nextX, nextZ)) {
        this.boatPos.x = nextX;
        this.boatPos.z = nextZ;
      } else {
        this.boatSpeed *= -0.2;
      }
      this.boatPos.y = -0.2 + Math.sin(elapsed * 2.5) * 0.08;
      this.boatMesh.position.copy(this.boatPos);
      this.boatMesh.rotation.y = this.boatYaw;
      this.boatMesh.rotation.z = Math.sin(elapsed * 2.2) * 0.03;
    }

    if (this.sirenOn) {
      const flash = Math.sin(elapsed * 18) > 0;
      this.sirenRed.material.emissiveIntensity = flash ? 2.8 : 0.2;
      this.sirenBlue.material.emissiveIntensity = flash ? 0.2 : 2.8;
    } else {
      this.sirenRed.material.emissiveIntensity = 0.2;
      this.sirenBlue.material.emissiveIntensity = 0.2;
    }

    const targetFov = this.mode === 'ambulance' ? 62 + Math.min(12, Math.abs(this.ambSpeed) * 0.45) : 60;
    if (Math.abs(targetFov - this.camera.fov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-6 * dt));
      this.camera.updateProjectionMatrix();
    }

    const target = this.getActivePosition();
    const camDist = this.mode === 'foot' ? 7.2 : 10.6;
    const camHeightOffset = this.mode === 'foot' ? 1.65 : 2.1;
    const desiredCam = new THREE.Vector3(
      target.x + Math.sin(this.yaw) * Math.cos(this.pitch) * camDist,
      Math.max(getGroundHeightAt(target.x, target.z) + 1.1, target.y + camHeightOffset + Math.sin(this.pitch) * camDist),
      target.z + Math.cos(this.yaw) * Math.cos(this.pitch) * camDist
    );

    const alpha = 1 - Math.exp(-9.5 * dt);
    this.camPos.lerp(desiredCam, alpha);
    const desiredLook = new THREE.Vector3(target.x, target.y + camHeightOffset, target.z);
    this.camLook.lerp(desiredLook, alpha);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }
}
