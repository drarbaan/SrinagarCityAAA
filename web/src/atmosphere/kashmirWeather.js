import * as THREE from 'three';

export const KASHMIR_SEASONS = {
  sonth: {
    label: 'Sonth (Spring)',
    chinarColor: 0x4b8f42,
    groundColor: 0x4a663d,
    mountainSnow: 0.35,
    iceFactor: 0.0,
    tireGrip: 0.88,
    particleMode: 'rain',
    fogMult: 1.15
  },
  retkol: {
    label: 'Retkol (Summer)',
    chinarColor: 0x2f6d31,
    groundColor: 0x52633e,
    mountainSnow: 0.10,
    iceFactor: 0.0,
    tireGrip: 1.0,
    particleMode: 'none',
    fogMult: 0.75
  },
  harud: {
    label: 'Harud (Autumn Chinar)',
    chinarColor: 0xc94a1f,
    groundColor: 0x6f5938,
    mountainSnow: 0.25,
    iceFactor: 0.0,
    tireGrip: 0.94,
    particleMode: 'leaves',
    fogMult: 1.05
  },
  wandah: {
    label: 'Wandah (Winter Snow)',
    chinarColor: 0xc8d4de,
    groundColor: 0xd9e4ec,
    mountainSnow: 0.95,
    iceFactor: 0.65,
    tireGrip: 0.56,
    particleMode: 'snow',
    fogMult: 1.65
  }
};

export class KashmirAtmosphere {
  constructor(scene, sunLight, hemiLight, waterMaterial, worldRefs) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.hemiLight = hemiLight;
    this.waterMaterial = waterMaterial;
    this.worldRefs = worldRefs;

    this.seasonKey = 'harud';
    this.timeHours = 16.5; // Golden hour over Dal Lake default
    this.tireGrip = 0.94;

    this.particleCount = 1200;
    this.particleData = [];
    this.particles = this._createParticles();
    scene.add(this.particles);

    this.apply(this.seasonKey, this.timeHours);
  }

  _createParticles() {
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(this.particleCount * 3);
    for (let i = 0; i < this.particleCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 180;
      pos[i * 3 + 1] = Math.random() * 55;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 180;
      this.particleData.push({
        vy: 2 + Math.random() * 3,
        drift: Math.random() * Math.PI * 2
      });
    }
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.45,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    return new THREE.Points(geom, mat);
  }

  apply(seasonKey, timeHours) {
    this.seasonKey = seasonKey;
    this.timeHours = ((timeHours % 24) + 24) % 24;
    const cfg = KASHMIR_SEASONS[seasonKey] || KASHMIR_SEASONS.harud;
    this.tireGrip = cfg.tireGrip;

    // Sun angle around Srinagar (~34 N)
    const dayPhase = ((this.timeHours - 6) / 12) * Math.PI; // 0 at 06:00, PI at 18:00
    const sunElev = Math.sin(dayPhase);
    const sunX = Math.cos(dayPhase) * 260;
    const sunY = Math.max(sunElev * 240, -60);
    const sunZ = -140;

    this.sunLight.position.set(sunX, Math.max(sunY, 18), sunZ);
    const isNight = sunElev < 0.03;
    const isGolden = sunElev >= 0.03 && sunElev < 0.34;

    let skyHex = 0x679fd9;
    let fogHex = 0xa9c5de;
    let sunHex = 0xfff3dc;
    let sunInt = 2.4;
    let hemiInt = 0.85;

    if (isNight) {
      skyHex = 0x0b1628;
      fogHex = 0x101d32;
      sunHex = 0x7ea5d9;
      sunInt = 0.45;
      hemiInt = 0.32;
    } else if (isGolden) {
      skyHex = 0xd98a5b;
      fogHex = 0xdfb18a;
      sunHex = 0xffb36b;
      sunInt = 2.1;
      hemiInt = 0.65;
    } else if (seasonKey === 'wandah') {
      skyHex = 0x8ea3b8;
      fogHex = 0xc3d0dc;
      sunHex = 0xe8f1fa;
      sunInt = 1.65;
      hemiInt = 0.9;
    }

    this.scene.background = new THREE.Color(skyHex);
    const fogDensity = (isNight ? 0.0021 : 0.00145) * cfg.fogMult;
    this.scene.fog = new THREE.FogExp2(fogHex, fogDensity);

    this.sunLight.color.setHex(sunHex);
    this.sunLight.intensity = sunInt;
    this.hemiLight.intensity = hemiInt;

    this.waterMaterial.uniforms.uSunDir.value.copy(this.sunLight.position).normalize();
    this.waterMaterial.uniforms.uSunColor.value.setHex(sunHex);
    this.waterMaterial.uniforms.uSkyColor.value.setHex(skyHex);
    this.waterMaterial.uniforms.uFogColor.value.setHex(fogHex);
    this.waterMaterial.uniforms.uFogDensity.value = fogDensity;
    this.waterMaterial.uniforms.uIceFactor.value = cfg.iceFactor;

    // Update Chinar foliage, ground, roofs & night lamps
    if (this.worldRefs.chinarMat) {
      this.worldRefs.chinarMat.color.setHex(cfg.chinarColor);
    }
    if (this.worldRefs.groundMat) {
      this.worldRefs.groundMat.color.setHex(cfg.groundColor);
    }
    if (this.worldRefs.snowRoofMat) {
      const snowTint = seasonKey === 'wandah' ? 0xdbe5ee : 0x5c6670;
      this.worldRefs.snowRoofMat.color.setHex(snowTint);
    }
    if (this.worldRefs.lampEmissiveMat) {
      this.worldRefs.lampEmissiveMat.emissiveIntensity = isNight ? 2.4 : isGolden ? 1.1 : 0.15;
    }
    if (this.worldRefs.windowMat) {
      this.worldRefs.windowMat.emissiveIntensity = isNight ? 1.4 : isGolden ? 0.65 : 0.08;
    }

    // Configure particles
    if (cfg.particleMode === 'none') {
      this.particles.visible = false;
    } else {
      this.particles.visible = true;
      if (cfg.particleMode === 'snow') {
        this.particles.material.color.setHex(0xf4f8ff);
        this.particles.material.size = 0.55;
      } else if (cfg.particleMode === 'leaves') {
        this.particles.material.color.setHex(0xd95826);
        this.particles.material.size = 0.52;
      } else {
        this.particles.material.color.setHex(0xa8c6e0);
        this.particles.material.size = 0.35;
      }
    }
  }

  update(dt, playerPos, elapsed) {
    this.waterMaterial.uniforms.uTime.value = elapsed;
    if (!this.particles.visible) return;

    const cfg = KASHMIR_SEASONS[this.seasonKey];
    const speedMult = cfg.particleMode === 'rain' ? 4.8 : cfg.particleMode === 'leaves' ? 0.65 : 1.0;
    const posAttr = this.particles.geometry.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < this.particleCount; i++) {
      const pd = this.particleData[i];
      const idx = i * 3;
      arr[idx + 1] -= pd.vy * speedMult * dt;
      if (cfg.particleMode !== 'rain') {
        arr[idx] += Math.sin(elapsed * 1.4 + pd.drift) * 0.9 * dt;
      }
      // Keep particle box centered near player
      if (arr[idx + 1] < 0) {
        arr[idx] = playerPos.x + (Math.random() - 0.5) * 160;
        arr[idx + 1] = 48 + Math.random() * 12;
        arr[idx + 2] = playerPos.z + (Math.random() - 0.5) * 160;
      }
    }
    posAttr.needsUpdate = true;
  }
}
