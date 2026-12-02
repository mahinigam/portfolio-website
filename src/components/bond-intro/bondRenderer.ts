export interface BondRenderState {
  time: number;
  dotProgress: number;
  dotOpacity: number;
  dotProgress2: number;
  dotOpacity2: number;
  barrelCenterX: number;
  barrelCenterY: number;
  apertureRadius: number;
  barrelOpacity: number;
  barrelTwist: number;
  centerReveal: number;
  glint: number;
  reticleAlpha: number;
  reticleLock: number;
  masterAlpha: number;
  accentColor: [number, number, number];
  centerBgColor: [number, number, number];
  grainIntensity: number;
}

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;
const vec2 POSITIONS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
void applyDotPass(
  vec2 pw,
  float halfW,
  float aa,
  float progress,
  float opacity,
  inout vec3 outColor,
  inout float outAlpha
) {
  if (progress < 0.0 || opacity <= 0.001) return;
  float spanStart = -halfW * 0.70;
  float spanEnd = halfW * 0.50;
  float dotRadius = 0.068;

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float trigger = fi * 0.20;
    float localAge = progress - trigger;

    if (localAge >= 0.0) {
      float xPos = mix(spanStart, spanEnd, fi / 4.0);
      float pop = smoothstep(0.0, 0.045, localAge);
      float trailFade = (i < 4) ? exp(-max(localAge - 0.14, 0.0) * 5.2) : 1.0;
      float dotVis = pop * trailFade * opacity;

      if (dotVis > 0.002) {
        float dr = length(pw - vec2(xPos, 0.0));
        float circle = 1.0 - smoothstep(dotRadius - aa * 1.4, dotRadius + aa * 1.4, dr);
        float halation = exp(-dr * 15.0) * 0.16;

        vec3 ivory = vec3(0.96, 0.96, 0.96);
        outColor = mix(outColor, ivory, clamp(circle * dotVis, 0.0, 1.0));
        outColor += ivory * halation * dotVis;
        outAlpha = max(outAlpha, circle * dotVis);
      }
    }
  }
}

