import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CodeTheme, TimelineState } from './types';

export interface RifledBarrelController {
  readonly isSoftwareGl: boolean;
  resize: (width: number, height: number) => void;
  renderFrame: (state: TimelineState, theme: CodeTheme) => void;
  afterDraw: (cb: () => void) => number;
  dispose: () => void;
}

const BORE_INNER_RADIUS = 1.0;
const BARREL_LENGTH = 9.5;
const BASE_FOV = 46;

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Generates 100% horizontally seamless CNC-machined dark gunmetal steel textures
 * (zero UV wrap seam!) matching the brooding, high-contrast Daniel Craig Skyfall /
 * No Time to Die rifled bore finish.
 */
function createDarkGunmetalTextures(maxAnisotropy: number): {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const width = 512;
  const height = 256;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Deep brooding Daniel Craig dark gunmetal steel depth gradient (dark near aperture lip,
  // rich dark brushed steel mid-bore, brooding charcoal vignette toward near camera rim)
  const baseGrad = aCtx.createLinearGradient(0, 0, 0, height);
  baseGrad.addColorStop(0, '#141922');
  baseGrad.addColorStop(0.22, '#3a4658');
  baseGrad.addColorStop(0.55, '#526175');
  baseGrad.addColorStop(0.84, '#242c38');
  baseGrad.addColorStop(1, '#090c11');
  aCtx.fillStyle = baseGrad;
  aCtx.fillRect(0, 0, width, height);

  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, width, height);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  // Strictly periodic horizontal lathe rings (100% seamless wrap at u=0 / u=1!)
  let seed = 9007;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let y = 0; y < height; y++) {
    const streak = (rand() - 0.5) * 22;
    aCtx.fillStyle =
      streak > 0
        ? `rgba(210, 224, 244, ${streak / 280})`
        : `rgba(4, 6, 10, ${-streak / 200})`;
    aCtx.fillRect(0, y, width, 1);

    const rv = Math.floor(54 + rand() * 44);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, width, 1);

    const bv = Math.floor(118 + rand() * 20);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, width, 1);
  }

  // Subtle seamless periodic longitudinal broach grain using cosine harmonics
  for (let x = 0; x < width; x++) {
    const t = (x / width) * Math.PI * 2;
    const grain =
      Math.sin(t * 24) * 0.4 +
      Math.cos(t * 48 + 1.1) * 0.35 +
      Math.sin(t * 96 + 2.4) * 0.25;
    if (grain > 0.25) {
      aCtx.fillStyle = `rgba(220, 232, 248, ${(grain - 0.25) * 0.045})`;
      aCtx.fillRect(x, 0, 1, height);
    }
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { albedoMap, roughnessMap, bumpMap };
}

/**
 * Constructs a brooding, razor-sharp Daniel Craig 3D helical rifled steel barrel:
 * - 8 dramatic spiral lands & deep recessed dark obsidian grooves
 * - Razor-crisp gleaming silver specular edges ONLY on the machined rifling bevels
 * - Dark gunmetal dramatic contrast so the glowing white aperture pops with cinema power!
 */
