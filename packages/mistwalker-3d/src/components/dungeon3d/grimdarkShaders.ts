import * as THREE from 'three';

export interface GrimdarkSurfaceOptions {
  mode: 'wall' | 'floor';
  /** Optional grayscale height/displacement texture for Parallax Occlusion Mapping */
  heightMap?: THREE.Texture | null;
  /** POM depth scale (default 0.022 for walls, 0.018 for floors) */
  pomScale?: number;
  /** Rising damp height from y=0 on walls (world units, default 0.58) */
  dampHeight?: number;
  /** Macro world-space grime/anti-tiling variation strength (0..1, default 0.34) */
  grimeStrength?: number;
  /** Floor wet puddle intensity (0..1, default 0.42 on floors, 0 on walls) */
  puddleStrength?: number;
}

const NOISE_GLSL = /* glsl */ `
float mwHash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float mwNoise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = mwHash21(i);
  float b = mwHash21(i + vec2(1.0, 0.0));
  float c = mwHash21(i + vec2(0.0, 1.0));
  float d = mwHash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float mwFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += a * mwNoise2D(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}
`;

/**
 * Injects world-space grimdark weathering into a MeshStandardMaterial:
 * - Anti-tiling world-space macro grime & soot breakup
 * - Rising damp & dark floor-seam staining on walls
 * - Subtle reflective wet puddles on dungeon floors
 * - Lightweight 5-step Parallax Occlusion Mapping (POM) when a heightMap is supplied
 */
