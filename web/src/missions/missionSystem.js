import * as THREE from 'three';

export const MISSION_CATALOG = [
  {
    id: 'boulevard_dispatch',
    title: 'Golden Hour on Boulevard',
    desc: 'Drive the Ambulance from Lal Chowk across Polo View to Boulevard Ghat.',
    recommendedMode: 'ambulance',
    timeLimit: 90,
    waypoints: [
      { label: 'Polo View Intersection', x: -20, z: 35, radius: 11 },
      { label: 'Boulevard Ghat Dispatch', x: 75, z: 25, radius: 11 }
    ]
  },
  {
    id: 'dal_rescue',
    title: 'Dal Lake Mist Rescue',
    desc: 'Pilot a Shikara to 3 moored Houseboats across Dal Lake and return to Ghat.',
    recommendedMode: 'shikara',
    timeLimit: 120,
    waypoints: [
      { label: 'Houseboat Row Alpha', x: 124, z: -26, radius: 12 },
      { label: 'Mid-Lake Houseboat', x: 152, z: -55, radius: 12 },
      { label: 'Hazratbal Channel', x: 146, z: -120, radius: 13 },
      { label: 'Return to Boulevard Ghat', x: 108, z: 25, radius: 12 }
    ]
  },
  {
    id: 'old_city_supply',
    title: 'Shehr-e-Khaas Supply Run',
    desc: 'Deliver emergency rations from Lal Chowk into Jamia Masjid Old City lanes.',
    recommendedMode: 'ambulance',
    timeLimit: 85,
    waypoints: [
      { label: 'Nowhatta Bazaar Gate', x: -125, z: -65, radius: 11 },
      { label: 'Jamia Masjid Courtyard', x: -125, z: -115, radius: 12 }
    ]
  }
];

export class MissionSystem {
  constructor(scene) {
    this.scene = scene;
    this.active = null;
    this.stepIndex = 0;
    this.remainingSec = 0;
    this.completedCount = 0;
    this.lastBanner = 'Free Roam in Srinagar — Select a mission or explore!';

    // Glowing beacon pillar
    const geom = new THREE.CylinderGeometry(1.6, 1.6, 36, 16, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.beacon = new THREE.Mesh(geom, mat);
    this.beacon.visible = false;
    scene.add(this.beacon);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.2, 4.4, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -17.6;
    this.beacon.add(ring);
  }

  startMission(missionId, playerController) {
    const m = MISSION_CATALOG.find((x) => x.id === missionId);
    if (!m) return;
    this.active = m;
    this.stepIndex = 0;
    this.remainingSec = m.timeLimit;
    this.lastBanner = `Active: ${m.title} → ${m.waypoints[0].label}`;
    if (m.recommendedMode) {
      playerController.setMode(m.recommendedMode);
      if (m.id === 'boulevard_dispatch' || m.id === 'old_city_supply') {
        playerController.teleportTo(-112, 35);
      } else if (m.id === 'dal_rescue') {
        playerController.teleportTo(108, 25);
      }
    }
    this._syncBeacon();
  }

  _syncBeacon() {
    if (!this.active) {
      this.beacon.visible = false;
      return;
    }
    const wp = this.active.waypoints[this.stepIndex];
    this.beacon.position.set(wp.x, 18, wp.z);
    this.beacon.visible = true;
  }

  getActiveWaypoint() {
    if (!this.active) return null;
    return this.active.waypoints[this.stepIndex];
  }

  update(dt, elapsed, playerPos) {
    if (!this.active) return;

    this.remainingSec -= dt;
    if (this.remainingSec <= 0) {
      this.lastBanner = `Mission Failed (Time Expired): ${this.active.title}`;
      this.active = null;
      this._syncBeacon();
      return;
    }

    const wp = this.active.waypoints[this.stepIndex];
    this.beacon.rotation.y = elapsed * 1.4;
    const dist = Math.hypot(playerPos.x - wp.x, playerPos.z - wp.z);

    if (dist <= wp.radius) {
      this.stepIndex++;
      if (this.stepIndex >= this.active.waypoints.length) {
        this.completedCount++;
        this.lastBanner = `Completed: ${this.active.title}! (${Math.ceil(this.remainingSec)}s left)`;
        this.active = null;
        this._syncBeacon();
      } else {
        const nextWp = this.active.waypoints[this.stepIndex];
        this.lastBanner = `${this.active.title} → ${nextWp.label}`;
        this._syncBeacon();
      }
    }
  }
}
