import type { ParticleGrid, WindVector } from './snapTransition.logic';

export interface SnapRenderFrame {
  progress: number;
  elapsedSec: number;
  isIgnitionOnly: boolean;
  wind: WindVector;
  krackleEdgeColor: [number, number, number];
  krackleEdgeIntensity: number;
  krackleStepFps: number;
  fallbackColor: [number, number, number];
  hasSnapshot: boolean;
  inkDensity: number;
}

const SHARED_WAVE_GLSL = `
float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.53);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.52;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += amp * valueNoise(p);
    p = rot * p * 2.04 + vec2(17.1, 9.2);
    amp *= 0.5;
  }
  return v;
}

float computeBreakTime(vec2 uv, vec2 windDir, float aspect) {
  vec2 centered = uv - 0.5;
  float proj = dot(centered, windDir);
  float maxProj = 0.5 * (abs(windDir.x) + abs(windDir.y));
  float linearRamp = clamp((proj + maxProj) / max(2.0 * maxProj, 0.001), 0.0, 1.0);

  vec2 noiseCoord = vec2(uv.x * aspect, uv.y) * 5.2;
  float organic = fbm(noiseCoord);
  float fineJitter = valueNoise(noiseCoord * 3.1) * 0.08;

  return clamp(linearRamp * 0.58 + organic * 0.16 + fineJitter - 0.04, 0.0, 0.72);
}
`;

const PASS1_VS = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
void main() {
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}
`;

const PASS1_FS = `#version 300 es
precision highp float;

uniform sampler2D u_snapshot;
uniform vec2 u_resolution;
uniform float u_progress;
uniform float u_time;
uniform float u_isIgnition;
uniform vec2 u_windDir;
uniform vec3 u_krackleEdgeColor;
uniform float u_krackleEdgeIntensity;
uniform float u_krackleStepFps;
uniform vec3 u_fallbackColor;
uniform float u_hasSnapshot;
uniform float u_inkDensity;

out vec4 fragColor;

${SHARED_WAVE_GLSL}

// Snapshots are uploaded unflipped (texImage2D ignores UNPACK_FLIP_Y_WEBGL
// for ImageBitmap), while gl_FragCoord is bottom-up. Flip the sample here so
// the orientation is identical for every source type and browser.
vec2 snapshotUv(vec2 uv) {
  return vec2(uv.x, 1.0 - uv.y);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float krackleLayer(vec2 p, float scale, float stepSeed, float density, float ink) {
  vec2 sp = p * scale;
  vec2 cell = floor(sp);
  vec2 frac = fract(sp);
  float minD = 10.0;

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 neighbor = vec2(float(x), float(y));
      vec2 id = cell + neighbor;
      float h1 = hash21(id + vec2(stepSeed * 3.17, stepSeed * 1.91));
      float h2 = hash21(id * 1.37 + vec2(11.3, stepSeed * 5.41));

      if (h1 < min(density, 1.0)) {
        vec2 offset = vec2(
          hash21(id + vec2(4.2, stepSeed)),
          hash21(id + vec2(stepSeed, 8.7))
        ) * 0.72 + 0.14;
        float radius = mix(0.22, 0.55, h2 * h2) * ink;
        float d = length(neighbor + offset - frac) - radius;
        minD = smin(minD, d, 0.035 * ink);
      }
    }
  }
  return minD;
}

