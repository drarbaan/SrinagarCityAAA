import * as THREE from 'three';
import { getGroundHeightAt, isWaterArea } from '../world/srinagarWorld.js';

export class PlayerController {
  constructor(scene, camera, colliders, atmosphere) {
    this.scene = scene;
    this.camera = camera;
    this.colliders = colliders;
    this.atmosphere = atmosphere;

    this.mode = 'foot'; // 'foot' | 'ambulance' | 'shikara'
    this.keys = {};
    this.yaw = Math.PI / 2;
    this.pitch = 0.28;
    this.camPos = new THREE.Vector3(-125, 8, 52);
    this.camLook = new THREE.Vector3(-125, 2, 35);

    // On-foot state
    this.footPos = new THREE.Vector3(-125, 0, 35);
    this.footVelY = 0;
    this.onGround = true;

    // Ambulance state
    this.ambPos = new THREE.Vector3(-118, 0, 35);
    this.ambYaw = Math.PI / 2;
    this.ambSpeed = 0;
    this.sirenOn = false;

    // Shikara state (moored at Boulevard Ghat)
    this.boatPos = new THREE.Vector3(96, -0.2, 25);
    this.boatYaw = Math.PI / 2;
    this.boatSpeed = 0;

    this._buildPlayerAvatar();
    this._buildAmbulance();
    this._buildPlayerShikara();
    this._bindInputs();
  }

