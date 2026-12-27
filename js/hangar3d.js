/* ============================================================
   Hangar 3D opcional - visor de naves con Three.js.
   Three.js (r147, build UMD) se carga solo al pedir la vista 3D;
   si algo falla, el Hangar se queda en el sprite 2D sin avisar.
   ============================================================ */
(function (NK) {
  'use strict';

  const VENDOR = 'assets/vendor/three/';
  const SCRIPTS = ['three.min.js', 'GLTFLoader.js', 'OrbitControls.js'];
  const MINT = 0x78d8c2;
  const BRONZE = 0xd19a62;
  const COLD = 0xcfe0ff;
  const INK = 0x080d1a;

  const SHIP_MODELS = {
    vega: 'assets/models/vega.glb',
    titan: 'assets/models/titan.glb',
    specter: 'assets/models/specter.glb',
    aurora: 'assets/models/aurora.glb',
    quasar: 'assets/models/quasar.glb',
    nova: 'assets/models/nova.glb',
  };

  /* Coordenadas en espacio del modelo glTF (+Y Up): x lateral, y vertical,
     z hacia la popa. Las bocas salen de los scripts de Blender y se midieron
     sobre los GLB con tools/qa-hangar-models.js. */
  const SHIP_THRUSTERS = {
    vega: [
      { x: 0.70, y: 0.35, z: 2.58, color: MINT, scale: 1.0 },
      { x: -0.70, y: 0.35, z: 2.58, color: MINT, scale: 1.0 },
    ],
    titan: [
      { x: 0.0, y: -0.06, z: 2.02, color: BRONZE, scale: 1.35 },
      { x: 1.05, y: -0.06, z: 1.95, color: BRONZE, scale: 0.85 },
      { x: -1.05, y: -0.06, z: 1.95, color: BRONZE, scale: 0.85 },
    ],
    specter: [
      { x: -0.008, y: -0.220, z: 2.726, color: MINT, scale: 1.55 },
    ],
    aurora: [
      { x: -2.950, y: 0.115, z: 2.525, color: MINT, scale: 0.80 },
      { x: -0.400, y: 0.095, z: 3.025, color: MINT, scale: 1.30 },
      { x: 0.400, y: 0.095, z: 3.025, color: MINT, scale: 1.30 },
      { x: 2.950, y: 0.115, z: 2.525, color: MINT, scale: 0.80 },
    ],
    quasar: [
      { x: -1.650, y: -0.163, z: 5.010, color: BRONZE, scale: 2.00 },
      { x: 1.650, y: -0.163, z: 5.010, color: BRONZE, scale: 2.00 },
    ],
    nova: [
      { x: -1.673, y: -0.009, z: 2.575, color: MINT, scale: 1.75 },
      { x: 0.000, y: 0.225, z: 2.735, color: MINT, scale: 2.00 },
      { x: 1.673, y: -0.009, z: 2.575, color: MINT, scale: 1.75 },
    ],
  };

  let threePromise = null;
  let viewer = null;
  let mountToken = 0;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-hangar3d="' + src + '"]');
      if (existing) {
        if (existing.dataset.loaded === '1') { resolve(); return; }
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('script')), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.dataset.hangar3d = src;
      script.onload = () => { script.dataset.loaded = '1'; resolve(); };
      script.onerror = () => reject(new Error('No se pudo cargar ' + src));
      document.head.appendChild(script);
    });
  }

  function ensureThree() {
    if (window.THREE && window.THREE.GLTFLoader && window.THREE.OrbitControls) {
      return Promise.resolve(window.THREE);
    }
    if (!threePromise) {
      threePromise = SCRIPTS.reduce(
        (chain, file) => chain.then(() => loadScript(VENDOR + file)),
        Promise.resolve()
      ).then(() => {
        if (!window.THREE || !window.THREE.GLTFLoader || !window.THREE.OrbitControls) {
          throw new Error('Three.js incompleto');
        }
        return window.THREE;
      }).catch((error) => {
        threePromise = null;
        throw error;
      });
    }
    return threePromise;
  }

  function disposeObject(root) {
    if (!root) return;
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    root.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry);
      const list = Array.isArray(object.material) ? object.material : (object.material ? [object.material] : []);
      list.forEach((material) => {
        materials.add(material);
        Object.keys(material).forEach((key) => {
          const value = material[key];
          if (value && value.isTexture) textures.add(value);
        });
      });
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
  }

  function dispose() {
    mountToken += 1;
    const current = viewer;
    viewer = null;
    if (!current) return;
    current.disposed = true;
    if (current.resizeObserver) current.resizeObserver.disconnect();
    if (current.windowResize) window.removeEventListener('resize', current.windowResize);
    if (current.controls) current.controls.dispose();
    if (current.renderer) {
      current.renderer.setAnimationLoop(null);
      current.renderer.dispose();
      if (current.renderer.forceContextLoss) current.renderer.forceContextLoss();
      const canvas = current.renderer.domElement;
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    disposeObject(current.root);
    if (current.envRT) current.envRT.dispose();
  }

  function makeEnvironment(THREE, renderer) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const sky = ctx.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, '#12203a');
    sky.addColorStop(0.55, '#080d1a');
    sky.addColorStop(1, '#03050a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 128);

    const cold = ctx.createRadialGradient(62, 28, 0, 62, 28, 76);
    cold.addColorStop(0, 'rgba(207,224,255,.18)');
    cold.addColorStop(1, 'rgba(207,224,255,0)');
    ctx.fillStyle = cold;
    ctx.fillRect(0, 0, 256, 128);

    const mint = ctx.createRadialGradient(198, 68, 0, 198, 68, 62);
    mint.addColorStop(0, 'rgba(120,216,194,.25)');
    mint.addColorStop(1, 'rgba(120,216,194,0)');
    ctx.fillStyle = mint;
    ctx.fillRect(0, 0, 256, 128);

    const texture = new THREE.CanvasTexture(canvas);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
    const pmrem = new THREE.PMREMGenerator(renderer);
    if (pmrem.compileEquirectangularShader) pmrem.compileEquirectangularShader();
    const target = pmrem.fromEquirectangular(texture);
    texture.dispose();
    pmrem.dispose();
    return target;
  }

  function addThrusterFlame(THREE, parent, spec, flames) {
    const group = new THREE.Group();
    group.position.set(spec.x, spec.y, spec.z);
    const scale = spec.scale || 1;
    const color = spec.color || MINT;

    const coreMat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.35, toneMapped: false,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.10, toneMapped: false,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const discMat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.25, toneMapped: false,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });

    const core = new THREE.Mesh(
      new THREE.ConeGeometry(0.12 * scale, 0.55 * scale, 12, 1, true), coreMat
    );
    core.rotation.x = Math.PI / 2;
    core.position.z = 0.275 * scale;
    const halo = new THREE.Mesh(
      new THREE.ConeGeometry(0.20 * scale, 0.90 * scale, 12, 1, true), haloMat
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.z = 0.45 * scale;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.145 * scale, 16), discMat);
    disc.position.z = 0.012;

    group.add(disc, core, halo);
    parent.add(group);
    flames.push({
      group, coreMat, haloMat, discMat,
      phase: spec.x > 0 ? 0 : (spec.x < 0 ? 1.7 : 0.85),
      core: 0.35, halo: 0.10, disc: 0.25,
    });
  }

  async function mount(container, options) {
    if (!container || !window.WebGLRenderingContext) return false;
    dispose();
    const token = mountToken;
    let THREE;
    try {
      THREE = await ensureThree();
    } catch (error) {
      return false;
    }
    if (token !== mountToken || !container.isConnected) return false;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch (error) {
      return false;
    }
    if (token !== mountToken) {
      renderer.dispose();
      return false;
    }

    const width = Math.max(1, container.clientWidth || 420);
    const height = Math.max(1, container.clientHeight || 280);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(INK, 1);
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.75;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(INK);
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);

    const key = new THREE.DirectionalLight(COLD, 0.10);
    key.position.set(4, 6, -5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(MINT, 1.0);
    rim.position.set(-4, 1.5, 6);
    scene.add(rim);
    const top = new THREE.DirectionalLight(0xaebfd8, 0.5);
    top.position.set(0, 8, 0);
    scene.add(top);
    scene.add(new THREE.HemisphereLight(0x2a3f63, 0x05080e, 0.4));

    let envRT = null;
    try {
      envRT = makeEnvironment(THREE, renderer);
      scene.environment = envRT.texture;
    } catch (error) {
      envRT = null;
    }

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.rotateSpeed = 0.7;
    controls.zoomSpeed = 0.8;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI - 0.45;
    controls.target.set(0, 0, 0);

    const shipKey = (options && options.shipKey) || 'vega';
    const loader = new THREE.GLTFLoader();
    const url = (options && options.modelUrl) || SHIP_MODELS[shipKey] || SHIP_MODELS.vega;
    let gltf;
    try {
      gltf = await new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject));
    } catch (error) {
      controls.dispose();
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      if (envRT) envRT.dispose();
      return false;
    }
    if (token !== mountToken || !container.isConnected) {
      disposeObject(gltf.scene);
      controls.dispose();
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      if (envRT) envRT.dispose();
      return false;
    }

    gltf.scene.traverse((object) => {
      if (!object.isMesh) return;
      object.frustumCulled = false;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.forEach((material) => {
        if (!material) return;
        if ('envMapIntensity' in material) material.envMapIntensity = 0.5;
        material.needsUpdate = true;
      });
    });

    const box = new THREE.Box3().setFromObject(gltf.scene);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    gltf.scene.position.sub(center);
    const radius = Math.max(size.x, size.y, size.z) * 0.5;

    const flames = [];
    (SHIP_THRUSTERS[shipKey] || SHIP_THRUSTERS.vega).forEach((spec) => {
      addThrusterFlame(THREE, gltf.scene, spec, flames);
    });

    const pivot = new THREE.Group();
    pivot.add(gltf.scene);
    const root = new THREE.Group();
    root.add(pivot);
    scene.add(root);

    camera.position.set(radius * 1.38, radius * 0.60, -radius * 1.58);
    camera.lookAt(0, 0, 0);
    controls.minDistance = radius * 1.3;
    controls.maxDistance = radius * 4.6;
    controls.update();

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const time = clock.getElapsedTime();
      controls.update();
      pivot.position.y = Math.sin(time * 0.8) * 0.05;
      pivot.rotation.z = Math.sin(time * 0.55) * 0.025;
      pivot.rotation.y = Math.sin(time * 0.35) * 0.05;
      flames.forEach((flame) => {
        const pulse = 0.5 + 0.5 * Math.sin(time * 5.5 + flame.phase);
        flame.coreMat.opacity = flame.core * (0.75 + pulse * 0.35);
        flame.haloMat.opacity = flame.halo * (0.70 + pulse * 0.50);
        flame.discMat.opacity = flame.disc * (0.80 + pulse * 0.30);
        const scale = 0.92 + pulse * 0.16;
        flame.group.scale.set(scale, scale, 1 + pulse * 0.18);
      });
      renderer.render(scene, camera);
    });

    const resize = () => {
      if (!container.isConnected) return;
      const w = Math.max(1, container.clientWidth || 420);
      const h = Math.max(1, container.clientHeight || 280);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    let resizeObserver = null;
    let windowResize = null;
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(container);
    } else {
      windowResize = resize;
      window.addEventListener('resize', windowResize);
    }
    resize();

    container.dataset.ready = '1';
    viewer = {
      token, scene, camera, renderer, controls, root, pivot,
      flames, envRT, resizeObserver, windowResize, disposed: false,
    };
    return true;
  }

  NK.hangar3d = {
    mount,
    dispose,
    get active() { return !!viewer; },
    hasModel: (shipKey) => !!SHIP_MODELS[shipKey],
    models: SHIP_MODELS,
    modelUrl: SHIP_MODELS.vega,
  };
})(window.NK);