function createHelicalRifledBoreGeometry(): THREE.BufferGeometry {
  const radialSegs = 256;
  const lengthSegs = 52;
  const grooveCount = 8;
  const twistRadians = 1.62;
  const landRadius = BORE_INNER_RADIUS;
  const grooveRadius = BORE_INNER_RADIUS + 0.155;

  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= lengthSegs; iy++) {
    const v = iy / lengthSegs;
    const z = v * BARREL_LENGTH;
    const flare = 1.0 + Math.pow(v, 1.38) * 1.18;

    // Cinematic radial depth falloff: darker right near the outer frame corners
    const depthShade = 0.55 + 0.45 * Math.sin(v * Math.PI * 0.82);

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;

      const helicalAngle = theta * grooveCount + v * twistRadians * grooveCount;
      // Crisp machined trapezoidal lands & deep channels with silky beveled edges
      const wave = Math.tanh(Math.sin(helicalAngle) * 2.45);
      const grooveBlend = wave * 0.5 + 0.5; // 0 = raised steel land, 1 = deep obsidian groove

      // Razor-sharp silver edge highlight along the machined bevel shoulder!
      const bevelGlint = Math.exp(-Math.pow(Math.sin(helicalAngle) * 3.1, 2));

      const lipMask = Math.min(1, v * 11);
      const r =
        (landRadius + (grooveRadius - landRadius) * grooveBlend * lipMask) * flare;

      const x = Math.cos(theta) * r;
      const y = Math.sin(theta) * r;

      positions.push(x, y, z);
      uvs.push(u * 2, v);

      // Authentic Daniel Craig dark machined steel value hierarchy:
      // Deep obsidian grooves (0.045) -> Dark brushed steel lands (0.38) -> Gleaming silver bevels (+0.52)
      const landVal = 0.42;
      const grooveVal = 0.042;
      const baseShade =
        (landVal * (1 - grooveBlend) +
          grooveVal * grooveBlend +
          bevelGlint * 0.54) *
        depthShade;

      // Subtle cold Skyfall steel blue-silver tint
      colors.push(
        Math.min(1, baseShade * 0.92),
        Math.min(1, baseShade * 0.97),
        Math.min(1, baseShade * 1.08)
      );
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < lengthSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = (iy + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, d, b);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld vertex normals seamlessly across u=0 / u=1 seam so zero crease appears at 3 o'clock
  const normAttr = geo.getAttribute('normal') as THREE.BufferAttribute;
  for (let iy = 0; iy <= lengthSegs; iy++) {
    const i0 = iy * stride;
    const i1 = iy * stride + radialSegs;
    const nx = normAttr.getX(i0) + normAttr.getX(i1);
    const ny = normAttr.getY(i0) + normAttr.getY(i1);
    const nz = normAttr.getZ(i0) + normAttr.getZ(i1);
    const len = Math.hypot(nx, ny, nz) || 1;
    normAttr.setXYZ(i0, nx / len, ny / len, nz / len);
    normAttr.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  normAttr.needsUpdate = true;

  return geo;
}

export function createRifledBarrel3D(
  mountEl: HTMLDivElement
): RifledBarrelController {
  const isSoftwareGl = detectSoftwareWebGL();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.pointerEvents = 'none';
  mountEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(BASE_FOV, 16 / 9, 0.05, 80);
  camera.position.set(0, 0, 6);

  const barrelGroup = new THREE.Group();
  scene.add(barrelGroup);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const { albedoMap, roughnessMap, bumpMap } = createDarkGunmetalTextures(maxAniso);

  // Part 1: Brooding Dark Machined Steel 8-Groove Helical Bore
  const boreGeo = createHelicalRifledBoreGeometry();
  const boreMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xffffff),
    map: albedoMap,
    vertexColors: true,
    metalness: 0.86,
    roughness: 0.24,
    roughnessMap,
    bumpMap,
    bumpScale: 0.01,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
    envMapIntensity: 1.15,
    side: THREE.FrontSide,
    transparent: true,
    opacity: 1,
  });
  const boreMesh = new THREE.Mesh(boreGeo, boreMat);
  boreMesh.frustumCulled = false;
  barrelGroup.add(boreMesh);

  // Part 2: Razor-Crisp Dark Blued-Steel Aperture Crown Lip
  const apertureLipGeo = new THREE.TorusGeometry(BORE_INNER_RADIUS * 1.004, 0.028, 16, 128);
  const apertureLipMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x0c1016),
    metalness: 0.78,
    roughness: 0.56,
    envMapIntensity: 0.85,
    transparent: true,
    opacity: 1,
  });
  const apertureLipMesh = new THREE.Mesh(apertureLipGeo, apertureLipMat);
  apertureLipMesh.position.z = 0.014;
  apertureLipMesh.frustumCulled = false;
  barrelGroup.add(apertureLipMesh);

  // Part 3: Deep Recessed Chamber Collar Step
  const breechCollarGeo = new THREE.CylinderGeometry(
    BORE_INNER_RADIUS * 1.008,
    BORE_INNER_RADIUS * 1.032,
    0.22,
    96,
    1,
    true
  );
  breechCollarGeo.rotateX(Math.PI / 2);
  const breechCollarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x161c24),
    metalness: 0.88,
    roughness: 0.3,
    side: THREE.BackSide,
    envMapIntensity: 1.05,
    transparent: true,
    opacity: 1,
  });
  const breechCollarMesh = new THREE.Mesh(breechCollarGeo, breechCollarMat);
  breechCollarMesh.position.z = 0.11;
  breechCollarMesh.frustumCulled = false;
  barrelGroup.add(breechCollarMesh);

  // Part 4: Solid Matte-Black Back Surround Baffle
  const backBaffleGeo = new THREE.RingGeometry(BORE_INNER_RADIUS * 0.998, 60, 128);
  const backBaffleMat = new THREE.MeshBasicMaterial({
    color: 0x010203,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  });
  const backBaffleMesh = new THREE.Mesh(backBaffleGeo, backBaffleMat);
  backBaffleMesh.position.z = -0.02;
  backBaffleMesh.frustumCulled = false;
  barrelGroup.add(backBaffleMesh);

  // ---------------------------------------------------------------------------
  // MOODY DANIEL CRAIG HIGH-CONTRAST STUDIO LIGHTING RIG
  // ---------------------------------------------------------------------------
  const hemiLight = new THREE.HemisphereLight(0x9fb8d8, 0x06080d, 0.72);
  scene.add(hemiLight);

  // Crisp grazing silver-white key catching upper-left helical ridges
  const keyLight = new THREE.PointLight(0xeef5ff, 22, 32, 1.35);
  keyLight.position.set(-0.85, 0.9, 5.0);
  barrelGroup.add(keyLight);

  // Subtle icy Skyfall steel rim highlight on lower-right rifling grooves
  const rimLight = new THREE.PointLight(0x6c96cc, 16, 30, 1.4);
  rimLight.position.set(0.95, -0.8, 3.5);
  barrelGroup.add(rimLight);

  // Aperture white cyclorama light spilling gently into the rear bore lip
  const apertureSpillLight = new THREE.PointLight(0xffffff, 18, 24, 1.35);
  apertureSpillLight.position.set(0, 0.08, 0.65);
  barrelGroup.add(apertureSpillLight);

  // Explosive Muzzle Flash & Liquid-Code Reflection Lights inside the bore
  const flashLight = new THREE.PointLight(0xfff6e0, 0, 40, 1.05);
  flashLight.position.set(0, 0, 2.2);
  barrelGroup.add(flashLight);

  const codeGlowLight = new THREE.PointLight(0xc8102e, 0, 34, 1.15);
  codeGlowLight.position.set(0, 0.8, 4.6);
  barrelGroup.add(codeGlowLight);

  const onContextLost = (e: Event) => {
    e.preventDefault();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let viewportW = Math.max(1, mountEl.clientWidth || window.innerWidth);
  let viewportH = Math.max(1, mountEl.clientHeight || window.innerHeight);

  const resize = (width: number, height: number) => {
    viewportW = Math.max(1, width);
    viewportH = Math.max(1, height);
    camera.aspect = viewportW / viewportH;
    camera.updateProjectionMatrix();
    renderer.setSize(viewportW, viewportH, false);
  };
  resize(viewportW, viewportH);

  const tempColor = new THREE.Color();

  const renderFrame = (state: TimelineState, theme: CodeTheme) => {
    const visible = state.barrelOpacity > 0.004 && state.apertureRadiusH > 0.01;
    barrelGroup.visible = visible;

    if (!visible) {
      renderer.clear();
      return;
    }

    const targetFov = BASE_FOV + state.barrelFovKick;
    camera.fov = targetFov;
    camera.updateProjectionMatrix();

    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const tanHalfFov = Math.tan(fovRad * 0.5);
    const safeRadiusH = Math.max(0.03, state.apertureRadiusH);
    const camZ = BORE_INNER_RADIUS / (2 * safeRadiusH * tanHalfFov);

    // Keep camera strictly INSIDE the rifled bore looking down its axis, and use an
    // exact off-axis perspective lens shift so the circular aperture locks to
    // (apertureX, apertureY) even at the far right edge of the screen with ZERO wall clipping!
    camera.position.set(0, 0, camZ);
    camera.lookAt(0, 0, 0);

    const ndcX = (state.apertureX + state.shakeX) * 2 - 1;
    const ndcY = 1 - (state.apertureY + state.shakeY) * 2;
    camera.projectionMatrix.elements[8] = -ndcX;
    camera.projectionMatrix.elements[9] = -ndcY;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    barrelGroup.position.set(0, 0, 0);
    barrelGroup.rotation.set(0, 0, state.barrelRoll);

    // Extend the flared bore slightly past camZ so every pixel outside the white circle
    // intersects the glowing helical rifled grooves — even at apertureX = 0.87!
    const lengthScale = Math.max(0.55, (camZ * 1.12) / BARREL_LENGTH);
    barrelGroup.scale.set(1, 1, lengthScale);

    const op = state.barrelOpacity;
    boreMat.opacity = op;
    apertureLipMat.opacity = op;
    breechCollarMat.opacity = op;
    backBaffleMat.opacity = op;

    // Sweeping cinema light shimmer as barrel pans horizontally from right edge to center
    keyLight.position.x = -0.85 + Math.sin(state.time * 0.85) * 0.45 - state.barrelYaw * 1.4;
    keyLight.position.y = 0.9 + Math.cos(state.time * 0.65) * 0.35;

    // Blinding metallic flash across all 8 spiral grooves on gunshot
    flashLight.intensity = state.barrelFlashBoost * 240;
    apertureSpillLight.intensity = 18 + state.barrelFlashBoost * 75;

    tempColor.setHex(theme.barrelLightHex);
    codeGlowLight.color.copy(tempColor);
    codeGlowLight.intensity = state.codeFlowProgress * 58;

    renderer.render(scene, camera);
  };

  const afterDraw = (cb: () => void): number => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      let timerId = 0;
      const poll = () => {
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 80);
        }
      };
      timerId = window.setTimeout(poll, 5);
      return timerId;
    }
    return window.setTimeout(cb, 80);
  };

  const dispose = () => {
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    boreGeo.dispose();
    boreMat.dispose();
    apertureLipGeo.dispose();
    apertureLipMat.dispose();
    breechCollarGeo.dispose();
    breechCollarMat.dispose();
    backBaffleGeo.dispose();
    backBaffleMat.dispose();
    albedoMap.dispose();
    roughnessMap.dispose();
    bumpMap.dispose();
    envTex.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === mountEl) {
      mountEl.removeChild(renderer.domElement);
    }
  };

  return {
    isSoftwareGl,
    resize,
    renderFrame,
    afterDraw,
    dispose,
  };
}