  _buildPlayerAvatar() {
    const g = new THREE.Group();
    const coat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.42, 1.25, 8),
      new THREE.MeshStandardMaterial({ color: 0x3f4c5e, roughness: 0.8 })
    );
    coat.position.y = 0.82;
    coat.castShadow = true;
    g.add(coat);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xd9a787, roughness: 0.65 })
    );
    head.position.y = 1.66;
    head.castShadow = true;
    g.add(head);

    this.footMesh = g;
    this.footMesh.position.copy(this.footPos);
    this.scene.add(this.footMesh);
  }

  _buildAmbulance() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 1.7, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 })
    );
    body.position.y = 1.15;
    body.castShadow = true;
    g.add(body);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.34, 0.35, 5.22),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 })
    );
    stripe.position.y = 0.95;
    g.add(stripe);

    this.sirenRed = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.22, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.2 })
    );
    this.sirenRed.position.set(-0.4, 2.1, 0.8);
    g.add(this.sirenRed);

    this.sirenBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.22, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.2 })
    );
    this.sirenBlue.position.set(0.4, 2.1, 0.8);
    g.add(this.sirenBlue);

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.9 });
    for (const [wx, wz] of [[-1.1, 1.6], [1.1, 1.6], [-1.1, -1.6], [1.1, -1.6]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.42, wz);
      g.add(w);
    }

    this.ambMesh = g;
    this.ambMesh.position.copy(this.ambPos);
    this.ambMesh.rotation.y = this.ambYaw;
    this.scene.add(this.ambMesh);
  }

  _buildPlayerShikara() {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.5, 6.2),
      new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.7 })
    );
    hull.castShadow = true;
    g.add(hull);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.95, 2.6),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 })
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
      if (e.code === 'KeyH' && this.mode === 'ambulance') {
        this.sirenOn = !this.sirenOn;
      }
      if (e.code === 'KeyF') {
        this.toggleNearestVehicle();
      }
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
        this.pitch = THREE.MathUtils.clamp(this.pitch + e.movementY * 0.0022, -0.15, 1.15);
      } else if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        this.yaw -= dx * 0.0055;
        this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0045, -0.15, 1.15);
      }
    });
  }

  setTouchInput(code, pressed) {
    this.keys[code] = pressed;
  }

  setMode(newMode) {
    if (newMode === this.mode) return;
    if (this.mode === 'foot') {
      this.footMesh.visible = false;
    }
    this.mode = newMode;
    if (newMode === 'foot') {
      this.footMesh.visible = true;
      const anchor = this.ambPos.distanceTo(this.footPos) < this.boatPos.distanceTo(this.footPos) ? this.ambPos : this.boatPos;
      this.footPos.set(anchor.x + 2.5, Math.max(0, getGroundHeightAt(anchor.x + 2.5, anchor.z)), anchor.z);
    } else if (newMode === 'ambulance') {
      this.footMesh.visible = false;
      this.yaw = this.ambYaw;
    } else if (newMode === 'shikara') {
      this.footMesh.visible = false;
      this.yaw = this.boatYaw;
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
    const dAmb = this.footPos.distanceTo(this.ambPos);
    const dBoat = this.footPos.distanceTo(this.boatPos);
    if (dAmb < 8.5) {
      this.setMode('ambulance');
    } else if (dBoat < 11.0) {
      this.setMode('shikara');
    }
  }

  teleportTo(x, z) {
    const y = Math.max(0, getGroundHeightAt(x, z));
    if (this.mode === 'ambulance') {
      this.ambPos.set(x, y, z);
      this.ambSpeed = 0;
    } else if (this.mode === 'shikara') {
      if (isWaterArea(x, z)) {
        this.boatPos.set(x, -0.2, z);
      } else {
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
      const move = new THREE.Vector3()
        .addScaledVector(forward, fwdInput)
        .addScaledVector(right, -turnInput);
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
      if (fwdInput !== 0) {
        this.ambSpeed += fwdInput * accel * dt;
      } else {
        this.ambSpeed *= Math.exp(-3.2 * grip * dt);
      }
      this.ambSpeed = THREE.MathUtils.clamp(this.ambSpeed, -14, 30);

      if (Math.abs(this.ambSpeed) > 0.35) {
        const steerRate = 2.05 * grip * Math.sign(this.ambSpeed);
        this.ambYaw += turnInput * steerRate * dt;
      }

      const dirX = Math.sin(this.ambYaw);
      const dirZ = Math.cos(this.ambYaw);
      const nextX = this.ambPos.x + dirX * this.ambSpeed * dt;
      const nextZ = this.ambPos.z + dirZ * this.ambSpeed * dt;
      if (!isWaterArea(nextX, nextZ)) {
        this.ambPos.x = nextX;
        this.ambPos.z = nextZ;
      } else {
        this.ambSpeed *= -0.25;
      }

      this._resolveColliders(this.ambPos, 1.8);
      this.ambPos.y = Math.max(0, getGroundHeightAt(this.ambPos.x, this.ambPos.z));
      this.ambMesh.position.copy(this.ambPos);
      this.ambMesh.rotation.y = this.ambYaw;
    } else if (this.mode === 'shikara') {
      if (fwdInput !== 0) {
        this.boatSpeed += fwdInput * 11 * dt;
      } else {
        this.boatSpeed *= Math.exp(-1.6 * dt);
      }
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

    // Siren lightbar animation
    if (this.sirenOn) {
      const flash = Math.sin(elapsed * 18) > 0;
      this.sirenRed.material.emissiveIntensity = flash ? 3.5 : 0.2;
      this.sirenBlue.material.emissiveIntensity = flash ? 0.2 : 3.5;
    } else {
      this.sirenRed.material.emissiveIntensity = 0.2;
      this.sirenBlue.material.emissiveIntensity = 0.2;
    }

    // Frame-rate independent smooth follow camera (camera-systems skill)
    const target = this.getActivePosition();
    const camDist = this.mode === 'foot' ? 8.5 : 13.5;
    const camHeightOffset = this.mode === 'foot' ? 1.8 : 2.5;
    const desiredCam = new THREE.Vector3(
      target.x + Math.sin(this.yaw) * Math.cos(this.pitch) * camDist,
      Math.max(getGroundHeightAt(target.x, target.z) + 1.2, target.y + camHeightOffset + Math.sin(this.pitch) * camDist),
      target.z + Math.cos(this.yaw) * Math.cos(this.pitch) * camDist
    );

    const alpha = 1 - Math.exp(-9.0 * dt);
    this.camPos.lerp(desiredCam, alpha);
    const desiredLook = new THREE.Vector3(target.x, target.y + camHeightOffset, target.z);
    this.camLook.lerp(desiredLook, alpha);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }
}
