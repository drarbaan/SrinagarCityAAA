import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';

/**
 * AAA Browser Asset Pipeline supporting Blender-exported .glb/.gltf (Draco + KTX2).
 * Place optional hero assets under `assets/models/<name>.glb` when hosting via HTTP/Pages.
 */
export class SrinagarAssetLoader {
  constructor(renderer, options = {}) {
    this.gltfLoader = new GLTFLoader();

    if (options.dracoPath) {
      const draco = new DRACOLoader();
      draco.setDecoderPath(options.dracoPath);
      this.gltfLoader.setDRACOLoader(draco);
    }

    if (options.basisPath && renderer) {
      const ktx2 = new KTX2Loader();
      ktx2.setTranscoderPath(options.basisPath);
      ktx2.detectSupport(renderer);
      this.gltfLoader.setKTX2Loader(ktx2);
    }

    this.cache = new Map();
  }

  async loadOptionalHeroGLB(url, fallbackBuilder) {
    if (this.cache.has(url)) {
      return this.cache.get(url).clone();
    }
    try {
      const gltf = await this.gltfLoader.loadAsync(url);
      gltf.scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      this.cache.set(url, gltf.scene);
      return gltf.scene.clone();
    } catch {
      return fallbackBuilder();
    }
  }
}