export function applyGrimdarkSurfaceShader(
  mat: THREE.MeshStandardMaterial,
  options: GrimdarkSurfaceOptions
): void {
  const {
    mode,
    heightMap = null,
    pomScale = mode === 'wall' ? 0.022 : 0.018,
    dampHeight = 0.58,
    grimeStrength = 0.16,
    puddleStrength = mode === 'floor' ? 0.35 : 0.0,
  } = options;

  const usePom = Boolean(heightMap);
  const cacheKey = `mw_grimdark_${mode}_${usePom ? 'pom' : 'nopom'}`;

  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMwDampHeight = { value: dampHeight };
    shader.uniforms.uMwGrimeStrength = { value: grimeStrength };
    shader.uniforms.uMwPuddleStrength = { value: puddleStrength };
    shader.uniforms.uMwPomScale = { value: pomScale };
    if (heightMap) {
      shader.uniforms.uMwHeightMap = { value: heightMap };
    }

    // Vertex: pass world position & world normal
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMwWorldPos;
varying vec3 vMwWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 mwWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  mwWp = instanceMatrix * mwWp;
#endif
mwWp = modelMatrix * mwWp;
vMwWorldPos = mwWp.xyz;
vMwWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`
      );

    // Fragment: uniforms + noise + optional POM helper
    const fragHeader = `
#include <common>
varying vec3 vMwWorldPos;
varying vec3 vMwWorldNormal;
uniform float uMwDampHeight;
uniform float uMwGrimeStrength;
uniform float uMwPuddleStrength;
uniform float uMwPomScale;
${usePom ? 'uniform sampler2D uMwHeightMap;' : ''}
${NOISE_GLSL}
${
  usePom
    ? /* glsl */ `
vec2 mwApplyPOM(vec2 uv, vec3 viewDirWorld, vec3 normalWorld) {
  vec3 dp1 = dFdx(vMwWorldPos);
  vec3 dp2 = dFdy(vMwWorldPos);
  vec2 duv1 = dFdx(uv);
  vec2 duv2 = dFdy(uv);
  vec3 dp2perp = cross(dp2, normalWorld);
  vec3 dp1perp = cross(normalWorld, dp1);
  vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
  vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;
  float invmax = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-6);
  mat3 TBN = mat3(T * invmax, B * invmax, normalWorld);
  vec3 vTan = normalize(transpose(TBN) * viewDirWorld);

  float numLayers = 5.0;
  float layerDepth = 1.0 / numLayers;
  float currentLayerDepth = 0.0;
  vec2 P = (vTan.xy / max(abs(vTan.z), 0.35)) * uMwPomScale;
  vec2 deltaUv = P / numLayers;

  vec2 curUv = uv;
  float curH = 1.0 - texture2D(uMwHeightMap, curUv).r;
  for (int i = 0; i < 5; i++) {
    if (currentLayerDepth >= curH) break;
    curUv -= deltaUv;
    curH = 1.0 - texture2D(uMwHeightMap, curUv).r;
    currentLayerDepth += layerDepth;
  }
  vec2 prevUv = curUv + deltaUv;
  float afterD = curH - currentLayerDepth;
  float beforeD = (1.0 - texture2D(uMwHeightMap, prevUv).r) - currentLayerDepth + layerDepth;
  float w = clamp(afterD / (afterD - beforeD + 1e-5), 0.0, 1.0);
  return mix(curUv, prevUv, w);
}
`
    : ''
}
`;

    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', fragHeader);

    // Optional POM UV offset right before map sampling
    if (usePom) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `vec2 mwPomDelta = vec2(0.0);
#ifdef USE_MAP
  {
    vec3 mwVDir = normalize(cameraPosition - vMwWorldPos);
    vec2 mwPomUv = mwApplyPOM(vMapUv, mwVDir, normalize(vMwWorldNormal));
    mwPomDelta = mwPomUv - vMapUv;
    vec4 sampledDiffuseColor = texture2D( map, mwPomUv );
    diffuseColor *= sampledDiffuseColor;
  }
#endif`
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 mapN = texture2D( normalMap, vNormalMapUv + mwPomDelta ).xyz * 2.0 - 1.0;
  mapN.xy *= normalScale;
  normal = normalize( tbn * mapN );
#elif defined( USE_NORMALMAP_OBJECTSPACE )
  normal = texture2D( normalMap, vNormalMapUv + mwPomDelta ).xyz * 2.0 - 1.0;
  normal = normalize( normalMatrix * normal );
#elif defined( USE_BUMPMAP )
  normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`
      );
    }

    // World-space grime + rising damp + floor puddles on albedo
    const albedoWeathering =
      mode === 'wall'
        ? /* glsl */ `
#include <color_fragment>
{
  // World-space macro breakup (eliminates wall tiling)
  vec2 mwMacroCoord = vec2(vMwWorldPos.x + vMwWorldPos.z, vMwWorldPos.y * 1.15) * 0.42;
  float mwMacro = mwFbm(mwMacroCoord);
  float mwGrime = mix(1.0 - uMwGrimeStrength, 1.0 + uMwGrimeStrength * 0.22, mwMacro);

  // Rising damp & soot near the dungeon floor (y = 0 .. uMwDampHeight)
  float mwDampNoise = mwNoise2D(vMwWorldPos.xz * 1.7) * 0.24;
  float mwDampMask = 1.0 - smoothstep(0.0, max(0.08, uMwDampHeight + mwDampNoise), vMwWorldPos.y);
  float mwCreviceDark = mix(1.0, 0.84, mwDampMask);

  // Subtle grime darkening along upper masonry ledge
  float mwTopWear = smoothstep(1.45, 1.95, vMwWorldPos.y) * 0.05;

  diffuseColor.rgb *= mwGrime * mwCreviceDark * (1.0 - mwTopWear);
  // Cool moss/damp undertone in darkest damp patches
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.92, 0.96, 0.93), mwDampMask * 0.25);
}
`
        : /* glsl */ `
#include <color_fragment>
{
  // World-space macro variation across large floor expanses
  float mwMacro = mwFbm(vMwWorldPos.xz * 0.32);
  float mwDetail = mwNoise2D(vMwWorldPos.xz * 2.1);
  float mwGrime = mix(1.0 - uMwGrimeStrength, 1.0 + uMwGrimeStrength * 0.2, mwMacro * 0.75 + mwDetail * 0.25);

  // Damp/puddle patches darken stone slightly before specular sheen
  float mwPuddleN = mwFbm(vMwWorldPos.xz * 0.52 + vec2(9.2, 4.7));
  float mwPuddle = smoothstep(0.62, 0.78, mwPuddleN) * uMwPuddleStrength;

  diffuseColor.rgb *= mwGrime * mix(1.0, 0.86, mwPuddle);
}
`;

    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', albedoWeathering);

    // Roughness modulation (wet wall bases & glossy dungeon puddles)
    const roughnessWeathering =
      mode === 'wall'
        ? /* glsl */ `
