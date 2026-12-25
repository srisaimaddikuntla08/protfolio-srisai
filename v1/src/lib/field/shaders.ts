export const BG_VS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

export const BG_FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec2 uPointer;
uniform vec3 uBgTop;
uniform vec3 uBgBottom;
uniform vec3 uMoonColor;
uniform vec3 uTint;
uniform float uBurst;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec2(17.1, 3.7);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float aspect = uRes.x / uRes.y;
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  vec3 col = mix(uBgBottom, uBgTop, pow(smoothstep(0.0, 1.0, uv.y), 0.86));

  float band = exp(-pow((uv.y - 0.28) * 3.1, 2.0));
  col += uTint * band * 0.075;

  vec2 mc = vec2(0.70 + uPointer.x * 0.02, 0.66 + uScroll * 0.17 + uPointer.y * 0.014);
  vec2 q = uv - mc;
  q.x *= aspect;
  float md = length(q);
  float R = 0.335;
  float disc = 1.0 - smoothstep(R - 0.0035, R, md);

  vec2 mq = q / R;
  float n1 = fbm(mq * 5.6 + vec2(3.1, 7.7));
  float n2 = fbm(mq * 15.0 + vec2(11.0, 2.0));
  float n3 = fbm(mq * 2.6 + vec2(1.0, 4.0));
  vec3 moonCol = uMoonColor * (0.62 + 0.32 * n1 + 0.15 * n2);
  moonCol *= (0.80 + 0.28 * n3) * 0.9;

  float crater = smoothstep(0.56, 0.72, fbm(mq * 3.4 + vec2(21.0, 5.0)));
  moonCol = mix(moonCol, moonCol * 0.55, crater * 0.62);

  float grainN = vnoise(uv * uRes / 2.2);
  float limb = smoothstep(R * 0.45, R, md);
  moonCol *= mix(1.0, 0.86 + 0.26 * grainN, 0.35 + 0.4 * limb);
  moonCol *= mix(0.60, 1.0, smoothstep(R, R * 0.45, md));

  col = mix(col, moonCol, disc);

  float haloBase = exp(-max(md - R, 0.0) * 11.0);
  float haloNoise = 0.45 + 0.55 * fbm(mq * 9.0 + vec2(uTime * 0.01, 4.0));
  col += uMoonColor * haloBase * haloNoise * 0.26;

  float rings = smoothstep(0.92, 1.0, sin((md * 7.5 - uTime * 0.015) * 6.28318) * 0.5 + 0.5);
  float ringsMask = smoothstep(R * 0.9, R * 1.35, md) * (1.0 - smoothstep(R * 1.6, R * 3.0, md));
  col += uTint * rings * ringsMask * 0.04;

  vec2 ch = abs(q);
  float hLine = smoothstep(0.0022, 0.0008, ch.y) * smoothstep(R * 1.55, R * 1.15, ch.x) * smoothstep(R * 1.0, R * 1.08, ch.x);
  float vLine = smoothstep(0.0022 * aspect, 0.0008 * aspect, ch.x) * smoothstep(R * 1.55, R * 1.15, ch.y) * smoothstep(R * 1.0, R * 1.08, ch.y);
  col += uTint * (hLine + vLine) * 0.18;

  vec2 sp = vec2(uv.x * aspect, uv.y) * 90.0;
  vec2 spi = floor(sp);
  vec2 spf = fract(sp);
  float sh = hash21(spi + vec2(4.7, 9.1));
  float spresent = step(0.992, sh);
  vec2 scenter = vec2(hash21(spi + 1.3), hash21(spi + 7.9)) * 0.72 + 0.14;
  float sdist = length(spf - scenter);
  float star = spresent * smoothstep(0.11, 0.0, sdist);
  float tw = 0.55 + 0.45 * sin(uTime * 1.4 + sh * 42.0);
  float starMask = smoothstep(0.42, 0.66, uv.x) * (1.0 - disc);
  col += vec3(0.85, 0.88, 0.95) * star * (0.24 + 0.4 * tw) * starMask;

  float fogN = fbm(vec2(uv.x * aspect * 2.4 + uTime * 0.035, uv.y * 3.4));
  float fogBand = smoothstep(0.42, 0.0, uv.y) * fogN;
  col = mix(col, col + uTint * 0.07, fogBand);

  float row = floor(uv.y * 46.0);
  float gl = step(0.9, hash21(vec2(row * 0.17, floor(uTime * 9.0))));
  vec3 burstTint = mix(vec3(0.12, 0.03, 0.09), vec3(0.03, 0.07, 0.16), step(0.5, hash21(vec2(row, 3.0))));
  col += burstTint * gl * uBurst * 0.9;

  float vig = smoothstep(1.22, 0.38, length(p));
  col *= mix(0.56, 1.0, vig);

  outColor = vec4(max(col, 0.0), 1.0);
}`;

export const BLOCK_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=3) in mat4 aModel;
layout(location=7) in vec2 aParams;
uniform mat4 uViewProj;
uniform float uBurst;
out vec3 vNormal;
out vec3 vObjNormal;
out vec3 vWorld;
out vec3 vLocal;
out float vSeed;
out float vTone;
float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
void main() {
  vec3 pos = aPos;
  float seed = aParams.x;
  float g = clamp(uBurst, 0.0, 1.0);
  float h1 = hash11(seed * 31.7 + aPos.y * 19.0);
  float h2 = hash11(seed * 17.3 + aPos.x * 13.0 + 5.0);
  float amp = g * (0.035 + 0.18 * h1);
  pos.x += (h2 * 2.0 - 1.0) * amp;
  pos.z += (h1 * 2.0 - 1.0) * amp * 0.55;
  vec4 world = aModel * vec4(pos, 1.0);
  vNormal = normalize(mat3(aModel) * aNormal);
  vObjNormal = aNormal;
  vWorld = world.xyz;
  vLocal = aPos;
  vSeed = seed;
  vTone = aParams.y;
  gl_Position = uViewProj * world;
}`;

