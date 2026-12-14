import * as THREE from 'three';

export interface TerrainReliefHandle {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  getHeightAt: (wx: number, wz: number) => number;
  getHeightTexture: () => THREE.DataTexture | null;
  setReliefScale: (scale: number) => void;
  setGridVisible: (visible: boolean) => void;
  setGridOffset: (offsetXUnits: number, offsetZUnits: number) => void;
  isVideoMap: () => boolean;
  dispose: () => void;
}

/**
 * Computes a 2-pass box-blurred luminance heightmap from an HTMLImageElement or HTMLVideoElement
 * so 2D battlemaps sculpt into smooth 3D terrain relief rather than spiky noise.
 * Also auto-detects high-contrast B&W / Dyson Logos line-art maps and dampens relief spikes.
 */
function buildSmoothedHeightmap(
  img: CanvasImageSource,
  w: number,
  h: number
): Float32Array | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    const raw = new Float32Array(w * h);
    let lowSatCount = 0;
    let extremeCount = 0;
    const totalPx = w * h;

    for (let i = 0; i < totalPx; i++) {
      const r = px[i * 4];
      const g = px[i * 4 + 1];
      const b = px[i * 4 + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      if (maxC - minC < 18) lowSatCount++;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (lum > 0.85 || lum < 0.15) extremeCount++;
      raw[i] = lum;
    }

    // Detect Dyson Logos / B&W line-art maps (mostly grayscale + high bimodal white/black extremes)
    const isLineArtBw = totalPx > 0 && lowSatCount / totalPx > 0.82 && extremeCount / totalPx > 0.55;
    if (isLineArtBw) {
      for (let i = 0; i < totalPx; i++) {
        // Compress dynamic range around 0.18 so white background and black crosshatching stay nearly flat
        raw[i] = 0.14 + (1.0 - raw[i]) * 0.12;
      }
    }

    let src = raw;
    let dst = new Float32Array(w * h);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let sum = 0;
          let cnt = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = Math.max(0, Math.min(w - 1, x + dx));
              const ny = Math.max(0, Math.min(h - 1, y + dy));
              sum += src[ny * w + nx];
              cnt++;
            }
          }
          dst[y * w + x] = sum / cnt;
        }
      }
      src = dst;
      dst = new Float32Array(w * h);
    }
    return src;
  } catch (err) {
    console.warn('[3D Terrain Relief] Could not read image pixels (CORS?):', err);
    return null;
  }
}

/**
 * Generates a tangent-space Normal Map via Sobel gradient from the smoothed heightmap,
 * giving stone flagstones, steps, and cliff rims crisp directional lighting.
 */
function buildSobelNormalTexture(
  heightData: Float32Array,
  w: number,
  h: number,
  strength = 4.2
): THREE.DataTexture {
  const bytes = new Uint8Array(w * h * 4);
  const sample = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(w - 1, x));
    const cy = Math.max(0, Math.min(h - 1, y));
    return heightData[cy * w + cx];
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;

      let nx = -dx;
      let ny = dy;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * w + x) * 4;
      bytes[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      bytes[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      bytes[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      bytes[idx + 3] = 255;
    }
  }

  const normalTex = new THREE.DataTexture(bytes, w, h, THREE.RGBAFormat);
  normalTex.flipY = true;
  normalTex.wrapS = THREE.ClampToEdgeWrapping;
  normalTex.wrapT = THREE.ClampToEdgeWrapping;
  normalTex.magFilter = THREE.LinearFilter;
  normalTex.minFilter = THREE.LinearMipmapLinearFilter;
  normalTex.generateMipmaps = true;
  normalTex.needsUpdate = true;
  return normalTex;
}

/**
 * Builds a high-resolution subdivided 3D floor mesh from a MistWalker scene mapUrl,
 * applying heightmap displacement, Sobel tangent-space normal mapping,
 * distance-blended PBR micro-detail splatting, and a terrain-conforming 5ft tactical grid.
 */
