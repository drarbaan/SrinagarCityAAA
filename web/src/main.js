import * as THREE from 'three';
import { buildSrinagarWorld, SRINAGAR_DISTRICTS } from './world/srinagarWorld.js';
import { KashmirAtmosphere, KASHMIR_SEASONS } from './atmosphere/kashmirWeather.js';
import { TrafficAndShikaras } from './entities/trafficAndBoats.js';
import { PlayerController } from './entities/playerController.js';
import { MissionSystem, MISSION_CATALOG } from './missions/missionSystem.js';
import { CityAudioEngine } from './audio/cityAudio.js';
import { SrinagarAssetLoader } from './assets/assetLoader.js';

function initApp() {
  const mount = document.getElementById('viewport');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.4, 1400);

  const hemiLight = new THREE.HemisphereLight(0xcfe4ff, 0x3b4436, 0.55);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.75);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 320;
  const d = 85;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const { waterMaterial, colliders, updateCityDetails, worldRefs } = buildSrinagarWorld(scene, maxAnisotropy);
  const atmosphere = new KashmirAtmosphere(scene, renderer, sunLight, hemiLight, waterMaterial, worldRefs);
  const traffic = new TrafficAndShikaras(scene);
  const player = new PlayerController(scene, camera, colliders, atmosphere);
  const missions = new MissionSystem(scene);
  const audio = new CityAudioEngine();
  // Asset loader ready for optional Blender-exported .glb hero overrides
  const assetLoader = new SrinagarAssetLoader(renderer);
  window.__SRINAGAR_ASSETS__ = assetLoader;

  const seasonSelect = document.getElementById('season-select');
  const timeSlider = document.getElementById('time-slider');
  const timeLabel = document.getElementById('time-label');
  const hudMode = document.getElementById('hud-mode');
  const hudDistrict = document.getElementById('hud-district');
  const hudMission = document.getElementById('hud-mission');
  const hudSpeed = document.getElementById('hud-speed');
  const hudGrip = document.getElementById('hud-grip');
  const gripBar = document.getElementById('grip-bar');
  const hudScore = document.getElementById('hud-score');
  const hudClock = document.getElementById('hud-clock');
  const hudSeasonBadge = document.getElementById('hud-season-badge');
  const sirenBtn = document.getElementById('btn-siren');
  const audioBtn = document.getElementById('btn-audio');
  const drawerBtn = document.getElementById('btn-drawer');
  const drawerEl = document.getElementById('control-drawer');
  const minimap = document.getElementById('minimap');
  const mctx = minimap.getContext('2d');

  timeSlider.value = '16.0';
  timeLabel.textContent = '16:00';

  const formatTime = (h) => {
    const hrs = Math.floor(h);
    const mins = Math.floor((h - hrs) * 60);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };

  const syncClimate = () => {
    const h = parseFloat(timeSlider.value);
    const str = formatTime(h);
    timeLabel.textContent = str;
    hudClock.textContent = str;
    hudSeasonBadge.textContent = (KASHMIR_SEASONS[seasonSelect.value]?.label || 'Harud').split(' ')[0];
    atmosphere.apply(seasonSelect.value, h);
  };
  seasonSelect.addEventListener('change', syncClimate);
  timeSlider.addEventListener('input', syncClimate);

  audioBtn.addEventListener('click', () => {
    const on = audio.toggle();
    audioBtn.textContent = on ? 'Audio: On' : 'Audio: Off';
    audioBtn.classList.toggle('active', on);
  });

  const toggleDrawer = () => {
    const collapsed = drawerEl.classList.toggle('collapsed');
    drawerBtn.classList.toggle('active', !collapsed);
  };
  drawerBtn.addEventListener('click', toggleDrawer);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') toggleDrawer();
  });

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => player.setMode(btn.getAttribute('data-mode')));
  });

  sirenBtn.addEventListener('click', () => {
    if (player.mode !== 'ambulance') player.setMode('ambulance');
    player.sirenOn = !player.sirenOn;
  });

  const tpRow = document.getElementById('district-bar');
  for (const dist of SRINAGAR_DISTRICTS) {
    const b = document.createElement('button');
    b.className = 'pill';
    b.textContent = dist.name.split(' ')[0];
    b.title = `Fast travel to ${dist.name}`;
    b.addEventListener('click', () => {
      if (dist.id === 'dal_lake') {
        player.setMode('shikara');
        player.teleportTo(dist.x, dist.z);
      } else {
        player.teleportTo(dist.x, dist.z);
      }
    });
    tpRow.appendChild(b);
  }

  const missionRow = document.getElementById('mission-bar');
  for (const m of MISSION_CATALOG) {
    const b = document.createElement('button');
    b.className = 'pill';
    b.textContent = m.title;
    b.title = m.desc;
    b.addEventListener('click', () => missions.startMission(m.id, player));
    missionRow.appendChild(b);
  }

  document.querySelectorAll('[data-touch]').forEach((btn) => {
    const code = btn.getAttribute('data-touch');
    const down = (e) => { e.preventDefault(); player.setTouchInput(code, true); };
    const up = (e) => { e.preventDefault(); player.setTouchInput(code, false); };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointerleave', up);
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function nearestDistrict(pos) {
    let best = SRINAGAR_DISTRICTS[0];
    let bestD = Infinity;
    for (const dist of SRINAGAR_DISTRICTS) {
      const len = Math.hypot(pos.x - dist.x, pos.z - dist.z);
      if (len < bestD) {
        bestD = len;
        best = dist;
      }
    }
    return best.name;
  }

  function drawMinimap(pos, headingRad) {
    const w = minimap.width;
    const h = minimap.height;
    mctx.clearRect(0, 0, w, h);
    mctx.fillStyle = '#0f1b28';
    mctx.fillRect(0, 0, w, h);

    // Subtle city grid lines
    mctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    mctx.lineWidth = 1;
    for (let gx = 0; gx < w; gx += 28) {
      mctx.beginPath(); mctx.moveTo(gx, 0); mctx.lineTo(gx, h); mctx.stroke();
    }
    for (let gy = 0; gy < h; gy += 28) {
      mctx.beginPath(); mctx.moveTo(0, gy); mctx.lineTo(w, gy); mctx.stroke();
    }

    const toMap = (wx, wz) => [((wx + 240) / 540) * w, ((wz + 250) / 490) * h];

    // Dal Lake
    const [dx, dz] = toMap(190, -70);
    mctx.fillStyle = 'rgba(14, 116, 144, 0.62)';
    mctx.beginPath();
    mctx.ellipse(dx, dz, 36, 46, 0, 0, Math.PI * 2);
    mctx.fill();

    // Jhelum River
    mctx.strokeStyle = 'rgba(14, 116, 144, 0.72)';
    mctx.lineWidth = 5;
    mctx.beginPath();
    const [j1x, j1y] = toMap(-230, 81);
    const [j2x, j2y] = toMap(90, 81);
    mctx.moveTo(j1x, j1y);
    mctx.lineTo(j2x, j2y);
    mctx.stroke();

    // Road avenues
    mctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
    mctx.lineWidth = 2;
    mctx.beginPath();
    const [r1x, r1y] = toMap(-160, 35);
    const [r2x, r2y] = toMap(75, 35);
    mctx.moveTo(r1x, r1y); mctx.lineTo(r2x, r2y);
    const [b1x, b1y] = toMap(75, -195);
    mctx.moveTo(r2x, r2y); mctx.lineTo(b1x, b1y);
    mctx.stroke();

    for (const dist of SRINAGAR_DISTRICTS) {
      const [mx, my] = toMap(dist.x, dist.z);
      mctx.fillStyle = dist.color;
      mctx.beginPath();
      mctx.arc(mx, my, 2.8, 0, Math.PI * 2);
      mctx.fill();
    }

    const [px, py] = toMap(pos.x, pos.z);
    const wp = missions.getActiveWaypoint();
    if (wp) {
      const [wx, wy] = toMap(wp.x, wp.z);
      // GPS Route line
      mctx.strokeStyle = '#38bdf8';
      mctx.lineWidth = 2;
      mctx.setLineDash([4, 3]);
      mctx.beginPath();
      mctx.moveTo(px, py);
      mctx.lineTo(wx, wy);
      mctx.stroke();
      mctx.setLineDash([]);

      mctx.strokeStyle = '#22d3ee';
      mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.arc(wx, wy, 6, 0, Math.PI * 2);
      mctx.stroke();
    }

    // GTA-style directional player arrow
    mctx.save();
    mctx.translate(px, py);
    mctx.rotate(-headingRad);
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.moveTo(0, -6);
    mctx.lineTo(4.5, 4.5);
    mctx.lineTo(0, 2);
    mctx.lineTo(-4.5, 4.5);
    mctx.closePath();
    mctx.fill();
    mctx.restore();
  }

  let lastTs = performance.now();
  let elapsed = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    elapsed += dt;

    player.update(dt, elapsed);
    const pPos = player.getActivePosition();
    traffic.update(dt, elapsed, player.sirenOn && player.mode === 'ambulance', pPos);
    updateCityDetails(dt, elapsed);
    atmosphere.update(dt, pPos, elapsed);
    missions.update(dt, elapsed, pPos);

    const speedKmh = Math.round(player.getSpeedKmh());
    audio.update(speedKmh, player.mode === 'ambulance', player.sirenOn, elapsed);

    hudMode.textContent = player.mode === 'ambulance' ? 'AMBULANCE SUV' : player.mode === 'shikara' ? 'DAL SHIKARA' : 'ON FOOT';
    hudDistrict.textContent = nearestDistrict(pPos);
    hudSpeed.textContent = `${speedKmh} KM/H`;
    const gripPct = Math.round(atmosphere.tireGrip * 100);
    hudGrip.textContent = `${gripPct}%`;
    gripBar.style.width = `${gripPct}%`;
    hudScore.textContent = `₹ ${(12500 + missions.completedCount * 5000).toLocaleString('en-IN')}`;
    sirenBtn.classList.toggle('active', player.sirenOn && player.mode === 'ambulance');

    if (missions.active) {
      const wp = missions.getActiveWaypoint();
      const distM = Math.round(Math.hypot(pPos.x - wp.x, pPos.z - wp.z));
      hudMission.textContent = `${missions.active.title} • ${wp.label} (${distM}m) • ${Math.ceil(missions.remainingSec)}s`;
    } else {
      hudMission.textContent = missions.lastBanner;
    }

    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === player.mode);
    });

    const heading = player.mode === 'ambulance' ? player.ambYaw : player.mode === 'shikara' ? player.boatYaw : player.yaw;
    drawMinimap(pPos, heading);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(frame);
}

initApp();