export const BLOCK_FS = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vObjNormal;
in vec3 vWorld;
in vec3 vLocal;
in float vSeed;
in float vTone;
uniform vec3 uCamPos;
uniform vec3 uGold;
uniform vec3 uPatina;
uniform vec3 uIce;
uniform vec3 uPink;
uniform vec3 uFog;
uniform float uFogNear;
uniform float uFogFar;
uniform float uTime;
uniform float uBurst;
uniform sampler2D uSurfaceTex;
out vec4 outColor;
float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
void main() {
  vec3 N = normalize(vNormal);
  vec3 on = normalize(vObjNormal);
  vec3 V = normalize(uCamPos - vWorld);
  vec3 L = normalize(vec3(-0.42, 0.82, 0.52));
  vec3 an = abs(on);
  vec2 buv;
  if (an.y > 0.5) buv = vec2(vLocal.x, vLocal.z / 0.74);
  else if (an.x > 0.5) buv = vec2(vLocal.z / 0.74, vLocal.y / 0.38);
  else buv = vec2(vLocal.x, vLocal.y / 0.38);

  float coverFace = step(0.5, an.y);
  float spineFace = step(0.5, an.x) * step(on.x, 0.0);
  float pageFace = clamp(1.0 - coverFace - spineFace, 0.0, 1.0);

  float edge = 0.5 - max(abs(buv.x), abs(buv.y));
  float seam = smoothstep(0.06, 0.022, edge);
  float seamGlow = smoothstep(0.115, 0.0, edge);

  vec2 tuv = 0.04 + (buv + 0.5) * 0.84 + vec2(fract(vSeed * 0.173), fract(vSeed * 0.291)) * 0.12;
  vec4 tex = texture(uSurfaceTex, tuv);
  float paper = tex.r * 2.0 - 1.0;
  float cloth = tex.g * 2.0 - 1.0;
  float foil = tex.b * 2.0 - 1.0;

  float ndl = max(dot(N, L), 0.0);
  float ndv = max(dot(N, V), 0.0);
  float fres = pow(1.0 - ndv, 3.0);
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(N, H), 0.0), 68.0);

  vec3 coverCol;
  if (vTone < 0.5) {
    vec3 ambient = mix(vec3(0.016, 0.019, 0.030), vec3(0.06, 0.072, 0.10), N.y * 0.5 + 0.5);
    coverCol = vec3(0.026, 0.030, 0.044) + ambient;
    coverCol *= 1.0 + cloth * 0.15 + paper * 0.07;
    coverCol = mix(coverCol, coverCol * vec3(0.72, 0.86, 1.08), max(cloth, 0.0) * 0.28);
    coverCol += vec3(0.82, 0.98, 0.34) * ndl * 0.055;
    coverCol += uPatina * fres * 0.18;
    coverCol += uGold * spec * (0.1 + max(foil, 0.0) * 0.06);
  } else if (vTone < 1.5) {
    coverCol = vec3(0.58, 0.44, 0.09) * (0.32 + 0.8 * ndl);
    coverCol *= 0.9 + foil * 0.22 + paper * 0.08;
    coverCol += uIce * spec * 0.16;
    coverCol += uPatina * fres * 0.12;
    float pat = smoothstep(-0.12, 0.58, cloth * 0.75 + paper * 0.45);
    coverCol = mix(coverCol, coverCol * vec3(0.6, 0.74, 1.05), pat * 0.36);
  } else {
    coverCol = vec3(0.78, 0.80, 0.70) * (0.5 + 0.45 * ndl);
    coverCol *= 0.95 + paper * 0.13 + cloth * 0.05;
    coverCol += uPatina * fres * 0.2;
    coverCol += uIce * spec * 0.16;
  }

  vec3 frameCol = vTone < 0.5 ? uGold : (vTone < 1.5 ? uIce : uGold);
  frameCol *= 0.92 + foil * 0.18 + paper * 0.06;

  float spineBand = 0.0;
  if (spineFace > 0.5) {
    float b1 = smoothstep(0.055, 0.02, abs(buv.x - 0.3));
    float b2 = smoothstep(0.055, 0.02, abs(buv.x + 0.3));
    spineBand = clamp(b1 + b2, 0.0, 1.0);
  }
  coverCol = mix(coverCol, frameCol, spineBand * 0.9);
  coverCol = mix(coverCol, frameCol, seam * 0.88);
  coverCol += frameCol * seamGlow * 0.05;

  float pageLines = 0.5 + 0.5 * sin((buv.y + 0.5) * 64.0 + paper * 0.9 + vSeed * 0.5);
  vec3 pageCol = mix(vec3(0.80, 0.76, 0.66), vec3(0.58, 0.53, 0.42), pageLines * 0.34);
  pageCol *= 0.93 + paper * 0.12;
  pageCol *= 0.72 + 0.36 * ndl;

  vec3 col = mix(coverCol, pageCol, pageFace);

  col += vec3(0.32, -0.02, 0.2) * vLocal.z * uBurst * 0.85;
  col += uPatina * (-vLocal.x) * uBurst * 0.32;

  if (uBurst > 0.34) {
    float band = step(0.9, hash11(vSeed * 17.0 + floor(vLocal.x * 26.0) + floor(uTime * 18.0)));
    if (band * smoothstep(0.34, 1.0, uBurst) * step(0.55, hash11(vSeed * 3.0 + 4.0)) > 0.46) discard;
  }

  float dist = distance(uCamPos, vWorld);
  float fog = smoothstep(uFogNear, uFogFar, dist);
  col = mix(col, uFog, fog);

  outColor = vec4(clamp(col, 0.0, 1.6), 1.0);
}`;

export const LINE_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aInfo;
uniform mat4 uViewProj;
uniform float uTime;
uniform float uBurst;
out float vTint;
out float vAlpha;
void main() {
  vec3 p = aPos;
  float ph = aInfo.x;
  float flow = aInfo.y;
  p.x += sin(uTime * 0.42 + ph) * flow;
  p.z += cos(uTime * 0.36 + ph * 1.7) * flow;
  p.y += sin(uTime * 0.3 + ph * 0.7) * flow * 0.65;
  p.x += sin(uTime * 5.5 + ph * 9.0) * 0.025 * uBurst * step(0.55, fract(ph * 2.7));
  gl_Position = uViewProj * vec4(p, 1.0);
  vTint = aInfo.z;
  vAlpha = aInfo.w * (0.82 + 0.18 * sin(uTime * 1.25 + ph * 4.0));
}`;

