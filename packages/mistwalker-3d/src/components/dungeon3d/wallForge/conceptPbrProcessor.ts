import * as THREE from 'three';

export interface TrimBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  trimmed: boolean;
}

/**
 * Pure bounding-box detector for trimming dark charcoal studio backgrounds from
 * pasted Gemini / Nano Banana Pro 3D renders.
 * Scans luminance inward from all 4 borders until hitting non-background masonry pixels.
 */
export function detectDarkBorderBounds(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  lumaThreshold = 30,
  padPx = 4
): TrimBounds {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const a = rgba[idx + 3];
      if (a < 24) continue;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      // Treat pixels brighter than threshold OR carrying noticeable color saturation as foreground
      if (luma > lumaThreshold || sat > 22) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { x: 0, y: 0, width, height, trimmed: false };
  }

  const x = Math.max(0, minX - padPx);
  const y = Math.max(0, minY - padPx);
  const w = Math.min(width - x, maxX - minX + 1 + padPx * 2);
  const h = Math.min(height - y, maxY - minY + 1 + padPx * 2);

  // Guard against overly aggressive crop (< 20% of image)
  if (w < width * 0.2 || h < height * 0.2) {
    return { x: 0, y: 0, width, height, trimmed: false };
  }

  const trimmed = x > 2 || y > 2 || w < width - 4 || h < height - 4;
  return { x, y, width: w, height: h, trimmed };
}

export interface ReliefPbrTextureSet {
  albedoMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  depthMap: THREE.CanvasTexture;
  wasTrimmed: boolean;
}

const pbrSetCache = new Map<string, Promise<ReliefPbrTextureSet>>();

/**
 * Generates an auto-trimmed Albedo + real Sobel Tangent-Space Normal Map + Normalized Depth Map
 * directly from any concept or wall strip URL on an offscreen canvas (0 external API calls!).
 */
export function buildReliefPbrTextureSet(
  imageUrl: string,
  options: { autoTrimBg?: boolean; brightness?: number } = {}
): Promise<ReliefPbrTextureSet> {
  const autoTrimBg = options.autoTrimBg !== false;
  const brightness = options.brightness ?? 1.0;
  const cacheKey = `${imageUrl.split('?')[0]}|trim=${autoTrimBg ? 1 : 0}|b=${brightness.toFixed(2)}`;

  const existing = pbrSetCache.get(cacheKey);
  if (existing) return existing;

  const promise = new Promise<ReliefPbrTextureSet>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const srcW = Math.min(1024, img.naturalWidth || img.width || 512);
        const srcH = Math.min(1024, img.naturalHeight || img.height || 512);

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = srcW;
        srcCanvas.height = srcH;
        const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!srcCtx) throw new Error('2D context unavailable');
        srcCtx.drawImage(img, 0, 0, srcW, srcH);

        const srcData = srcCtx.getImageData(0, 0, srcW, srcH);
        const bounds = autoTrimBg
          ? detectDarkBorderBounds(srcData.data, srcW, srcH, 30, 4)
          : { x: 0, y: 0, width: srcW, height: srcH, trimmed: false };

        const outW = Math.min(768, Math.max(128, bounds.width));
        const outH = Math.min(768, Math.max(128, bounds.height));

        // 1. Albedo canvas (trimmed + brightness adjusted)
        const albedoCanvas = document.createElement('canvas');
        albedoCanvas.width = outW;
        albedoCanvas.height = outH;
        const aCtx = albedoCanvas.getContext('2d', { willReadFrequently: true })!;
        aCtx.drawImage(srcCanvas, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, outW, outH);

        const aImg = aCtx.getImageData(0, 0, outW, outH);
        const px = aImg.data;
        const luma = new Float32Array(outW * outH);
        let minL = 255;
        let maxL = 0;

        for (let i = 0; i < outW * outH; i++) {
          const idx = i * 4;
          if (brightness !== 1.0) {
            px[idx] = Math.min(255, Math.max(0, Math.round(px[idx] * brightness)));
            px[idx + 1] = Math.min(255, Math.max(0, Math.round(px[idx + 1] * brightness)));
            px[idx + 2] = Math.min(255, Math.max(0, Math.round(px[idx + 2] * brightness)));
          }
          const l = 0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2];
          luma[i] = l;
          if (l < minL) minL = l;
          if (l > maxL) maxL = l;
        }
        if (brightness !== 1.0) {
          aCtx.putImageData(aImg, 0, 0);
        }

        // 2. Normalized Depth / Displacement map
        const depthCanvas = document.createElement('canvas');
        depthCanvas.width = outW;
        depthCanvas.height = outH;
        const dCtx = depthCanvas.getContext('2d')!;
        const dImg = dCtx.createImageData(outW, outH);
        const span = Math.max(1, maxL - minL);
        const normHeight = new Float32Array(outW * outH);

        for (let i = 0; i < outW * outH; i++) {
          const hVal = (luma[i] - minL) / span;
          normHeight[i] = hVal;
          const v = Math.round(hVal * 255);
          const idx = i * 4;
          dImg.data[idx] = v;
          dImg.data[idx + 1] = v;
          dImg.data[idx + 2] = v;
          dImg.data[idx + 3] = 255;
        }
        dCtx.putImageData(dImg, 0, 0);

        // 3. Sobel Tangent-Space Normal Map
        const normalCanvas = document.createElement('canvas');
        normalCanvas.width = outW;
        normalCanvas.height = outH;
        const nCtx = normalCanvas.getContext('2d')!;
        const nImg = nCtx.createImageData(outW, outH);
        const strength = 2.6;

        const sampleH = (x: number, y: number) => {
          const cx = Math.max(0, Math.min(outW - 1, x));
          const cy = Math.max(0, Math.min(outH - 1, y));
          return normHeight[cy * outW + cx];
        };

        for (let y = 0; y < outH; y++) {
          for (let x = 0; x < outW; x++) {
            const tl = sampleH(x - 1, y - 1);
            const t = sampleH(x, y - 1);
            const tr = sampleH(x + 1, y - 1);
            const l = sampleH(x - 1, y);
            const r = sampleH(x + 1, y);
            const bl = sampleH(x - 1, y + 1);
            const b = sampleH(x, y + 1);
            const br = sampleH(x + 1, y + 1);

            const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
            const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

            let nx = -dx * strength;
            let ny = -dy * strength;
            let nz = 1.0;
            const invLen = 1 / Math.hypot(nx, ny, nz);
            nx *= invLen;
            ny *= invLen;
            nz *= invLen;

            const idx = (y * outW + x) * 4;
            nImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
            nImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
            nImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
            nImg.data[idx + 3] = 255;
          }
        }
        nCtx.putImageData(nImg, 0, 0);

        const configure = (tex: THREE.CanvasTexture, isSRGB: boolean) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
          return tex;
        };

        resolve({
          albedoMap: configure(new THREE.CanvasTexture(albedoCanvas), true),
          normalMap: configure(new THREE.CanvasTexture(normalCanvas), false),
          depthMap: configure(new THREE.CanvasTexture(depthCanvas), false),
          wasTrimmed: bounds.trimmed,
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = (err) => {
      pbrSetCache.delete(cacheKey);
      reject(err);
    };
    img.src = imageUrl;
  });

  pbrSetCache.set(cacheKey, promise);
  return promise;
}
