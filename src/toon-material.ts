/**
 * toon-material.ts - 3-step toon cel shading, sunward golden rim light (#FFD9A0),
 * inverted-hull outline, ground blob shadow, and cricket props (cap & bat).
 */

import * as THREE from 'three';
import { CONFIG } from './config.ts';

let sharedGradientMap: THREE.DataTexture | null = null;
let sharedBlobShadowTexture: THREE.CanvasTexture | null = null;
let sharedOutlineMaterial: THREE.MeshBasicMaterial | null = null;
const toonMaterialCache = new Map<string, THREE.MeshToonMaterial>();

export interface ToonMaterialOptions {
  transparent?: boolean;
  alphaTest?: number;
  unique?: boolean;
}

export function getSharedGradientMap(): THREE.DataTexture {
  if (!sharedGradientMap) {
    const data = new Uint8Array([
      42, 31, 45, 255,    // Dark-warm shadow band (#2A1F2D)
      175, 168, 160, 255, // Mid band
      255, 250, 245, 255, // Lit highlight
    ]);
    sharedGradientMap = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    sharedGradientMap.minFilter = THREE.NearestFilter;
    sharedGradientMap.magFilter = THREE.NearestFilter;
    sharedGradientMap.needsUpdate = true;
  }
  return sharedGradientMap;
}

export function createToonMaterial(
  color: string | number,
  map?: THREE.Texture | null,
  options?: ToonMaterialOptions
): THREE.MeshToonMaterial {
  const transparent = !!options?.transparent;
  const alphaTest = options?.alphaTest ?? 0;
  const col = new THREE.Color(color);
  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);
  hsl.s = Math.max(0, hsl.s * 0.75);
  hsl.l = Math.max(0, hsl.l * 0.85);
  col.setHSL(hsl.h, hsl.s, hsl.l);
  col.lerp(col.clone().multiply(new THREE.Color('#F7A35C')), 0.10);

  const cacheKey = `${map ? 'ffffff' : col.getHexString()}_${map?.uuid ?? 'nomap'}_${transparent ? 1 : 0}_${alphaTest}`;
  if (!options?.unique) {
    const cached = toonMaterialCache.get(cacheKey);
    if (cached) return cached;
  }

  const mat = new THREE.MeshToonMaterial({
    color: map ? 0xffffff : col,
    map: map ?? null,
    gradientMap: getSharedGradientMap(),
    transparent,
    alphaTest,
  });
  mat.customProgramCacheKey = () => 'gully-toon-v1';

  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
      #include <dithering_fragment>
      // Hand-drawn flat cel shading with soft matte fabric finish (zero gloss)
      vec3 geomNormal = normalize(vNormal);
      vec3 fixedLightDir = normalize(vec3(-0.7, 0.4, 0.6));
      float NdotL = dot(geomNormal, fixedLightDir);

      vec3 shadowTint = vec3(42.0 / 255.0, 31.0 / 255.0, 45.0 / 255.0); // #2A1F2D
      vec3 baseCol = gl_FragColor.rgb;

      // Soft natural cel shading without plastic glossiness
      vec3 shadowBand = mix(baseCol * 0.72, shadowTint, 0.16);
      vec3 litBand = baseCol * 1.02;

      float stepLit = smoothstep(-0.02, 0.08, NdotL);
      vec3 toonShading = mix(shadowBand, litBand, stepLit);

      // Subtle, gentle ambient rim wrap along silhouette edges
      vec3 viewDir = normalize(vViewPosition);
      float NdotV = clamp(1.0 - max(dot(geomNormal, viewDir), 0.0), 0.0, 1.0);
      float fresnel = pow(NdotV, 3.5);
      float sunEdge = max(dot(geomNormal, fixedLightDir), 0.0);
      float rim = fresnel * (sunEdge * 0.6 + 0.4) * 0.14;
      vec3 rimCol = vec3(1.0, 0.94, 0.84); // Soft warm ambient bounce

      gl_FragColor.rgb = toonShading + rimCol * rim;
      `
    );
  };
  if (!options?.unique) toonMaterialCache.set(cacheKey, mat);
  return mat;
}

export function createOutlineMaterial(): THREE.MeshBasicMaterial {
  if (sharedOutlineMaterial) return sharedOutlineMaterial;
  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x1E1E24,
    side: THREE.BackSide,
  });
  outlineMat.customProgramCacheKey = () => 'gully-outline-v1';
  outlineMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      #if defined( USE_SKINNING )
        vec3 nNorm = length( objectNormal ) > 0.0 ? normalize( objectNormal ) : vec3(0.0, 1.0, 0.0);
        transformed += nNorm * 1.3;
      #else
        vec3 nNorm = length( normal ) > 0.0 ? normalize( normal ) : vec3(0.0, 1.0, 0.0);
        transformed += nNorm * 1.3;
      #endif
      #include <project_vertex>
      `
    );
  };
  sharedOutlineMaterial = outlineMat;
  return outlineMat;
}