void main() {
  float ink = clamp(u_inkDensity, 0.0, 2.0);
  float inkExtra = clamp(ink - 1.0, 0.0, 1.0);

  vec2 uv = gl_FragCoord.xy / u_resolution;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);

  if (u_isIgnition > 0.5) {
    float edgeProj = dot(uv - 0.5, u_windDir) + 0.5;
    float edgeBand = 1.0 - smoothstep(0.0, 0.14 + 0.05 * inkExtra, edgeProj);
    if (edgeBand < 0.01) discard;

    float stepSeed = floor(u_time * u_krackleStepFps);
    float d1 = krackleLayer(p, 24.0, stepSeed, 0.85 * ink * edgeBand, ink);
    float d2 = krackleLayer(p, 44.0, stepSeed + 19.0, 0.76 * ink * edgeBand, ink);
    float sdf = smin(d1, d2, 0.045 * ink);

    float blackCore = 1.0 - smoothstep(
      -0.09 - 0.05 * inkExtra,
      0.04 + 0.03 * inkExtra,
      sdf
    );
    float rim = (1.0 - smoothstep(0.0, 0.13, max(sdf, 0.0))) * (1.0 - blackCore * 0.88);

    vec3 rimGlow = clamp(u_krackleEdgeColor * (2.6 + 1.4 * u_krackleEdgeIntensity) + vec3(0.01, 0.09, 0.09) * u_krackleEdgeIntensity, 0.0, 1.0);
    vec3 col = mix(rimGlow, vec3(0.008, 0.014, 0.015), blackCore);
    float alpha = clamp(max(blackCore, rim * 0.9) * edgeBand, 0.0, 1.0);
    if (alpha < 0.01) discard;
    fragColor = vec4(col, alpha);
    return;
  }

  float breakT = computeBreakTime(uv, u_windDir, aspect);
  float waveDist = breakT - u_progress;

  vec3 uiCol = (u_hasSnapshot > 0.5) ? texture(u_snapshot, snapshotUv(uv)).rgb : u_fallbackColor;
  float intactMask = smoothstep(-0.018, 0.016, waveDist);

  float tearEdge = exp(-pow(waveDist / 0.024, 2.0)) * step(-0.02, waveDist);
  vec3 brightTeal = clamp(
    u_krackleEdgeColor * (2.55 + 1.35 * u_krackleEdgeIntensity) +
    vec3(0.012, 0.085, 0.082) * u_krackleEdgeIntensity,
    0.0,
    1.0
  );
  uiCol = mix(uiCol, mix(vec3(0.01, 0.02, 0.02), brightTeal, 0.55), tearEdge * 0.65);

  float bandSpread = ((waveDist < 0.0) ? 0.105 : 0.062) * (1.0 + 0.2 * inkExtra);
  float seamMask = exp(-pow(waveDist / bandSpread, 2.0));
  float lifecycleFade = smoothstep(0.0, 0.06, u_progress) * (1.0 - smoothstep(0.68, 0.88, u_progress));
  seamMask *= lifecycleFade;

  vec3 outCol = uiCol;
  float outAlpha = intactMask;

  if (seamMask > 0.06) {
    float stepSeed = floor(u_time * u_krackleStepFps);
    vec2 driftP = p - u_windDir * (u_progress * 0.22);

    float density = clamp(seamMask * 1.15 * ink, 0.0, 0.95);
    float dLarge = krackleLayer(driftP, 20.0, stepSeed, density * 0.82, ink);
    float dMed   = krackleLayer(driftP, 38.0, stepSeed + 13.0, density * 0.90, ink);
    float dFine  = krackleLayer(driftP, 68.0, stepSeed + 31.0, density * 0.78, ink);
    float sdf = smin(dLarge, smin(dMed, dFine, 0.03 * ink), 0.035 * ink);

    float blackInk = 1.0 - smoothstep(
      -0.075 - 0.04 * inkExtra,
      0.03 + 0.02 * inkExtra,
      sdf
    );
    float outerHalo = (1.0 - smoothstep(0.0, 0.145, max(sdf, 0.0))) * (1.0 - blackInk);
    float tightRim  = (1.0 - smoothstep(0.0, 0.062, max(sdf, 0.0))) * (1.0 - blackInk);
    vec3 rimCol = mix(u_krackleEdgeColor, brightTeal, tightRim);

    float krackleAlpha = clamp(blackInk * 0.98 + outerHalo * (0.58 * u_krackleEdgeIntensity), 0.0, 1.0);
    krackleAlpha *= smoothstep(0.06, 0.30, seamMask);

    vec3 krackleCol = mix(rimCol, vec3(0.008, 0.012, 0.013), blackInk);

    float nextAlpha = krackleAlpha + outAlpha * (1.0 - krackleAlpha);
    if (nextAlpha > 0.001) {
      outCol = (krackleCol * krackleAlpha + outCol * outAlpha * (1.0 - krackleAlpha)) / nextAlpha;
    }
    outAlpha = nextAlpha;
  }

  if (outAlpha < 0.005) discard;
  fragColor = vec4(outCol, outAlpha);
}
`;

const PASS2_VS = `#version 300 es
precision highp float;

