import * as THREE from 'three';

export function createDalWaterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.5, 0.45, 0.6).normalize() },
      uSunColor: { value: new THREE.Color(0xffdfa8) },
      uSkyColor: { value: new THREE.Color(0x5b8ec9) },
      uDeepColor: { value: new THREE.Color(0x0c3442) },
      uShallowColor: { value: new THREE.Color(0x1b5c63) },
      uFogColor: { value: new THREE.Color(0x9cb8d4) },
      uFogDensity: { value: 0.0014 },
      uIceFactor: { value: 0.0 }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        float w1 = sin(worldPos.x * 0.09 + uTime * 1.35) * 0.14;
        float w2 = cos(worldPos.z * 0.11 - uTime * 1.1) * 0.12;
        float w3 = sin((worldPos.x + worldPos.z) * 0.05 + uTime * 0.7) * 0.08;
        worldPos.y += (w1 + w2 + w3);
        vWave = w1 + w2;
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uIceFactor;

      varying vec3 vWorldPos;
      varying float vWave;

      void main() {
        // Analytic ripple normal
        float nx = cos(vWorldPos.x * 0.22 + uTime * 1.8) * 0.12 + sin(vWorldPos.z * 0.31 - uTime * 1.4) * 0.08;
        float nz = sin(vWorldPos.z * 0.25 - uTime * 1.5) * 0.12 + cos(vWorldPos.x * 0.28 + uTime * 1.1) * 0.08;
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
        fresnel = clamp(0.14 + 0.86 * fresnel, 0.0, 1.0);

        vec3 baseWater = mix(uDeepColor, uShallowColor, clamp(vWave * 1.8 + 0.5, 0.0, 1.0));
        vec3 iceTint = vec3(0.68, 0.80, 0.88);
        baseWater = mix(baseWater, iceTint, uIceFactor * 0.55);

        vec3 R = reflect(-V, N);
        float skyGrad = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 envColor = mix(uSkyColor * 0.65, uSkyColor * 1.18, skyGrad);

        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 96.0) * (1.2 - uIceFactor * 0.4);

        vec3 color = mix(baseWater, envColor, fresnel) + uSunColor * spec;

        // Exponential squared fog matching scene atmosphere
        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(color, 1.0);
      }
    `
  });
}
