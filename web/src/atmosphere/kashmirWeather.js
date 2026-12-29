import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

export const KASHMIR_SEASONS = {
  harud: {
    label: 'Harud (Autumn Chinar)',
    chinarColor: 0xd1491d,
    iceFactor: 0.0,
    tireGrip: 0.94,
    particleMode: 'leaves',
    fogMult: 0.65,
    cloudCoverage: 0.36
  },
  retkol: {
    label: 'Retkol (Summer Clear)',
    chinarColor: 0x2f7532,
    iceFactor: 0.0,
    tireGrip: 1.0,
    particleMode: 'none',
    fogMult: 0.45,
    cloudCoverage: 0.22
  },
  sonth: {
    label: 'Sonth (Spring Rain)',
    chinarColor: 0x4b9944,
    iceFactor: 0.0,
    tireGrip: 0.85,
    particleMode: 'rain',
    fogMult: 0.85,
    cloudCoverage: 0.62
  },
  wandah: {
    label: 'Wandah (Winter Snow)',
    chinarColor: 0xdbe6f0,
    iceFactor: 0.65,
    tireGrip: 0.56,
    particleMode: 'snow',
    fogMult: 1.05,
    cloudCoverage: 0.55
  }
};

export class KashmirAtmosphere {
  constructor(scene, renderer, sunLight, hemiLight, waterMaterial, worldRefs) {
    this.scene = scene;
    this.renderer = renderer;
    this.sunLight = sunLight;
    this.hemiLight = hemiLight;
    this.waterMaterial = waterMaterial;
    this.worldRefs = worldRefs;

    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envRT = null;

    this.sky = new Sky();
    this.sky.scale.setScalar(4500);
    scene.add(this.sky);

    this.skyEnvScene = new THREE.Scene();
    this.skyEnvMesh = new Sky();
    this.skyEnvMesh.scale.setScalar(1000);
    this.skyEnvScene.add(this.skyEnvMesh);

    this.seasonKey = 'harud';
    this.timeHours = 16.0; // Warm crisp late afternoon sunlight
    this.tireGrip = 0.94;

    this.particleCount = 1100;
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
      this.particleData.push({ vy: 2.2 + Math.random() * 3.0, drift: Math.random() * Math.PI * 2 });
    }
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.42,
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

    const dayPhase = ((this.timeHours - 6) / 12) * Math.PI;
    const sunElev = Math.sin(dayPhase);
    const phi = THREE.MathUtils.degToRad(90 - THREE.MathUtils.clamp(sunElev * 68, -12, 72));
    const theta = THREE.MathUtils.degToRad(135 + (this.timeHours - 12) * 8);

    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    this.sunDir = sunDir.clone().normalize();

    const isNight = sunElev < 0.02;
    const isGolden = sunElev >= 0.02 && sunElev < 0.34;

    const updateSkyUniforms = (skyObj, showDisc) => {
      const u = skyObj.material.uniforms;
      u.sunPosition.value.copy(sunDir);
      u.rayleigh.value = isNight ? 0.35 : isGolden ? 2.1 : 1.25;
      u.mieCoefficient.value = seasonKey === 'wandah' ? 0.009 : isGolden ? 0.0045 : 0.003;
      u.mieDirectionalG.value = 0.78;
      u.cloudCoverage.value = cfg.cloudCoverage;
      u.cloudDensity.value = seasonKey === 'wandah' ? 0.5 : 0.42;
      u.showSunDisc.value = showDisc ? 1 : 0;
    };

    updateSkyUniforms(this.sky, !isNight);
    updateSkyUniforms(this.skyEnvMesh, false);

    if (this.envRT) this.envRT.dispose();
    this.envRT = this.pmrem.fromScene(this.skyEnvScene, 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = isNight ? 0.35 : 0.62;

    let fogHex = 0x8eb4d6;
    let sunHex = 0xfff0d4;
    let sunInt = 1.75;
    let hemiInt = 0.55;

    if (isNight) {
      fogHex = 0x0b1628;
      sunHex = 0x6b93c9;
      sunInt = 0.45;
      hemiInt = 0.32;
    } else if (isGolden) {
      fogHex = 0xc9966f;
      sunHex = 0xffb878;
      sunInt = 1.65;
      hemiInt = 0.52;
    } else if (seasonKey === 'wandah') {
      fogHex = 0xb5c4d2;
      sunHex = 0xeaf2fa;
      sunInt = 1.45;
      hemiInt = 0.68;
    }

    const fogDensity = (isNight ? 0.0014 : 0.00075) * cfg.fogMult;
    this.scene.fog = new THREE.FogExp2(fogHex, fogDensity);

    this.sunLight.color.setHex(sunHex);
    this.sunLight.intensity = sunInt;
    this.hemiLight.intensity = hemiInt;

    this.waterMaterial.uniforms.uSunDir.value.copy(this.sunDir);
    this.waterMaterial.uniforms.uSunColor.value.setHex(sunHex);
    this.waterMaterial.uniforms.uSkyColor.value.setHex(isNight ? 0x0f2038 : isGolden ? 0xc98a5f : 0x5c96d4);
    this.waterMaterial.uniforms.uFogColor.value.setHex(fogHex);
    this.waterMaterial.uniforms.uFogDensity.value = fogDensity;
    this.waterMaterial.uniforms.uIceFactor.value = cfg.iceFactor;

    if (this.worldRefs.chinarMat) {
      this.worldRefs.chinarMat.color.setHex(cfg.chinarColor);
    }
    if (this.worldRefs.snowRoofMat) {
      this.worldRefs.snowRoofMat.color.setHex(seasonKey === 'wandah' ? 0xe1eaf2 : 0xffffff);
    }
    if (this.worldRefs.lampEmissiveMat) {
      this.worldRefs.lampEmissiveMat.emissiveIntensity = isNight ? 1.8 : isGolden ? 1.1 : 0.2;
    }
    if (this.worldRefs.windowMat) {
      this.worldRefs.windowMat.emissiveIntensity = isNight ? 1.2 : isGolden ? 0.55 : 0.1;
    }
    if (this.worldRefs.updateTerrainSnow) {
      this.worldRefs.updateTerrainSnow(seasonKey === 'wandah');
    }

    if (cfg.particleMode === 'none') {
      this.particles.visible = false;
    } else {
      this.particles.visible = true;
      if (cfg.particleMode === 'snow') {
        this.particles.material.color.setHex(0xf4f8ff);
        this.particles.material.size = 0.45;
      } else if (cfg.particleMode === 'leaves') {
        this.particles.material.color.setHex(0xd95826);
        this.particles.material.size = 0.45;
      } else {
        this.particles.material.color.setHex(0xa8c6e0);
        this.particles.material.size = 0.3;
      }
    }
  }

  update(dt, playerPos, elapsed) {
    this.waterMaterial.uniforms.uTime.value = elapsed;
    this.sky.material.uniforms.time.value = elapsed * 0.45;

    const sunDist = 140;
    this.sunLight.position.set(
      playerPos.x + this.sunDir.x * sunDist,
      Math.max(24, playerPos.y + this.sunDir.y * sunDist),
      playerPos.z + this.sunDir.z * sunDist
    );
    this.sunLight.target.position.set(playerPos.x, 0, playerPos.z);
    this.sunLight.target.updateMatrixWorld();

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
      if (arr[idx + 1] < 0) {
        arr[idx] = playerPos.x + (Math.random() - 0.5) * 160;
        arr[idx + 1] = 48 + Math.random() * 12;
        arr[idx + 2] = playerPos.z + (Math.random() - 0.5) * 160;
      }
    }
    posAttr.needsUpdate = true;
  }
}