export function attachInvertedHullOutline(mesh: THREE.Mesh): THREE.Mesh | null {
  if (!CONFIG.outline3D) return null;
  const outlineMat = createOutlineMaterial();
  let outlineMesh: THREE.Mesh;

  if (mesh instanceof THREE.SkinnedMesh) {
    const skinnedOutline = new THREE.SkinnedMesh(mesh.geometry, outlineMat);
    skinnedOutline.bind(mesh.skeleton, mesh.bindMatrix);
    outlineMesh = skinnedOutline;
  } else {
    outlineMesh = new THREE.Mesh(mesh.geometry, outlineMat);
  }

  outlineMesh.userData.isOutline = true;
  outlineMesh.renderOrder = -1;
  outlineMesh.castShadow = false;
  outlineMesh.receiveShadow = false;
  mesh.add(outlineMesh);
  return outlineMesh;
}

export function createBlobShadowMesh(): THREE.Mesh {
  if (!sharedBlobShadowTexture) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 60);
    grad.addColorStop(0.0, 'rgba(0, 0, 0, 1.0)');
    grad.addColorStop(0.35, 'rgba(0, 0, 0, 0.75)');
    grad.addColorStop(0.70, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    sharedBlobShadowTexture = new THREE.CanvasTexture(c);
  }
  const geo = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.MeshBasicMaterial({
    map: sharedBlobShadowTexture,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  // Stretched away from sun (sun is on left, so stretch extends rightwards along +X)
  mesh.scale.set(78, 26, 1);
  mesh.position.set(18, 0.2, 2);
  return mesh;
}

export function createCapProp(color: string | number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'capProp';
  const capMat = createToonMaterial(color);

  // Half-sphere cap dome
  const domeGeo = new THREE.SphereGeometry(10.5, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const dome = new THREE.Mesh(domeGeo, capMat);
  group.add(dome);

  // Visor bill extending forward
  const visorGeo = new THREE.CylinderGeometry(11, 12, 1.5, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
  const visor = new THREE.Mesh(visorGeo, capMat);
  visor.position.set(0, 0.5, 3);
  visor.rotation.x = 0.15;
  group.add(visor);

  group.scale.set(0.9, 0.9, 0.9);
  group.position.set(0, 16, 1);
  return group;
}

export function createBatProp(): THREE.Group {
  const batGroup = new THREE.Group();
  batGroup.name = 'batProp';
  const bladeMat = createToonMaterial('#F3E4C8'); // Prime English Willow
  const handleMat = createToonMaterial('#222228'); // Sleek rubber grip
  const stickerMat = createToonMaterial('#D62828', null, { unique: true }); // Customizable sticker tint

  // Handle (slender rubber grip cylinder passing comfortably through both hands)
  const handleGeo = new THREE.CylinderGeometry(1.85, 1.85, 40, 14);
  const handle = new THREE.Mesh(handleGeo, handleMat);
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0, 0, -14);
  batGroup.add(handle);

  // Top knob of handle
  const knobGeo = new THREE.SphereGeometry(2.1, 10, 8);
  const knob = new THREE.Mesh(knobGeo, handleMat);
  knob.position.set(0, 0, -34);
  batGroup.add(knob);

  // Bat shoulders (smooth taper from handle to blade)
  const shoulderGeo = new THREE.BoxGeometry(10.5, 4.6, 8.0);
  const shoulder = new THREE.Mesh(shoulderGeo, bladeMat);
  shoulder.position.set(0, 0, 8);
  batGroup.add(shoulder);

  // Top brand sticker
  const brandGeo = new THREE.BoxGeometry(13.8, 5.0, 24.0);
  const brandPlate = new THREE.Mesh(brandGeo, stickerMat);
  brandPlate.name = 'batSticker';
  brandPlate.position.set(0, 0, 24);
  batGroup.add(brandPlate);

  // Authentic willow blade with front face and edges
  const bladeGeo = new THREE.BoxGeometry(13.5, 4.8, 52.0);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.position.set(0, 0, 36);
  batGroup.add(blade);

  return batGroup;
}

export function disposeSharedToonResources(): void {
  sharedGradientMap?.dispose(); sharedGradientMap = null;
  sharedBlobShadowTexture?.dispose(); sharedBlobShadowTexture = null;
  sharedOutlineMaterial?.dispose(); sharedOutlineMaterial = null;
  toonMaterialCache.forEach((mat) => mat.dispose());
  toonMaterialCache.clear();
}


