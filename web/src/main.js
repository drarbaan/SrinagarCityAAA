import * as THREE from 'three';
import { buildSrinagarWorld, SRINAGAR_DISTRICTS } from './world/srinagarWorld.js';
import { KashmirAtmosphere } from './atmosphere/kashmirWeather.js';
import { TrafficAndShikaras } from './entities/trafficAndBoats.js';
import { PlayerController } from './entities/playerController.js';
import { MissionSystem, MISSION_CATALOG } from './missions/missionSystem.js';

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
  const { waterMaterial, colliders, worldRefs } = buildSrinagarWorld(scene, maxAnisotropy);
  const atmosphere = new KashmirAtmosphere(scene, renderer, sunLight, hemiLight, waterMaterial, worldRefs);
  const traffic = new TrafficAndShikaras(scene);
  const player = new PlayerController(scene, camera, colliders, atmosphere);
  const missions = new MissionSystem(scene);

  const seasonSelect = document.getElementById('season-select');
  const timeSlider = document.getElementById('time-slider');
  const timeLabel = document.getElementById('time-label');
  const hudMode = document.getElementById('hud-mode');
  const hudDistrict = document.getElementById('hud-district');
  const hudMission = document.getElementById('hud-mission');
  const hudSpeed = document.getElementById('hud-speed');
  const hudGrip = document.getElementById('hud-grip');
  const sirenBtn = document.getElementById('btn-siren');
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
    timeLabel.textContent = formatTime(h);
    atmosphere.apply(seasonSelect.value, h);
  };
  seasonSelect.addEventListener('change', syncClimate);
  timeSlider.addEventListener('input', syncClimate);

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
    b.className = 'pill mission-btn';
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

  function drawMinimap(pos) {
    const w = minimap.width;
    const h = minimap.height;
    mctx.clearRect(0, 0, w, h);
    mctx.fillStyle = '#0d1824';
    mctx.fillRect(0, 0, w, h);

    const toMap = (wx, wz) => [((wx + 240) / 540) * w, ((wz + 250) / 490) * h];

    const [dx, dz] = toMap(190, -70);
    mctx.fillStyle = 'rgba(14, 116, 144, 0.58)';
    mctx.beginPath();
    mctx.ellipse(dx, dz, 42, 66, 0, 0, Math.PI * 2);
    mctx.fill();

    mctx.strokeStyle = 'rgba(14, 116, 144, 0.68)';
    mctx.lineWidth = 6;
    mctx.beginPath();
    const [j1x, j1y] = toMap(-230, 81);
    const [j2x, j2y] = toMap(90, 81);
    mctx.moveTo(j1x, j1y);
    mctx.lineTo(j2x, j2y);
    mctx.stroke();

    for (const dist of SRINAGAR_DISTRICTS) {
      const [mx, my] = toMap(dist.x, dist.z);
      mctx.fillStyle = dist.color;
      mctx.beginPath();
      mctx.arc(mx, my, 3, 0, Math.PI * 2);
      mctx.fill();
    }

    const wp = missions.getActiveWaypoint();
    if (wp) {
      const [wx, wy] = toMap(wp.x, wp.z);
      mctx.strokeStyle = '#22d3ee';
      mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.arc(wx, wy, 7, 0, Math.PI * 2);
      mctx.stroke();
    }

    const [px, py] = toMap(pos.x, pos.z);
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.arc(px, py, 4, 0, Math.PI * 2);
    mctx.fill();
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
    atmosphere.update(dt, pPos, elapsed);
    missions.update(dt, elapsed, pPos);

    hudMode.textContent = player.mode === 'ambulance' ? 'Ambulance SUV' : player.mode === 'shikara' ? 'Dal Shikara' : 'On Foot';
    hudDistrict.textContent = nearestDistrict(pPos);
    hudSpeed.textContent = `${Math.round(player.getSpeedKmh())} km/h`;
    hudGrip.textContent = `${Math.round(atmosphere.tireGrip * 100)}%`;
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

    drawMinimap(pPos);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(frame);
}

initApp();