void main() {
  gl_Position = vec4(POSITIONS[gl_VertexID], 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_dotProgress;
uniform float u_dotOpacity;
uniform float u_dotProgress2;
uniform float u_dotOpacity2;
uniform vec2 u_barrelCenter;
uniform float u_apertureRadius;
uniform float u_barrelOpacity;
uniform float u_barrelTwist;
uniform float u_centerReveal;
uniform float u_glint;
uniform float u_reticleAlpha;
uniform float u_reticleLock;
uniform float u_masterAlpha;
uniform vec3 u_accentColor;
uniform vec3 u_centerBgColor;
uniform float u_grainIntensity;

out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void applyDotPass(
  vec2 pw,
  float halfW,
  float aa,
  float progress,
  float opacity,
  inout vec3 outColor,
  inout float outAlpha
) {
  if (progress < 0.0 || opacity <= 0.001) return;
  float spanStart = -halfW * 0.70;
  float spanEnd = halfW * 0.50;
  float dotRadius = 0.068;

  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float trigger = fi * 0.20;
    float localAge = progress - trigger;

    if (localAge >= 0.0) {
      float xPos = mix(spanStart, spanEnd, fi / 4.0);
      float pop = smoothstep(0.0, 0.045, localAge);
      float trailFade = (i < 4) ? exp(-max(localAge - 0.14, 0.0) * 5.2) : 1.0;
      float dotVis = pop * trailFade * opacity;

      if (dotVis > 0.002) {
        float dr = length(pw - vec2(xPos, 0.0));
        float circle = 1.0 - smoothstep(dotRadius - aa * 1.4, dotRadius + aa * 1.4, dr);
        float halation = exp(-dr * 15.0) * 0.16;

        vec3 ivory = vec3(0.96, 0.96, 0.96);
        outColor = mix(outColor, ivory, clamp(circle * dotVis, 0.0, 1.0));
        outColor += ivory * halation * dotVis;
        outAlpha = max(outAlpha, circle * dotVis);
      }
    }
  }
}

void main() {
  float unit = min(u_resolution.x, u_resolution.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution) / unit;
  float halfW = 0.5 * u_resolution.x / unit;
  float aa = 1.6 / unit;

  float weaveAmt = (1.0 - u_centerReveal) * 0.00055;
  vec2 gateWeave = vec2(
    sin(u_time * 37.0) * weaveAmt,
    cos(u_time * 29.0) * weaveAmt
  );
  vec2 pw = p + gateWeave;

  vec3 obsidian = vec3(0.022, 0.022, 0.024);
  vec3 outColor = obsidian;
  float outAlpha = 1.0;

  vec2 d = pw - u_barrelCenter;
  float r = length(d);
  float angle = atan(d.y, d.x);

  float safeAp = max(u_apertureRadius, 0.001);
  float normR = r / safeAp;

  float spiral = angle + 1.85 * log(max(normR, 0.001)) + u_barrelTwist;
  float grooveWave = sin(spiral * 8.0);
  float landMask = smoothstep(-0.20, 0.20, grooveWave);
  float bevelEdge = pow(1.0 - abs(grooveWave), 5.0);

  float keyLight = 0.52 + 0.48 * cos(angle - 0.78);
  float rimLight = 0.34 * pow(max(0.0, cos(angle + 2.35)), 3.0);

  float radialGlow = exp(-0.34 * max(normR - 1.0, 0.0));
  float brush = (hash21(vec2(floor(spiral * 95.0), floor(normR * 18.0))) - 0.5) * 0.045;

  vec3 darkGroove = vec3(0.050, 0.050, 0.054);
  vec3 brushedSteel = vec3(0.58, 0.59, 0.61);
  vec3 specularSilver = vec3(0.94, 0.94, 0.96);

  vec3 barrelCol = mix(darkGroove, brushedSteel, landMask);
  barrelCol *= (0.36 + 0.88 * keyLight + rimLight);
  barrelCol += specularSilver * bevelEdge * (0.28 + 0.55 * keyLight);
  barrelCol += vec3(brush);

  float glintWave = exp(-pow((d.x * 0.75 + d.y * 0.66 - (u_glint * 1.4 - 0.7)) * 7.5, 2.0));
  barrelCol += specularSilver * glintWave * u_glint * 0.65;

  float lipBounce = exp(-max(normR - 1.0, 0.0) * 6.5);
  barrelCol += u_accentColor * lipBounce * (0.28 + 0.35 * u_glint) * (1.0 - u_centerReveal * 0.7);

  barrelCol = mix(obsidian, barrelCol, clamp(radialGlow * 1.15, 0.0, 1.0));

  float bezel = exp(-pow((r - safeAp) / max(aa * 2.4, 0.0025), 2.0));
  barrelCol += mix(specularSilver, u_accentColor, 0.32) * bezel * (0.65 + 0.55 * u_glint) * (1.0 - u_centerReveal * 0.55);

  vec3 exteriorCol = mix(obsidian, barrelCol, u_barrelOpacity);

  float innerNorm = clamp(r / safeAp, 0.0, 1.0);
  float centerGlow = exp(-innerNorm * innerNorm * 2.4);
  float innerVignette = smoothstep(1.02, 0.55, innerNorm);

  vec3 interiorCol = u_centerBgColor * (0.55 + 0.55 * innerVignette);
  interiorCol += u_accentColor * centerGlow * (0.22 + 0.25 * u_glint);

  float innerRimHalo = smoothstep(0.76, 1.0, innerNorm);
  interiorCol += u_accentColor * innerRimHalo * 0.24;

  if (u_reticleAlpha > 0.001) {
    float retMask = 0.0;

    float ringR = safeAp * (0.88 - 0.03 * u_reticleLock);
    float ring = 1.0 - smoothstep(aa * 0.5, aa * 1.4, abs(r - ringR));
    retMask = max(retMask, ring * 0.42);

    float tickSector = abs(fract(angle / (6.2831853 / 24.0) + 0.5) - 0.5);
    float tickLine = 1.0 - smoothstep(0.015, 0.04, tickSector);
    float tickBand = smoothstep(ringR - safeAp * 0.065, ringR - safeAp * 0.055, r)
                   * (1.0 - smoothstep(ringR - safeAp * 0.005, ringR + safeAp * 0.005, r));
    retMask = max(retMask, tickLine * tickBand * 0.55);

    float crossGap = safeAp * mix(0.56, 0.40, u_reticleLock);
    float crossOuter = safeAp * mix(0.95, 0.84, u_reticleLock);
    float hLine = (1.0 - smoothstep(aa * 0.45, aa * 1.25, abs(d.y)))
                * smoothstep(crossGap, crossGap + aa, abs(d.x))
                * (1.0 - smoothstep(crossOuter, crossOuter + aa, abs(d.x)));
    float vLine = (1.0 - smoothstep(aa * 0.45, aa * 1.25, abs(d.x)))
                * smoothstep(crossGap, crossGap + aa, abs(d.y))
                * (1.0 - smoothstep(crossOuter, crossOuter + aa, abs(d.y)));
    retMask = max(retMask, max(hLine, vLine) * 0.82);

    vec3 retCol = mix(u_accentColor, vec3(0.95, 0.98, 1.0), 0.35 + 0.4 * u_glint);
    interiorCol += retCol * retMask * u_reticleAlpha;
  }

  interiorCol += mix(vec3(1.0), u_accentColor, 0.35) * pow(u_glint, 2.0) * 0.38;

  float edgeSoft = aa * (1.2 + u_centerReveal * 10.0);
  float insideMask = 1.0 - smoothstep(safeAp - edgeSoft, safeAp + edgeSoft, r);

  float interiorAlpha = clamp(1.0 - u_centerReveal, 0.0, 1.0);
  outColor = mix(exteriorCol, interiorCol, insideMask);
  outAlpha = mix(1.0, interiorAlpha, insideMask);

  applyDotPass(pw, halfW, aa, u_dotProgress, u_dotOpacity, outColor, outAlpha);
  applyDotPass(pw, halfW, aa, u_dotProgress2, u_dotOpacity2, outColor, outAlpha);

  float grainSeed = fract(u_time * 24.0);
  float grain = (hash21(gl_FragCoord.xy + grainSeed * 100.0) - 0.5) * u_grainIntensity;
  outColor += vec3(grain) * outAlpha;

  fragColor = vec4(clamp(outColor, 0.0, 1.0), clamp(outAlpha * u_masterAlpha, 0.0, 1.0));
}
`;

export class BondRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  private width = 1;
  private height = 1;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.initWebGL2();
    if (!this.gl) {
      this.ctx2d = canvas.getContext('2d');
    }
    this.resize();
  }

  public isWebGLActive(): boolean {
    return this.gl !== null;
  }

  public resize(): { width: number; height: number; unit: number } {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    if (this.gl) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    return {
      width: this.width,
      height: this.height,
      unit: Math.min(this.width, this.height),
    };
  }

  public render(state: BondRenderState): void {
    if (this.gl && this.program && this.vao) {
      this.renderWebGL2(state);
    } else if (this.ctx2d) {
      this.renderCanvas2DFallback(state);
    }
  }

  public dispose(): void {
    if (this.gl) {
      if (this.program) this.gl.deleteProgram(this.program);
      if (this.vao) this.gl.deleteVertexArray(this.vao);
      this.gl = null;
    }
    this.program = null;
    this.vao = null;
    this.ctx2d = null;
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

      const vs = this.compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
      if (!vs || !fs) return;

      const program = gl.createProgram();
      if (!program) return;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return;
      }

      const vao = gl.createVertexArray();
      if (!vao) {
        gl.deleteProgram(program);
        return;
      }

      const uniformNames = [
        'u_resolution',
        'u_time',
        'u_dotProgress',
        'u_dotOpacity',
        'u_dotProgress2',
        'u_dotOpacity2',
        'u_barrelCenter',
        'u_apertureRadius',
        'u_barrelOpacity',
        'u_barrelTwist',
        'u_centerReveal',
        'u_glint',
        'u_reticleAlpha',
        'u_reticleLock',
        'u_masterAlpha',
        'u_accentColor',
        'u_centerBgColor',
        'u_grainIntensity',
      ];

      for (const name of uniformNames) {
        this.uniforms[name] = gl.getUniformLocation(program, name);
      }

      this.gl = gl;
      this.program = program;
      this.vao = vao;
    } catch {
      this.gl = null;
    }
  }

  private compileShader(
    gl: WebGL2RenderingContext,
    type: number,
    src: string
  ): WebGLShader | null {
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

  private renderWebGL2(s: BondRenderState): void {
    const gl = this.gl!;
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    gl.uniform2f(this.uniforms.u_resolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uniforms.u_time, s.time);
    gl.uniform1f(this.uniforms.u_dotProgress, s.dotProgress);
    gl.uniform1f(this.uniforms.u_dotOpacity, s.dotOpacity);
    gl.uniform1f(this.uniforms.u_dotProgress2, s.dotProgress2);
    gl.uniform1f(this.uniforms.u_dotOpacity2, s.dotOpacity2);
    gl.uniform2f(this.uniforms.u_barrelCenter, s.barrelCenterX, s.barrelCenterY);
    gl.uniform1f(this.uniforms.u_apertureRadius, s.apertureRadius);
    gl.uniform1f(this.uniforms.u_barrelOpacity, s.barrelOpacity);
    gl.uniform1f(this.uniforms.u_barrelTwist, s.barrelTwist);
    gl.uniform1f(this.uniforms.u_centerReveal, s.centerReveal);
    gl.uniform1f(this.uniforms.u_glint, s.glint);
    gl.uniform1f(this.uniforms.u_reticleAlpha, s.reticleAlpha);
    gl.uniform1f(this.uniforms.u_reticleLock, s.reticleLock);
    gl.uniform1f(this.uniforms.u_masterAlpha, s.masterAlpha);
    gl.uniform3f(this.uniforms.u_accentColor, s.accentColor[0], s.accentColor[1], s.accentColor[2]);
    gl.uniform3f(this.uniforms.u_centerBgColor, s.centerBgColor[0], s.centerBgColor[1], s.centerBgColor[2]);
    gl.uniform1f(this.uniforms.u_grainIntensity, s.grainIntensity);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private renderCanvas2DFallback(s: BondRenderState): void {
    const ctx = this.ctx2d!;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const unit = Math.min(w, h);
    const halfW = (0.5 * w) / unit;

    ctx.save();
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = s.masterAlpha;

    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5 + s.barrelCenterX * unit;
    const cy = h * 0.5 - s.barrelCenterY * unit;
    const apR = Math.max(1, s.apertureRadius * unit);

    if (s.barrelOpacity > 0.01) {
      ctx.save();
      ctx.globalAlpha = s.masterAlpha * s.barrelOpacity;
      ctx.translate(cx, cy);
      ctx.rotate(-s.barrelTwist);
      const maxR = Math.hypot(w, h);
      for (let i = 0; i < 8; i++) {
        const a0 = (i * Math.PI) / 4;
        const grad = ctx.createRadialGradient(0, 0, apR, 0, 0, maxR * 0.7);
        grad.addColorStop(0, 'rgba(180,192,210,0.45)');
        grad.addColorStop(0.5, 'rgba(70,78,92,0.22)');
        grad.addColorStop(1, 'rgba(5,6,8,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, maxR, a0, a0 + Math.PI / 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    if (s.apertureRadius > 0.005) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, apR, 0, Math.PI * 2);
      if (s.centerReveal > 0.02) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = `rgba(0,0,0,${s.centerReveal})`;
        ctx.fill();
      }
      if (s.centerReveal < 0.98) {
        ctx.globalCompositeOperation = 'source-over';
        const [r, g, b] = s.centerBgColor.map((v) => Math.round(v * 255));
        ctx.fillStyle = `rgba(${r},${g},${b},${1 - s.centerReveal})`;
        ctx.fill();
      }
      ctx.restore();
    }

    const drawDotPass = (progress: number, opacity: number) => {
      if (progress < 0 || opacity <= 0.01) return;
      const spanStart = -halfW * 0.7;
      const spanEnd = halfW * 0.5;
      for (let i = 0; i < 5; i++) {
        const age = progress - i * 0.2;
        if (age >= 0) {
          const xNorm = spanStart + (spanEnd - spanStart) * (i / 4);
          const xPx = w * 0.5 + xNorm * unit;
          const alpha =
            Math.min(1, age / 0.045) *
            (i < 4 ? Math.exp(-Math.max(age - 0.14, 0) * 5.2) : 1) *
            opacity;
          ctx.fillStyle = `rgba(244,246,250,${alpha})`;
          ctx.beginPath();
          ctx.arc(xPx, h * 0.5, 0.068 * unit, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    drawDotPass(s.dotProgress, s.dotOpacity);
    drawDotPass(s.dotProgress2, s.dotOpacity2);

    ctx.restore();
  }
}