uniform sampler2D u_snapshot;
uniform vec2 u_resolution;
uniform vec2 u_gridSize;
uniform float u_progress;
uniform vec2 u_windDir;
uniform vec3 u_krackleEdgeColor;
uniform float u_krackleEdgeIntensity;
uniform vec3 u_fallbackColor;
uniform float u_hasSnapshot;
uniform float u_inkDensity;

out vec2 v_localPos;
out vec3 v_color;
out float v_alpha;
out float v_isInkMote;

${SHARED_WAVE_GLSL}

const vec2 QUAD[6] = vec2[6](
  vec2(-1.0, -1.0),
  vec2( 1.0, -1.0),
  vec2( 1.0,  1.0),
  vec2(-1.0, -1.0),
  vec2( 1.0,  1.0),
  vec2(-1.0,  1.0)
);

void main() {
  float ink = clamp(u_inkDensity, 0.0, 2.0);
  int idx = gl_InstanceID;
  int cols = int(u_gridSize.x);
  int col = idx % cols;
  int row = idx / cols;

  vec2 cellUv = (vec2(float(col), float(row)) + 0.5) / u_gridSize;
  float h1 = hash21(vec2(float(col), float(row)) * 1.13);
  float h2 = hash21(vec2(float(col), float(row)) * 2.71 + 19.3);
  float h3 = hash21(vec2(float(col), float(row)) * 4.19 + 7.7);

  vec2 originUv = clamp(cellUv + (vec2(h1, h2) - 0.5) / u_gridSize, 0.001, 0.999);
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  float breakT = computeBreakTime(originUv, u_windDir, aspect);

  float localTime = u_progress - breakT;
  float lifeDuration = mix(0.24, 0.42, h3);

  if (localTime <= 0.0 || localTime >= lifeDuration) {
    gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
    v_alpha = 0.0;
    v_color = vec3(0.0);
    v_localPos = vec2(0.0);
    v_isInkMote = 0.0;
    return;
  }

  float age = clamp(localTime / lifeDuration, 0.0, 1.0);
  vec3 sampled = (u_hasSnapshot > 0.5) ? texture(u_snapshot, vec2(originUv.x, 1.0 - originUv.y)).rgb : u_fallbackColor;

  float inkCut = clamp(0.74 - 0.12 * (ink - 1.0), 0.5, 0.9);
  float inkFlag = step(inkCut, h3);

  vec2 perp = vec2(-u_windDir.y, u_windDir.x);
  float speed = mix(0.14, 0.44, h1 * h1);
  float accel = age * (0.45 + 0.95 * age);

  float curlPhase = dot(originUv, vec2(9.0, 7.0)) + age * 6.5 + h2 * 6.283;
  float lateralDrift = sin(curlPhase) * mix(0.015, 0.065, h2) * age;
  float lift = (h3 - 0.28) * 0.055 * age * age;

  vec2 displacedUv = originUv + u_windDir * (speed * accel) + perp * (lateralDrift + lift);

  float basePx = mix(2.4, 6.2, h2 * h2);
  float sizePx = basePx
    * mix(1.0, 0.18, pow(age, 1.15))
    * mix(1.0, 1.55 * ink, inkFlag);

  float rot = h1 * 6.283 + age * mix(-5.0, 5.0, h3);
  float c = cos(rot);
  float s = sin(rot);
  vec2 corner = QUAD[gl_VertexID];
  vec2 rotatedCorner = vec2(corner.x * c - corner.y * s, corner.x * s + corner.y * c);

  vec2 ndcCenter = displacedUv * 2.0 - 1.0;
  vec2 ndcOffset = (rotatedCorner * sizePx) / (u_resolution * 0.5);

  gl_Position = vec4(ndcCenter + ndcOffset, 0.0, 1.0);
  v_localPos = corner;
  v_isInkMote = inkFlag;

  vec3 brightTeal = clamp(
    u_krackleEdgeColor * (2.6 + 1.2 * u_krackleEdgeIntensity) +
    vec3(0.01, 0.08, 0.08) * u_krackleEdgeIntensity,
    0.0,
    1.0
  );
  float birthSpark = exp(-age * 16.0) * 0.35;
  vec3 dustCol = mix(sampled, brightTeal, birthSpark);
  float luma = dot(dustCol, vec3(0.299, 0.587, 0.114));
  dustCol = mix(dustCol, vec3(luma * 0.92), age * 0.32);

  v_color = mix(dustCol, vec3(0.01, 0.015, 0.016), inkFlag);
  v_alpha = smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(0.35, 1.0, age));
}
`;

const PASS2_FS = `#version 300 es
precision highp float;