export const LINE_FS = `#version 300 es
precision highp float;
in float vTint;
in float vAlpha;
uniform vec3 uGold;
uniform vec3 uPatina;
uniform vec3 uIce;
uniform vec3 uPink;
uniform float uLineBoost;
out vec4 outColor;
void main() {
  vec3 col = vTint < 0.5 ? uGold : (vTint < 1.5 ? uPatina : (vTint < 2.5 ? uIce : uPink));
  outColor = vec4(col * (0.76 + 0.24 * vAlpha), vAlpha * uLineBoost * 0.52);
}`;

export const DUST_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec3 aCenter;
layout(location=2) in float aSize;
layout(location=3) in float aAlpha;
layout(location=4) in float aTint;
layout(location=5) in float aSeed;
uniform mat4 uViewProj;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform float uTime;
out vec2 vUv;
out float vTint;
out float vAlpha;
void main() {
  vec3 p = aCenter;
  p.x += sin(uTime * 0.33 + aSeed * 31.0) * 0.22;
  p.y += cos(uTime * 0.27 + aSeed * 17.0) * 0.24;
  p.z += sin(uTime * 0.21 + aSeed * 7.0) * 0.18;
  p += uCamRight * aCorner.x * aSize * 0.5 + uCamUp * aCorner.y * aSize * 0.5;
  gl_Position = uViewProj * vec4(p, 1.0);
  vUv = aCorner;
  vTint = aTint;
  vAlpha = aAlpha * (0.62 + 0.38 * sin(uTime * 1.6 + aSeed * 52.0));
}`;

export const DUST_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in float vTint;
in float vAlpha;
uniform vec3 uGold;
uniform vec3 uPatina;
uniform vec3 uIce;
uniform vec3 uPink;
uniform float uDustBoost;
out vec4 outColor;
void main() {
  float d = length(vUv);
  if (d > 1.0) discard;
  float a = pow(1.0 - d, 2.1);
  vec3 col = vTint < 0.55 ? uGold : (vTint < 0.86 ? uPatina : (vTint < 1.5 ? uIce : uPink));
  outColor = vec4(col, a * vAlpha * uDustBoost);
}`;