export function buildTerrainReliefFloor(options: {
  mapUrl: string;
  heightMapUrl?: string;
  worldW: number;
  worldH: number;
  initialReliefScale: number;
  showGrid?: boolean;
  gridOffsetXUnits?: number;
  gridOffsetZUnits?: number;
  maxAnisotropy?: number;
  onReliefReady?: (dims: {
    naturalWidth: number;
    naturalHeight: number;
    image?: HTMLImageElement;
    heightTexture?: THREE.DataTexture | null;
  }) => void;
  onLoadError?: () => void;
}): TerrainReliefHandle {
  const {
    mapUrl,
    heightMapUrl,
    worldW,
    worldH,
    initialReliefScale,
    showGrid = false,
    gridOffsetXUnits = 0,
    gridOffsetZUnits = 0,
    maxAnisotropy = 16,
    onReliefReady,
    onLoadError,
  } = options;

  // Balanced high-resolution subdivision (up to 160x120 = 38K tris) while keeping full 6K/8K color texture + 16x anisotropy
  const segW = Math.min(160, Math.max(64, Math.round(worldW * 4)));
  const segH = Math.min(120, Math.max(48, Math.round(worldH * 4)));
  const geo = new THREE.PlaneGeometry(worldW, worldH, segW, segH);
  geo.rotateX(-Math.PI / 2);

  const uGridVisible = { value: showGrid ? 1.0 : 0.0 };
  const uGridDims = { value: new THREE.Vector2(worldW, worldH) };
  const uGridOffset = { value: new THREE.Vector2(gridOffsetXUnits, gridOffsetZUnits) };
  const uDetailStrength = { value: 0.11 };

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 0.24,
    roughness: 0.78,
    metalness: 0.05,
  });

  // Inject distance-blended PBR micro-detail splatting + terrain-conforming 5ft tactical grid
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGridVisible = uGridVisible;
    shader.uniforms.uGridDims = uGridDims;
    shader.uniforms.uGridOffset = uGridOffset;
    shader.uniforms.uDetailStrength = uDetailStrength;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vTerrainUv;
        varying vec3 vTerrainWorldPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vTerrainUv = uv;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uGridVisible;
        uniform vec2 uGridDims;
        uniform vec2 uGridOffset;
        uniform float uDetailStrength;
        varying vec2 vTerrainUv;
        varying vec3 vTerrainWorldPos;

        float mwHash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float mwNoise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mwHash21(i + vec2(0.0, 0.0)), mwHash21(i + vec2(1.0, 0.0)), u.x),
            mix(mwHash21(i + vec2(0.0, 1.0)), mwHash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Distance-blended procedural micro-detail splatting so zoomed-in stone/wood stays crisp
        float camDist = length(cameraPosition - vTerrainWorldPos);
        float detailFade = 1.0 - smoothstep(5.0, 22.0, camDist);
        if (detailFade > 0.01) {
          vec2 wp = vTerrainWorldPos.xz;
          float nFine = mwNoise2D(wp * 14.0) * 0.6 + mwNoise2D(wp * 31.0) * 0.4;
          float micro = (nFine - 0.5) * 2.0 * uDetailStrength * detailFade;
          diffuseColor.rgb = clamp(diffuseColor.rgb * (1.0 + micro), 0.0, 1.0);
        }`
      )
      .replace(
        '#include <dithering_fragment>',
        `// Terrain-conforming 5ft tactical grid (hugs stairs, daises, and bridges cleanly)
        if (uGridVisible > 0.5) {
          vec2 gridCoord = (vTerrainUv * uGridDims) - uGridOffset;
          vec2 cellFrac = abs(fract(gridCoord - 0.5) - 0.5) / max(fwidth(gridCoord), vec2(0.0005));
          float line = 1.0 - min(min(cellFrac.x, cellFrac.y), 1.0);
          float majorX = abs(fract((gridCoord.x) * 0.2 - 0.5) - 0.5) / max(fwidth(gridCoord.x * 0.2), 0.0005);
          float majorY = abs(fract((gridCoord.y) * 0.2 - 0.5) - 0.5) / max(fwidth(gridCoord.y * 0.2), 0.0005);
          float majorLine = 1.0 - min(min(majorX, majorY), 1.0);
          vec3 minorColor = vec3(0.72, 0.78, 0.88);
          vec3 majorColor = vec3(0.96, 0.68, 0.18);
          float floorLum = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
          float gridVoidMask = smoothstep(0.04, 0.13, floorLum);
          float alphaMinor = line * 0.20 * gridVoidMask;
          float alphaMajor = majorLine * 0.14 * gridVoidMask;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, minorColor, alphaMinor);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, majorColor, alphaMajor);
        }
        #include <dithering_fragment>`
      );
  };
  mat.customProgramCacheKey = () => 'mistwalker-terrain-pbr-grid-v2';

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'terrain-relief-floor';
  mesh.receiveShadow = true;
  mesh.castShadow = false;

  let heightData: Float32Array | null = null;
  let heightW = 0;
  let heightH = 0;
  let currentScale = initialReliefScale;
  let dispTex: THREE.DataTexture | null = null;
  let normalTex: THREE.DataTexture | null = null;
  let colorTex: THREE.Texture | null = null;
  let videoEl: HTMLVideoElement | null = null;
  let disposed = false;

  const isVideoUrl = /\.(mp4|webm|m4v|mov|ogv)(\?|$)/i.test(mapUrl);

  const applyHeightSource = (
    source: CanvasImageSource,
    srcW: number,
    srcH: number,
    colorImg?: HTMLImageElement
  ) => {
    if (disposed || !source || srcW <= 0 || srcH <= 0) return;
    heightW = Math.min(512, srcW);
    heightH = Math.min(512, srcH);
    heightData = buildSmoothedHeightmap(source, heightW, heightH);
    if (heightData) {
      const bytes = new Uint8Array(heightW * heightH * 4);
      for (let i = 0; i < heightData.length; i++) {
        const v = Math.max(0, Math.min(255, Math.round(heightData[i] * 255)));
        bytes[i * 4] = v;
        bytes[i * 4 + 1] = v;
        bytes[i * 4 + 2] = v;
        bytes[i * 4 + 3] = 255;
      }
      dispTex?.dispose();
      dispTex = new THREE.DataTexture(bytes, heightW, heightH, THREE.RGBAFormat);
      dispTex.flipY = true;
      dispTex.magFilter = THREE.LinearFilter;
      dispTex.minFilter = THREE.LinearFilter;
      dispTex.needsUpdate = true;

      normalTex?.dispose();
      normalTex = buildSobelNormalTexture(heightData, heightW, heightH, 4.4);

      mat.displacementMap = dispTex;
      mat.displacementScale = currentScale;
      mat.normalMap = normalTex;
      mat.normalScale.set(1.25, 1.25);
    }
    mat.needsUpdate = true;
    onReliefReady?.({
      naturalWidth: colorImg?.naturalWidth || colorImg?.width || srcW,
      naturalHeight: colorImg?.naturalHeight || colorImg?.height || srcH,
      image: colorImg,
      heightTexture: dispTex,
    });
  };

  if (isVideoUrl && typeof document !== 'undefined') {
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.muted = true;
    vid.defaultMuted = true;
    vid.loop = true;
    vid.autoplay = true;
    vid.playsInline = true;
    vid.setAttribute('muted', '');
    vid.setAttribute('playsinline', '');
    vid.src = mapUrl;
    videoEl = vid;

    const vTex = new THREE.VideoTexture(vid);
    vTex.colorSpace = THREE.SRGBColorSpace;
    vTex.minFilter = THREE.LinearFilter;
    vTex.magFilter = THREE.LinearFilter;
    vTex.anisotropy = maxAnisotropy;
    colorTex = vTex;
    mat.map = vTex;
    mat.emissiveMap = vTex;

    let heightExtracted = false;
    const tryExtractVideoHeight = () => {
      if (disposed || heightExtracted) return;
      const vw = vid.videoWidth || 1920;
      const vh = vid.videoHeight || 1080;
      if (vw > 0 && vh > 0 && vid.readyState >= 2) {
        heightExtracted = true;
        applyHeightSource(vid, vw, vh);
      }
    };

    vid.addEventListener('loadeddata', tryExtractVideoHeight, { once: true });
    vid.addEventListener('canplay', tryExtractVideoHeight, { once: true });
    vid.addEventListener(
      'error',
      (err) => {
        if (disposed) return;
        console.warn('[3D Terrain Relief] Failed to load video map texture:', mapUrl, err);
        mat.color.setHex(0x27272a);
        mat.needsUpdate = true;
        onLoadError?.();
      },
      { once: true }
    );
    vid.load();
    vid.play().catch(() => {
      // Autoplay fallback
    });
  } else {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      mapUrl,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAnisotropy;
        colorTex = tex;
        mat.map = tex;
        mat.emissiveMap = tex;

        const colorImg = tex.image as HTMLImageElement | undefined;
        if (heightMapUrl) {
          const hImg = new Image();
          hImg.crossOrigin = 'anonymous';
          hImg.onload = () => applyHeightSource(hImg, hImg.naturalWidth || hImg.width, hImg.naturalHeight || hImg.height, colorImg);
          hImg.onerror = () => {
            if (colorImg) applyHeightSource(colorImg, colorImg.naturalWidth || colorImg.width, colorImg.naturalHeight || colorImg.height, colorImg);
          };
          hImg.src = heightMapUrl;
        } else if (colorImg) {
          applyHeightSource(colorImg, colorImg.naturalWidth || colorImg.width, colorImg.naturalHeight || colorImg.height, colorImg);
        } else {
          mat.needsUpdate = true;
        }
      },
      undefined,
      (err) => {
        console.warn('[3D Terrain Relief] Failed to load map texture:', mapUrl, err);
        mat.color.setHex(0x27272a);
        mat.needsUpdate = true;
        onLoadError?.();
      }
    );
  }

  const getHeightAt = (wx: number, wz: number): number => {
    if (!heightData || currentScale <= 0 || heightW <= 1 || heightH <= 1) return 0;
    const u = THREE.MathUtils.clamp((wx + worldW / 2) / worldW, 0, 1);
    const v = THREE.MathUtils.clamp((wz + worldH / 2) / worldH, 0, 1);
    const fx = u * (heightW - 1);
    const fy = v * (heightH - 1);
    const x0 = Math.floor(fx);
    const x1 = Math.min(heightW - 1, x0 + 1);
    const y0 = Math.floor(fy);
    const y1 = Math.min(heightH - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const h00 = heightData[y0 * heightW + x0];
    const h10 = heightData[y0 * heightW + x1];
    const h01 = heightData[y1 * heightW + x0];
    const h11 = heightData[y1 * heightW + x1];
    const top = THREE.MathUtils.lerp(h00, h10, tx);
    const bot = THREE.MathUtils.lerp(h01, h11, tx);
    return THREE.MathUtils.lerp(top, bot, ty) * currentScale;
  };

  return {
    mesh,
    material: mat,
    getHeightAt,
    getHeightTexture: () => dispTex,
    setReliefScale: (scale: number) => {
      currentScale = scale;
      mat.displacementScale = scale;
      mat.needsUpdate = true;
    },
    setGridVisible: (visible: boolean) => {
      uGridVisible.value = visible ? 1.0 : 0.0;
    },
    setGridOffset: (offsetXUnits: number, offsetZUnits: number) => {
      uGridOffset.value.set(offsetXUnits, offsetZUnits);
    },
    isVideoMap: () => Boolean(videoEl),
    dispose: () => {
      disposed = true;
      if (videoEl) {
        videoEl.pause();
        videoEl.removeAttribute('src');
        videoEl.load();
        videoEl = null;
      }
      geo.dispose();
      mat.dispose();
      colorTex?.dispose();
      dispTex?.dispose();
      normalTex?.dispose();
    },
  };
}