uniform vec3 u_krackleEdgeColor;
uniform float u_krackleEdgeIntensity;

in vec2 v_localPos;
in vec3 v_color;
in float v_alpha;
in float v_isInkMote;

out vec4 fragColor;

void main() {
  if (v_alpha < 0.01) discard;
  float r = length(v_localPos);
  if (r > 1.0) discard;

  if (v_isInkMote > 0.5) {
    float core = 1.0 - smoothstep(0.62, 0.78, r);
    float rim = smoothstep(0.60, 0.78, r) * (1.0 - smoothstep(0.82, 1.0, r));
    vec3 brightTeal = clamp(
      u_krackleEdgeColor * (2.6 + 1.3 * u_krackleEdgeIntensity) +
      vec3(0.012, 0.085, 0.082) * u_krackleEdgeIntensity,
      0.0,
      1.0
    );
    vec3 col = mix(brightTeal, vec3(0.008, 0.012, 0.014), core);
    float a = clamp(core + rim * 0.85, 0.0, 1.0) * v_alpha;
    if (a < 0.01) discard;
    fragColor = vec4(col, a);
    return;
  }

  float edge = 1.0 - smoothstep(0.55, 1.0, r);
  fragColor = vec4(v_color, edge * v_alpha);
}
`;

export class SnapDisintegrationRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private pass1Prog: WebGLProgram | null = null;
  private pass2Prog: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private snapshotTex: WebGLTexture | null = null;
  private pass1Uniforms: Record<string, WebGLUniformLocation | null> = {};
  private pass2Uniforms: Record<string, WebGLUniformLocation | null> = {};
  private fallbackSnapshot: ImageBitmap | HTMLCanvasElement | null = null;
  private dpr = 1;
  private lastWidth = -1;
  private lastHeight = -1;
  private speckOffsets: Array<{ dx: number; rad: number }> = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.initWebGL2();
    if (!this.gl) {
      this.ctx2d = canvas.getContext('2d');
    }
    this.speckOffsets = Array.from({ length: 28 }, (_, i) => ({
      dx: (((i * 37) % 40) - 20) * this.dpr,
      rad: (4 + (i % 7) * 2.2) * this.dpr,
    }));
    this.resize();
  }

  /**
   * Resize only when the viewport actually moved. Reallocating the drawing
   * buffer is cheap, but doing it on every transition needlessly clears the
   * canvas mid-charge.
   */
  public resizeIfNeeded(): { width: number; height: number } {
    const dpr = Math.min(window.devicePixelRatio || 1, 1);
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    if (
      width === this.lastWidth &&
      height === this.lastHeight &&
      dpr === this.dpr
    ) {
      return { width, height };
    }
    return this.resize();
  }

  public resize(): { width: number; height: number } {
    // The disintegration is soft and only lives for the transition. Capping
    // the overlay at 1x keeps the fill cost predictable on Retina displays
    // without a visible difference in the particles or crackle.
    this.dpr = Math.min(window.devicePixelRatio || 1, 1);
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);

    this.lastWidth = width;
    this.lastHeight = height;
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;

    if (this.gl) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
    return { width, height };
  }

  public uploadSnapshot(
    source: ImageBitmap | HTMLCanvasElement | null
  ): boolean {
    this.fallbackSnapshot = source;
    if (!this.gl || !this.snapshotTex || !source) {
      return Boolean(source && this.ctx2d);
    }

    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.snapshotTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.bindTexture(gl.TEXTURE_2D, null);
    return true;
  }

  /**
   * Draw one frame of the full sweep path while the overlay is still charging.
   * Drivers can compile the instanced particle pipeline lazily; paying that
   * cost here keeps it out of the first visible sweep frame.
   */
  public warmUp(grid: ParticleGrid): void {
    const frame: SnapRenderFrame = {
      progress: 0.01,
      elapsedSec: 0,
      isIgnitionOnly: false,
      wind: { x: 1, y: 0 },
      krackleEdgeColor: [0.027, 0.216, 0.212],
      krackleEdgeIntensity: 0.78,
      krackleStepFps: 16,
      fallbackColor: [0.02, 0.03, 0.04],
      hasSnapshot: false,
      inkDensity: 1,
    };

    this.render(frame, grid);
    if (this.gl) this.gl.flush();
  }

  public render(frame: SnapRenderFrame, grid: ParticleGrid): void {
    if (this.gl && this.pass1Prog && this.pass2Prog && this.vao) {
      this.renderWebGL2(frame, grid);
    } else if (this.ctx2d) {
      this.renderCanvas2DFallback(frame);
    }
  }

  /** Blank the overlay without tearing down the GL context. */
  public clear(): void {
    if (this.gl) {
      const gl = this.gl;
      gl.bindVertexArray(null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else if (this.ctx2d) {
      this.ctx2d.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  public dispose(): void {
    if (this.gl) {
      if (this.pass1Prog) this.gl.deleteProgram(this.pass1Prog);
      if (this.pass2Prog) this.gl.deleteProgram(this.pass2Prog);
      if (this.snapshotTex) this.gl.deleteTexture(this.snapshotTex);
      if (this.vao) this.gl.deleteVertexArray(this.vao);
      this.gl = null;
    }
    this.pass1Prog = null;
    this.pass2Prog = null;
    this.snapshotTex = null;
    this.vao = null;
    this.ctx2d = null;
    this.fallbackSnapshot = null;
  }

  private initWebGL2(): void {
    try {
      const gl = this.canvas.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
      });
      if (!gl) return;

      const pass1 = this.createProgram(gl, PASS1_VS, PASS1_FS);
      const pass2 = this.createProgram(gl, PASS2_VS, PASS2_FS);
      const vao = gl.createVertexArray();
      const tex = gl.createTexture();

      if (!pass1 || !pass2 || !vao || !tex) {
        if (pass1) gl.deleteProgram(pass1);
        if (pass2) gl.deleteProgram(pass2);
        if (vao) gl.deleteVertexArray(vao);
        if (tex) gl.deleteTexture(tex);
        return;
      }

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      gl.bindTexture(gl.TEXTURE_2D, null);

      const p1Names = [
        'u_snapshot', 'u_resolution', 'u_progress', 'u_time', 'u_isIgnition',
        'u_windDir', 'u_krackleEdgeColor', 'u_krackleEdgeIntensity',
        'u_krackleStepFps', 'u_fallbackColor', 'u_hasSnapshot', 'u_inkDensity',
      ];
      for (const n of p1Names) {
        this.pass1Uniforms[n] = gl.getUniformLocation(pass1, n);
      }

      const p2Names = [
        'u_snapshot', 'u_resolution', 'u_gridSize', 'u_progress', 'u_windDir',
        'u_krackleEdgeColor', 'u_krackleEdgeIntensity', 'u_fallbackColor',
        'u_hasSnapshot', 'u_inkDensity',
      ];
      for (const n of p2Names) {
        this.pass2Uniforms[n] = gl.getUniformLocation(pass2, n);
      }

      this.gl = gl;
      this.pass1Prog = pass1;
      this.pass2Prog = pass2;
      this.vao = vao;
      this.snapshotTex = tex;
    } catch {
      this.gl = null;
    }
  }

  private createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
    const vs = this.compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  private compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  private renderWebGL2(f: SnapRenderFrame, grid: ParticleGrid): void {
    const gl = this.gl!;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.snapshotTex);

    gl.disable(gl.BLEND);
    gl.useProgram(this.pass1Prog);
    gl.uniform1i(this.pass1Uniforms.u_snapshot, 0);
    gl.uniform2f(this.pass1Uniforms.u_resolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.pass1Uniforms.u_progress, f.progress);
    gl.uniform1f(this.pass1Uniforms.u_time, f.elapsedSec);
    gl.uniform1f(this.pass1Uniforms.u_isIgnition, f.isIgnitionOnly ? 1.0 : 0.0);
    gl.uniform2f(this.pass1Uniforms.u_windDir, f.wind.x, f.wind.y);
    gl.uniform3f(this.pass1Uniforms.u_krackleEdgeColor, f.krackleEdgeColor[0], f.krackleEdgeColor[1], f.krackleEdgeColor[2]);
    gl.uniform1f(this.pass1Uniforms.u_krackleEdgeIntensity, f.krackleEdgeIntensity);
    gl.uniform1f(this.pass1Uniforms.u_krackleStepFps, f.krackleStepFps);
    gl.uniform3f(this.pass1Uniforms.u_fallbackColor, f.fallbackColor[0], f.fallbackColor[1], f.fallbackColor[2]);
    gl.uniform1f(this.pass1Uniforms.u_hasSnapshot, f.hasSnapshot ? 1.0 : 0.0);
    gl.uniform1f(this.pass1Uniforms.u_inkDensity, f.inkDensity);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!f.isIgnitionOnly && f.progress > 0.002) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.pass2Prog);
      gl.uniform1i(this.pass2Uniforms.u_snapshot, 0);
      gl.uniform2f(this.pass2Uniforms.u_resolution, this.canvas.width, this.canvas.height);
      gl.uniform2f(this.pass2Uniforms.u_gridSize, grid.cols, grid.rows);
      gl.uniform1f(this.pass2Uniforms.u_progress, f.progress);
      gl.uniform2f(this.pass2Uniforms.u_windDir, f.wind.x, f.wind.y);
      gl.uniform3f(this.pass2Uniforms.u_krackleEdgeColor, f.krackleEdgeColor[0], f.krackleEdgeColor[1], f.krackleEdgeColor[2]);
      gl.uniform1f(this.pass2Uniforms.u_krackleEdgeIntensity, f.krackleEdgeIntensity);
      gl.uniform3f(this.pass2Uniforms.u_fallbackColor, f.fallbackColor[0], f.fallbackColor[1], f.fallbackColor[2]);
      gl.uniform1f(this.pass2Uniforms.u_hasSnapshot, f.hasSnapshot ? 1.0 : 0.0);
      gl.uniform1f(this.pass2Uniforms.u_inkDensity, f.inkDensity);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, grid.total);
    }
  }

  private renderCanvas2DFallback(f: SnapRenderFrame): void {
    const ctx = this.ctx2d!;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (f.isIgnitionOnly) return;

    const cutX = w * Math.min(1, f.progress * 1.25);

    ctx.save();
    ctx.beginPath();
    if (f.wind.x >= 0) {
      ctx.rect(cutX, 0, w - cutX, h);
    } else {
      ctx.rect(0, 0, w - cutX, h);
    }
    ctx.clip();

    if (this.fallbackSnapshot) {
      ctx.drawImage(this.fallbackSnapshot, 0, 0, w, h);
    } else {
      const [r, g, b] = f.fallbackColor.map((v) => Math.round(v * 255));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();

    const edgeX = f.wind.x >= 0 ? cutX : w - cutX;
    const fade = 1 - Math.max(0, (f.progress - 0.72) / 0.28);
    if (fade > 0.02) {
      ctx.save();
      ctx.globalAlpha = fade;
      const inkScale = Math.max(0.4, Math.min(2, f.inkDensity));
      const stepFrame = Math.floor(f.elapsedSec * 16);
      const speckCount = Math.round(
        Math.min(this.speckOffsets.length, this.speckOffsets.length * inkScale)
      );
      for (let i = 0; i < speckCount; i++) {
        const y = ((i * 73.1 + stepFrame * 19) % 100) * 0.01 * h;
        const { dx, rad } = this.speckOffsets[i];
        ctx.beginPath();
        ctx.arc(edgeX + dx, y, rad * Math.min(inkScale, 1.4), 0, Math.PI * 2);
        ctx.fillStyle = '#030506';
        ctx.fill();
        ctx.lineWidth = 1.6 * this.dpr;
        ctx.strokeStyle = '#0f6664';
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