export const GLOW_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
layout(location=1) in vec3 aCenter;
layout(location=2) in float aSize;
layout(location=3) in float aAlpha;
layout(location=4) in float aTint;
uniform mat4 uViewProj;
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform float uTime;
uniform float uPulseBoost;
out vec2 vUv;
out float vAlpha;
out float vTint;
void main() {
  vec3 p = aCenter + uCamRight * aCorner.x * aSize + uCamUp * aCorner.y * aSize;
  gl_Position = uViewProj * vec4(p, 1.0);
  vUv = aCorner;
  vAlpha = aAlpha * (0.88 + 0.12 * sin(uTime * 0.8 + aTint * 5.0)) * (1.0 + 0.9 * uPulseBoost);
  vTint = aTint;
}`;

export const GLOW_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in float vAlpha;
in float vTint;
uniform vec3 uGold;
uniform vec3 uPatina;
uniform vec3 uIce;
uniform vec3 uPink;
out vec4 outColor;
void main() {
  float d = length(vUv);
  if (d > 1.0) discard;
  float a = pow(1.0 - d, 2.7);
  vec3 col = vTint < 0.5 ? uGold : (vTint < 1.5 ? uPatina : (vTint < 2.5 ? uIce : uPink));
  outColor = vec4(col, a * vAlpha);
}`;
