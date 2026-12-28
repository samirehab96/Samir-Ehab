import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface EditingUniverseCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}

const _vec3 = new THREE.Vector3();
const _target = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 1) {
      const shade = 112 + Math.floor(Math.sin(y * 0.43) * 14 + (y % 5) * 3);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  return tex;
}

function createPlanetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = ctx.createLinearGradient(0, 0, 0, 256);
    base.addColorStop(0, '#181a21');
    base.addColorStop(0.5, '#31343f');
    base.addColorStop(1, '#101116');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 160; i++) {
      const rx = ((i * 9301 + 49297) % 233280) / 233280;
      const ry = ((i * 7919 + 1327) % 233280) / 233280;
      const rr = ((i * 4243 + 8191) % 233280) / 233280;
      const x = rx * 512;
      const y = ry * 256;
      const r = 4 + rr * 26;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(220,225,240,0.06)' : 'rgba(8,8,12,0.18)';
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFilmStripTexture(seedOffset: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, 1024, 192);

    // Subtle crimson edge rail highlight
    ctx.fillStyle = 'rgba(229,9,20,0.55)';
    ctx.fillRect(0, 0, 1024, 3);
    ctx.fillRect(0, 189, 1024, 3);

    // Sprocket perforations top & bottom
    const holes = 28;
    for (let i = 0; i < holes; i++) {
      const hx = 10 + i * 36.5;
      ctx.fillStyle = '#18181f';
      ctx.fillRect(hx, 12, 18, 13);
      ctx.fillRect(hx, 167, 18, 13);
      ctx.strokeStyle = 'rgba(220,224,235,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(hx, 12, 18, 13);
      ctx.strokeRect(hx, 167, 18, 13);
    }

    // 4 moody widescreen film frames inside the ribbon
    const frames = 4;
    for (let f = 0; f < frames; f++) {
      const fx = 14 + f * 252;
      const fy = 36;
      const fw = 232;
      const fh = 120;
      const isWarm = (f + seedOffset) % 2 === 0;

      const grad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
      if (isWarm) {
        grad.addColorStop(0, '#14131a');
        grad.addColorStop(0.55, '#3b1818');
        grad.addColorStop(1, '#120e10');
      } else {
        grad.addColorStop(0, '#0f141e');
        grad.addColorStop(0.55, '#262f40');
        grad.addColorStop(1, '#0c0e13');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(fx, fy, fw, fh);

      // Stylized cinema horizon & silhouette
      ctx.fillStyle = isWarm ? 'rgba(245,158,11,0.26)' : 'rgba(200,210,228,0.22)';
      ctx.beginPath();
      ctx.arc(fx + fw * (0.3 + ((f * 23) % 40) / 100), fy + fh * 0.42, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(5,5,7,0.72)';
      ctx.fillRect(fx, fy + fh * 0.68, fw, fh * 0.32);

      ctx.strokeStyle = isWarm ? 'rgba(229,9,20,0.45)' : 'rgba(212,216,226,0.28)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(fx, fy, fw, fh);

      ctx.fillStyle = 'rgba(244,244,246,0.45)';
      ctx.font = '600 10px monospace';
      ctx.fillText(`24FPS · FR-${String(seedOffset * 4 + f + 1).padStart(2, '0')}`, fx + 10, fy + 16);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,244,244,0.92)');
    grad.addColorStop(0.32, 'rgba(229,9,20,0.45)');
    grad.addColorStop(1, 'rgba(5,5,7,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCurvedFilmRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  width: number,
  segments: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const pt = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    const binormal = new THREE.Vector3().crossVectors(tangent, up).normalize();
    const side = new THREE.Vector3().crossVectors(binormal, tangent).normalize();

    const pTop = pt.clone().addScaledVector(side, width * 0.5);
    const pBot = pt.clone().addScaledVector(side, -width * 0.5);

    positions.push(pTop.x, pTop.y, pTop.z, pBot.x, pBot.y, pBot.z);
    normals.push(binormal.x, binormal.y, binormal.z, binormal.x, binormal.y, binormal.z);
    uvs.push(u * 2.2, 1, u * 2.2, 0);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function EditingUniverseCanvas({
  scrollProgressRef,
  reducedMotion,
}: EditingUniverseCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (reducedMotion) {
      setFallbackActive(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    const isSoftwareGl = detectSoftwareWebGL();

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x050507, 1);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    renderer.domElement.setAttribute('data-testid', 'editing-universe-canvas');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050507);
    scene.fog = new THREE.FogExp2(0x050507, 0.036);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 12);

    // Studio environment map for realistic anodized metals and coated glass
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Dramatic warm-ember / crimson / cool-silver cinema lighting rig
    const keyLight = new THREE.DirectionalLight(0xd9e2f5, 2.2);
    keyLight.position.set(-6, 7, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiFill = new THREE.HemisphereLight(0x6b7f9f, 0x16090c, 0.85);
    scene.add(hemiFill);

    const crimsonRimLight = new THREE.PointLight(0xe50914, 14, 24, 1.5);
    crimsonRimLight.position.set(4.5, 1.2, -3.5);
    scene.add(crimsonRimLight);

    const amberCoreLight = new THREE.PointLight(0xf59e0b, 10, 18, 1.6);
    amberCoreLight.position.set(1.2, 0.6, -5.5);
    scene.add(amberCoreLight);

    const brushedBump = createBrushedMetalTexture();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    brushedBump.anisotropy = maxAniso;

    const planetTex = createPlanetTexture();
    planetTex.anisotropy = maxAniso;

    const filmTexA = createFilmStripTexture(0);
    filmTexA.anisotropy = maxAniso;
    const filmTexB = createFilmStripTexture(2);
    filmTexB.anisotropy = maxAniso;

    const matAnodized = new THREE.MeshStandardMaterial({
      color: 0x17171d,
      metalness: 0.88,
      roughness: 0.34,
      bumpMap: brushedBump,
      bumpScale: 0.018,
    });

    const matSilver = new THREE.MeshStandardMaterial({
      color: 0x7b8090,
      metalness: 0.92,
      roughness: 0.28,
      bumpMap: brushedBump,
      bumpScale: 0.01,
    });

    const matCrimsonEdge = new THREE.MeshStandardMaterial({
      color: 0xe50914,
      emissive: 0xe50914,
      emissiveIntensity: 1.4,
      roughness: 0.28,
      metalness: 0.45,
    });

    const matMatteDark = new THREE.MeshStandardMaterial({
      color: 0x09090d,
      metalness: 0.14,
      roughness: 0.88,
    });

    const matLensGlass = new THREE.MeshPhysicalMaterial({
      color: 0x1e1114,
      metalness: 0.38,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.48,
      ior: 1.65,
      reflectivity: 0.96,
      depthWrite: false,
    });

    const matOpticalEmber = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 1.05,
      metalness: 0.65,
      roughness: 0.2,
    });

    const matRock = new THREE.MeshStandardMaterial({
      color: 0x1a1a22,
      roughness: 0.94,
      metalness: 0.08,
      flatShading: true,
    });

    const matPlanet = new THREE.MeshStandardMaterial({
      map: planetTex,
      roughness: 0.92,
      metalness: 0.04,
    });

    const matFilmA = new THREE.MeshStandardMaterial({
      map: filmTexA,
      emissive: 0x261012,
      emissiveMap: filmTexA,
      emissiveIntensity: 0.72,
      roughness: 0.42,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });

    const matFilmB = new THREE.MeshStandardMaterial({
      map: filmTexB,
      emissive: 0x161a24,
      emissiveMap: filmTexB,
      emissiveIntensity: 0.62,
      roughness: 0.44,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });

    const disposables: { dispose: () => void }[] = [
      envTarget,
      brushedBump,
      planetTex,
      filmTexA,
      filmTexB,
      matAnodized,
      matSilver,
      matCrimsonEdge,
      matMatteDark,
      matLensGlass,
      matOpticalEmber,
      matRock,
      matPlanet,
      matFilmA,
      matFilmB,
    ];

    // =========================================================================
    // 1. GIANT CINEMA LENS (scroll fly-through anchor)
    // =========================================================================
    const lensGroup = new THREE.Group();
    lensGroup.position.set(1.6, 0.25, -7.2);
    lensGroup.rotation.set(0.18, -0.58, 0.06);
    lensGroup.scale.setScalar(1.38);
    scene.add(lensGroup);

    const barrelPoints = [
      new THREE.Vector2(1.18, -1.9),
      new THREE.Vector2(1.26, -1.8),
      new THREE.Vector2(1.26, -0.95),
      new THREE.Vector2(1.44, -0.82),
      new THREE.Vector2(1.44, 0.12),
      new THREE.Vector2(1.58, 0.28),
      new THREE.Vector2(1.58, 1.05),
      new THREE.Vector2(1.68, 1.16),
      new THREE.Vector2(1.68, 1.56),
      new THREE.Vector2(1.52, 1.56),
      new THREE.Vector2(1.44, 1.12),
      new THREE.Vector2(1.18, 0.8),
      new THREE.Vector2(1.12, -1.9),
    ];
    const barrelGeo = new THREE.LatheGeometry(barrelPoints, 48);
    barrelGeo.rotateX(Math.PI / 2);
    lensGroup.add(new THREE.Mesh(barrelGeo, matAnodized));
    disposables.push(barrelGeo);

    const ringGeo1 = new THREE.TorusGeometry(1.46, 0.045, 14, 64);
    const ringMesh1 = new THREE.Mesh(ringGeo1, matSilver);
    ringMesh1.position.z = -0.35;
    lensGroup.add(ringMesh1);

    const ringGeo2 = new THREE.TorusGeometry(1.59, 0.028, 12, 64);
    const ringMesh2 = new THREE.Mesh(ringGeo2, matCrimsonEdge);
    ringMesh2.position.z = 0.68;
    lensGroup.add(ringMesh2);

    const ringGeo3 = new THREE.TorusGeometry(1.67, 0.036, 14, 64);
    const ringMesh3 = new THREE.Mesh(ringGeo3, matSilver);
    ringMesh3.position.z = 1.48;
    lensGroup.add(ringMesh3);
    disposables.push(ringGeo1, ringGeo2, ringGeo3);

    const toothCount = 48;
    const toothGeo = new THREE.BoxGeometry(0.06, 0.075, 0.56);
    const teethMesh = new THREE.InstancedMesh(toothGeo, matMatteDark, toothCount);
    for (let i = 0; i < toothCount; i++) {
      const angle = (i / toothCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(angle) * 1.48, Math.sin(angle) * 1.48, -0.3);
      _dummy.rotation.set(0, 0, angle);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      teethMesh.setMatrixAt(i, _dummy.matrix);
    }
    teethMesh.computeBoundingSphere();
    lensGroup.add(teethMesh);
    disposables.push(toothGeo);

    const glassGeo = new THREE.SphereGeometry(1.4, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.34);
    glassGeo.rotateX(Math.PI / 2);
    const glassMesh = new THREE.Mesh(glassGeo, matLensGlass);
    glassMesh.position.z = 0.25;
    glassMesh.renderOrder = 4;
    lensGroup.add(glassMesh);
    disposables.push(glassGeo);

    const emberGeo = new THREE.TorusGeometry(0.84, 0.03, 12, 48);
    const emberMesh = new THREE.Mesh(emberGeo, matOpticalEmber);
    emberMesh.position.z = 0.92;
    lensGroup.add(emberMesh);
    disposables.push(emberGeo);

    const irisGeo = new THREE.RingGeometry(0.42, 0.98, 9);
    const irisMesh = new THREE.Mesh(irisGeo, matMatteDark);
    irisMesh.position.z = 0.72;
    lensGroup.add(irisMesh);
    disposables.push(irisGeo);

    // =========================================================================
    // 2. DISTANT PLANET HORIZON (Interstellar scale)
    // =========================================================================
    const planetGroup = new THREE.Group();
    planetGroup.position.set(-5.2, 2.2, -22);
    scene.add(planetGroup);

    const planetGeo = new THREE.SphereGeometry(6.8, 36, 28);
    const planetMesh = new THREE.Mesh(planetGeo, matPlanet);
    planetGroup.add(planetMesh);

    const haloGeo = new THREE.TorusGeometry(7.25, 0.08, 8, 72);
    const haloMesh = new THREE.Mesh(haloGeo, matCrimsonEdge);
    haloMesh.rotation.set(1.22, 0.25, 0);
    planetGroup.add(haloMesh);
    disposables.push(planetGeo, haloGeo);

    // =========================================================================
    // 3. MASSIVE SWEEPING 35MM FILM STRIP RIBBONS
    // =========================================================================
    const ribbonsGroup = new THREE.Group();
    scene.add(ribbonsGroup);

    const curveA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12, -2.5, -2.5),
      new THREE.Vector3(-5.2, -1.3, -4.5),
      new THREE.Vector3(0.4, -0.4, -6.2),
      new THREE.Vector3(6.8, 1.3, -5.2),
      new THREE.Vector3(12.2, 2.6, -9.8),
    ]);
    const ribbonGeoA = createCurvedFilmRibbonGeometry(curveA, 1.55, 48);
    const ribbonMeshA = new THREE.Mesh(ribbonGeoA, matFilmA);
    ribbonsGroup.add(ribbonMeshA);

    const curveB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-11, 2.8, -9.2),
      new THREE.Vector3(-4.2, 0.8, -11.5),
      new THREE.Vector3(2.2, -1.6, -9.6),
      new THREE.Vector3(8.5, -2.4, -4.8),
      new THREE.Vector3(13, -1.2, -1.2),
    ]);
    const ribbonGeoB = createCurvedFilmRibbonGeometry(curveB, 1.35, 48);
    const ribbonMeshB = new THREE.Mesh(ribbonGeoB, matFilmB);
    ribbonsGroup.add(ribbonMeshB);
    disposables.push(ribbonGeoA, ribbonGeoB);

    // Crimson editing playhead blade gliding along primary film strip curveA
    const playheadGroup = new THREE.Group();
    const bladeGeo = new THREE.BoxGeometry(0.045, 2.35, 0.08);
    const bladeMesh = new THREE.Mesh(bladeGeo, matCrimsonEdge);
    const capGeo = new THREE.ConeGeometry(0.14, 0.24, 4);
    capGeo.rotateX(Math.PI);
    const capMesh = new THREE.Mesh(capGeo, matCrimsonEdge);
    capMesh.position.y = 1.24;
    playheadGroup.add(bladeMesh, capMesh);
    ribbonsGroup.add(playheadGroup);
    disposables.push(bladeGeo, capGeo);

    // =========================================================================
    // 4. FLOATING VOLCANIC ASTEROIDS (InstancedMesh)
    // =========================================================================
    const rockCount = 34;
    const rockGeo = new THREE.DodecahedronGeometry(0.38, 1);
    const posAttr = rockGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const bump = 0.82 + 0.34 * Math.abs(Math.sin(x * 7.3 + y * 5.1 + z * 3.7));
      posAttr.setXYZ(i, x * bump, y * bump, z * bump);
    }
    rockGeo.computeVertexNormals();

    const rocksMesh = new THREE.InstancedMesh(rockGeo, matRock, rockCount);
    const rockSeeds: { x: number; y: number; z: number; s: number; rx: number; ry: number }[] = [];
    for (let i = 0; i < rockCount; i++) {
      const r1 = ((i * 9301 + 49297) % 233280) / 233280;
      const r2 = ((i * 7919 + 1327) % 233280) / 233280;
      const r3 = ((i * 4243 + 8191) % 233280) / 233280;
      const data = {
        x: (r1 - 0.5) * 26,
        y: (r2 - 0.5) * 12,
        z: -19 + r3 * 16,
        s: 0.35 + r2 * 1.45,
        rx: r1 * Math.PI,
        ry: r3 * Math.PI,
      };
      rockSeeds.push(data);
      _dummy.position.set(data.x, data.y, data.z);
      _dummy.rotation.set(data.rx, data.ry, 0);
      _dummy.scale.setScalar(data.s);
      _dummy.updateMatrix();
      rocksMesh.setMatrixAt(i, _dummy.matrix);
      _color.setRGB(0.11 + r1 * 0.08, 0.11 + r1 * 0.07, 0.13 + r2 * 0.08);
      rocksMesh.setColorAt(i, _color);
    }
    rocksMesh.computeBoundingSphere();
    scene.add(rocksMesh);
    disposables.push(rockGeo);

    // =========================================================================
    // 5. ATMOSPHERIC EMBERS & SPACE DUST
    // =========================================================================
    const moteCount = 150;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const r1 = ((i * 9301 + 49297) % 233280) / 233280;
      const r2 = ((i * 7919 + 1327) % 233280) / 233280;
      const r3 = ((i * 4243 + 8191) % 233280) / 233280;
      motePositions[i * 3] = (r1 - 0.5) * 28;
      motePositions[i * 3 + 1] = (r2 - 0.5) * 14;
      motePositions[i * 3 + 2] = -20 + r3 * 22;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteTex = createSoftParticleTexture();
    const moteMat = new THREE.PointsMaterial({
      size: 0.15,
      map: moteTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);
    disposables.push(moteGeo, moteTex, moteMat);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    let smoothedScroll = scrollProgressRef.current;
    let lastTime = performance.now();
    let elapsed = 0;
    let frameId = 0;
    let disposed = false;

    const handlePointerMove = (e: PointerEvent) => {
      pointer.targetX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointer.targetY = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      setFallbackActive(true);
    };
    const handleContextRestored = () => {
      setFallbackActive(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 120);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 10);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 90);
        }
      };
      frameId = window.setTimeout(poll, 10);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      elapsed += dt;

      const s = (smoothedScroll = THREE.MathUtils.damp(
        smoothedScroll,
        scrollProgressRef.current,
        5.0,
        dt
      ));
      pointer.x = THREE.MathUtils.damp(pointer.x, pointer.targetX, 3.6, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, pointer.targetY, 3.6, dt);

      // Animate film textures gently along ribbons as scroll playhead moves
      filmTexA.offset.x = s * 0.85 + elapsed * 0.012;
      filmTexB.offset.x = -s * 0.65 - elapsed * 0.009;

      // Reversible scroll-driven lens flight
      lensGroup.position.set(
        2.1 - s * 4.4 + pointer.x * 0.25,
        0.3 + Math.sin(s * Math.PI) * 1.4,
        -7.4 + s * 2.2
      );
      lensGroup.rotation.set(
        0.18 + s * 0.6 + pointer.y * 0.08,
        -0.58 + s * 1.75 + pointer.x * 0.14,
        0.06 + s * 0.22
      );
      irisMesh.rotation.z = elapsed * 0.12 + s * 2.2;

      // Parallax sweeping planet
      planetGroup.position.set(-5.2 + s * 2.4, 2.2 - s * 1.6, -22 + s * 4.0);
      planetMesh.rotation.y = elapsed * 0.02 + s * 0.6;
      haloMesh.rotation.z = elapsed * 0.04;

      // Sweep ribbons gracefully in 3D depth with scroll
      ribbonsGroup.rotation.y = (s - 0.5) * -0.58 + pointer.x * 0.04;
      ribbonsGroup.position.y = Math.sin(s * Math.PI * 1.5) * -0.55;

      // Glide crimson playhead along primary ribbon curve
      const playT = THREE.MathUtils.clamp(0.18 + s * 0.72, 0.05, 0.95);
      curveA.getPointAt(playT, _vec3);
      playheadGroup.position.copy(_vec3);
      playheadGroup.rotation.y = (playT - 0.5) * 0.8;

      // Reversible camera dolly across the editing universe
      const targetCamX = Math.sin(s * Math.PI * 2) * 1.2 + pointer.x * 0.45;
      const targetCamY = 0.5 - s * 0.9 - pointer.y * 0.22;
      const targetCamZ = 11.4 - s * 5.2;
      _vec3.set(targetCamX, targetCamY, targetCamZ);
      camera.position.lerp(_vec3, 1 - Math.exp(-4.8 * dt));
      _target.set(0.3 - s * 0.8, -0.25 - s * 0.35, -6.5);
      camera.lookAt(_target);

      motes.rotation.y = elapsed * 0.015 + s * 0.35;
      rocksMesh.rotation.y = elapsed * 0.008 + s * 0.2;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      for (const item of disposables) {
        item.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion, scrollProgressRef]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#050507]">
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {fallbackActive && (
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 50% at 72% 38%, rgba(229,9,20,0.14) 0%, rgba(16,16,22,0.6) 45%, #050507 100%)',
          }}
        >
          <div className="absolute inset-0 cinema-grain opacity-60" />
        </div>
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(5,5,7,0.08) 0%, rgba(5,5,7,0.52) 72%, rgba(5,5,7,0.88) 100%)',
        }}
      />
    </div>
  );
}