#include <roughnessmap_fragment>
{
  float mwDampNoiseR = mwNoise2D(vMwWorldPos.xz * 1.7) * 0.24;
  float mwDampMaskR = 1.0 - smoothstep(0.0, max(0.08, uMwDampHeight + mwDampNoiseR), vMwWorldPos.y);
  roughnessFactor = clamp(roughnessFactor * mix(1.0, 0.48, mwDampMaskR), 0.14, 1.0);
}
`
        : /* glsl */ `
#include <roughnessmap_fragment>
{
  float mwPuddleNR = mwFbm(vMwWorldPos.xz * 0.52 + vec2(9.2, 4.7));
  float mwPuddleR = smoothstep(0.62, 0.78, mwPuddleNR) * uMwPuddleStrength;
  roughnessFactor = mix(roughnessFactor, 0.13, mwPuddleR);
}
`;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      roughnessWeathering
    );
  };

  mat.needsUpdate = true;
}

export interface MiniWashOptions {
  /** Dark ink wash in crevices & undersides (0..1, default 0.48) */
  washStrength?: number;
  /** Crisp drybrush edge highlight on upper ridges (0..1, default 0.34) */
  drybrushStrength?: number;
  /** Subtle fine pewter/resin micro-grain (0..1, default 0.08) */
  grainStrength?: number;
}

/**
 * Applies a real-time "Nuln Oil Wash + Drybrush" tabletop miniature shader to
 * unpainted STL sculpts so they read like hand-inked dark-fantasy pewter/resin
 * miniatures instead of smooth plastic.
 */
export function applyMiniWashDrybrushShader(
  mat: THREE.MeshStandardMaterial,
  options: MiniWashOptions = {}
): void {
  const {
    washStrength = 0.48,
    drybrushStrength = 0.34,
    grainStrength = 0.08,
  } = options;

  mat.customProgramCacheKey = () => 'mw_mini_wash_drybrush_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMwWash = { value: washStrength };
    shader.uniforms.uMwDrybrush = { value: drybrushStrength };
    shader.uniforms.uMwGrain = { value: grainStrength };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMwMiniObjPos;
varying vec3 vMwMiniWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vMwMiniObjPos = position;
vMwMiniWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMwMiniObjPos;
varying vec3 vMwMiniWorldNormal;
uniform float uMwWash;
uniform float uMwDrybrush;
uniform float uMwGrain;
${NOISE_GLSL}`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec3 mwN = normalize(vMwMiniWorldNormal);
  // Approximate surface curvature via screen-space normal derivatives (catches sculpted folds & edges!)
  float mwCurvature = length(fwidth(mwN));
  float mwEdgeMask = smoothstep(0.12, 0.58, mwCurvature);
  float mwUpFacing = clamp(mwN.y * 0.5 + 0.5, 0.0, 1.0);

  // Dark Nuln-Oil ink wash in undersides & recessed folds
  float mwWashFactor = mix(1.0 - uMwWash, 1.0, pow(mwUpFacing, 0.72));
  diffuseColor.rgb *= mwWashFactor;

  // Fine resin/pewter micro-grain so flat areas don't look like smooth plastic
  float mwGrainN = mwNoise2D(vMwMiniObjPos.xy * 38.0 + vMwMiniObjPos.z * 27.0);
  diffuseColor.rgb *= mix(1.0 - uMwGrain, 1.0 + uMwGrain, mwGrainN);

  // Subtle warm bone/pewter drybrush highlight along raised upward-facing ridges
  float mwDry = mwEdgeMask * smoothstep(0.32, 0.88, mwUpFacing) * uMwDrybrush;
  diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb * 1.48 + vec3(0.08, 0.075, 0.065), vec3(1.0)), mwDry);
}`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
{
  vec3 mwNR = normalize(vMwMiniWorldNormal);
  float mwCurvR = smoothstep(0.14, 0.55, length(fwidth(mwNR)));
  // Raised drybrushed edges catch slightly sharper specular highlights
  roughnessFactor = clamp(roughnessFactor - mwCurvR * 0.16, 0.22, 0.96);
}`
      );
  };

  mat.needsUpdate = true;
}
