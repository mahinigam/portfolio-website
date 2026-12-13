import {
  computeWaveFrontY,
  createCodeColumns,
  createDripRivulets,
  pickCodeGlyph,
  type CodeColumnSpec,
  type DripRivuleSpec,
} from './fluidCode';
import {
  computeMaxCornerDistance,
  type RevealHandoffState,
} from './revealHandoff';
import { SEQUENCE_BEATS } from './timeline';
import type { CodeTheme, TimelineState } from './types';

export interface OverlayVfxState {
  rivulets: DripRivuleSpec[];
  columns: CodeColumnSpec[];
}

export function createOverlayVfxState(): OverlayVfxState {
  return {
    rivulets: createDripRivulets(7007),
    columns: createCodeColumns(64, 42007),
  };
}

/**
 * Renders Top Cinema VFX Compositor Layer:
 * 1. Sweeping Daniel Craig opening white dots
 * 2. Incandescent muzzle flash burst & anamorphic lens flare
 * 3. Viscous flowing binary/code "blood" curtain pouring down over barrel & silhouette
 * 4. Seamless optical iris reveal punching cleanly into the live portfolio home screen
 */
export function renderCinemaOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TimelineState,
  theme: CodeTheme,
  vfx: OverlayVfxState,
  handoff?: RevealHandoffState
): void {
  ctx.clearRect(0, 0, width, height);

  if (handoff && (handoff.complete || handoff.curtainAlpha <= 0.002)) {
    return;
  }

  const flowTime = handoff ? handoff.codeFlowTime : state.time;

  // ---------------------------------------------------------------------------
  // 1. SWEEPING WHITE DOTS (Opening Beat)
  // ---------------------------------------------------------------------------
  if (state.dots.length > 0) {
    renderSweepingDots(ctx, width, height, state);
  }

  // ---------------------------------------------------------------------------
  // 2. INCANDESCENT MUZZLE FLASH & ANAMORPHIC STREAK (Gunshot Beat)
  // ---------------------------------------------------------------------------
  if (state.muzzleFlash > 0.005 || state.lensStreak > 0.005) {
    renderMuzzleFlash(ctx, width, height, state);
  }

  // ---------------------------------------------------------------------------
  // 3. VISCOUS FLOWING BINARY / CODE LIQUID CURTAIN ("Blood" Replacement)
  // ---------------------------------------------------------------------------
  if (state.codeFlowProgress > 0.001 && state.codeCurtainOpacity > 0.004) {
    renderViscousCodeCurtain(ctx, width, height, state, theme, vfx, flowTime, handoff);
  }

  // ---------------------------------------------------------------------------
  // 4. IRIS COLLAPSE LUMINOUS PINPOINT & CINEMA OPTICAL VIGNETTE
  // ---------------------------------------------------------------------------
  if (state.irisScale > 0 && state.irisScale < 0.98 && state.apertureRadiusH > 0.002) {
    const cx = (state.apertureX + state.shakeX) * width;
    const cy = (state.apertureY + state.shakeY) * height;
    const r = state.apertureRadiusH * height;

    // Subtle luminous halo as the white aperture drops & shrinks into darkness
    const halo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.65);
    halo.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    halo.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)');
    halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.65, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle anamorphic edge vignette framing the widescreen print
  const vigAlpha = handoff ? handoff.curtainAlpha : 1;
  if (vigAlpha > 0.005) {
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.74
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.76, `rgba(0, 0, 0, ${(0.14 * vigAlpha).toFixed(4)})`);
    vig.addColorStop(1, `rgba(0, 0, 0, ${(0.62 * vigAlpha).toFixed(4)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }

  // ---------------------------------------------------------------------------
  // 5. SEAMLESS OPTICAL IRIS PORTAL & WARM EDITORIAL HANDOFF
  //    Punches a wide-feathered circular aperture straight through the living
  //    crimson code curtain from the exact gun-barrel center so the live warm
  //    paper home screen (#ECEBE7) emerges seamlessly from inside the lens.
  // ---------------------------------------------------------------------------
  if (handoff && handoff.active) {
    applyOpticalIrisHandoff(ctx, width, height, state, handoff);
  }
}

function renderSweepingDots(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TimelineState
): void {
  // Subtle dead-black cover behind the sweeping dots before barrel reveals
  if (state.barrelOpacity < 0.02) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
  }

  for (let i = 0; i < state.dots.length; i++) {
    const dot = state.dots[i];
    const x = dot.xNorm * width;
    const y = dot.yNorm * height;
    const r = dot.radiusNorm * height;
    const focus = Math.max(0, Math.min(1, dot.focusAmount));
    const defocus = 1 - focus;

    ctx.save();
    ctx.globalAlpha = dot.opacity;

    if (defocus > 0.03) {
      // Subtle, low-key 35mm cinema lens bokeh: ghostly soft out-of-focus disc
      // kept intentionally understated so the bright sharp lead dot commands the eye.
      const bokehR = r * (1 + defocus * 0.36);
      const discCoreEnd = Math.max(0.36, 0.8 - defocus * 0.36);
      const softRim = Math.min(0.95, discCoreEnd + 0.18 + defocus * 0.16);
      const peakAlpha = Math.max(0.18, 0.64 - defocus * 0.36);

      const bokehGrad = ctx.createRadialGradient(x, y, 0, x, y, bokehR);
      bokehGrad.addColorStop(0, `rgba(255, 255, 255, ${peakAlpha})`);
      bokehGrad.addColorStop(discCoreEnd, `rgba(248, 251, 255, ${peakAlpha * 0.86})`);
      bokehGrad.addColorStop(softRim, `rgba(234, 242, 252, ${peakAlpha * 0.24})`);
      bokehGrad.addColorStop(1, 'rgba(224, 234, 250, 0)');

      ctx.fillStyle = bokehGrad;
      ctx.beginPath();
      ctx.arc(x, y, bokehR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp, iconic movie-grade pure white focused circle + subtle anamorphic halation
    if (focus > 0.18) {
      const sharpAlpha = Math.pow((focus - 0.18) / 0.82, 1.25);

      // Delicate cinema film halation bloom around the bright sharp white circle
      const glow = ctx.createRadialGradient(x, y, r * 0.82, x, y, r * 1.44);
      glow.addColorStop(0, `rgba(255, 255, 255, ${0.32 * sharpAlpha})`);
      glow.addColorStop(0.55, `rgba(244, 248, 255, ${0.09 * sharpAlpha})`);
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.44, 0, Math.PI * 2);
      ctx.fill();

      // Razor-sharp pure cinema white disc
      ctx.fillStyle = `rgba(255, 255, 255, ${sharpAlpha})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function renderMuzzleFlash(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TimelineState
): void {
  const rBase = state.apertureRadiusH * height;
  // Dead-center Walther PPK barrel pointed straight down the lens (chin/eye height on suit hero)
  const cx = (state.apertureX + state.shakeX) * width + rBase * 0.015;
  const cy = (state.apertureY + state.shakeY) * height - rBase * 0.56;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  // 1. Brief full-frame incandescent overexposure flash
  if (state.muzzleFlash > 0.12) {
    ctx.fillStyle = `rgba(255, 248, 236, ${state.muzzleFlash * 0.42})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Hot white-gold radial muzzle core bloom
  if (state.muzzleFlash > 0.01) {
    const coreR = rBase * (0.45 + state.muzzleFlash * 0.85);
    const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
    coreGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, state.muzzleFlash * 1.35)})`);
    coreGrad.addColorStop(0.22, `rgba(255, 242, 198, ${state.muzzleFlash * 0.92})`);
    coreGrad.addColorStop(0.55, `rgba(255, 174, 88, ${state.muzzleFlash * 0.42})`);
    coreGrad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();

    // Jagged star-burst muzzle flame prongs
    const spikes = 7;
    ctx.fillStyle = `rgba(255, 250, 224, ${state.muzzleFlash * 0.95})`;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i / (spikes * 2)) * Math.PI * 2 + 0.25;
      const isOuter = i % 2 === 0;
      const spikeLen = isOuter
        ? rBase * (0.28 + ((i * 37) % 10) * 0.025) * (0.65 + state.muzzleFlash * 0.55)
        : rBase * 0.085;
      const px = cx + Math.cos(ang) * spikeLen;
      const py = cy + Math.sin(ang) * spikeLen;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 3. Signature Daniel Craig anamorphic horizontal lens flare streak
  if (state.lensStreak > 0.01) {
    const streakW = width * (0.45 + state.lensStreak * 0.45);
    const streakH = Math.max(2, height * 0.012 * state.lensStreak);
    const streakGrad = ctx.createLinearGradient(cx - streakW * 0.5, cy, cx + streakW * 0.5, cy);
    streakGrad.addColorStop(0, 'rgba(180, 220, 255, 0)');
    streakGrad.addColorStop(0.35, `rgba(210, 232, 255, ${state.lensStreak * 0.35})`);
    streakGrad.addColorStop(0.5, `rgba(255, 255, 255, ${state.lensStreak * 0.95})`);
    streakGrad.addColorStop(0.65, `rgba(210, 232, 255, ${state.lensStreak * 0.35})`);
    streakGrad.addColorStop(1, 'rgba(180, 220, 255, 0)');
    ctx.fillStyle = streakGrad;
    ctx.fillRect(cx - streakW * 0.5, cy - streakH, streakW, streakH * 2);
  }

  ctx.restore();
}

/**
 * Renders the Bond-style pouring liquid curtain made of living binary & code.
 * Mimics the exact viscous gravity, undulating lobes, glossy meniscus, and
 * translucent saturation over the white aperture seen in Daniel Craig films.
 */
function renderViscousCodeCurtain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TimelineState,
  theme: CodeTheme,
  vfx: OverlayVfxState,
  flowTime: number,
  handoff?: RevealHandoffState
): void {
  const sampleCount = 128;
  const waveY = new Float32Array(sampleCount + 1);
  let maxWavePx = 0;

  for (let i = 0; i <= sampleCount; i++) {
    const xNorm = i / sampleCount;
    const yNorm = computeWaveFrontY(xNorm, state.codeFlowProgress, flowTime, vfx.rivulets);
    const py = yNorm * height;
    waveY[i] = py;
    if (py > maxWavePx) maxWavePx = py;
  }

  if (maxWavePx <= 0) return;

  ctx.save();
  ctx.globalAlpha = state.codeCurtainOpacity;

  // Build exact organic liquid curtain polygon path
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(width, -10);
  ctx.lineTo(width, waveY[sampleCount]);
  for (let i = sampleCount - 1; i >= 0; i--) {
    const x = (i / sampleCount) * width;
    ctx.lineTo(x, waveY[i]);
  }
  ctx.closePath();

  // Clip everything inside the viscous pouring liquid sheet!
  ctx.save();
  ctx.clip();

  // A0. As the opaque 3D barrel & subject underlay dissolves during the reveal
  //     handoff, back the semi-translucent crimson glaze with an opaque oxblood
  //     layer inside the clipped curtain so the bright Home screen never ghosts
  //     prematurely outside the expanding optical iris.
  if (handoff && handoff.active) {
    const backingAlpha = Math.max(
      0,
      Math.min(1, 1 - Math.pow(handoff.underlayOpacity, 1.8))
    );
    if (backingAlpha > 0.004) {
      ctx.fillStyle = `rgba(34, 3, 8, ${backingAlpha.toFixed(4)})`;
      ctx.fillRect(0, 0, width, Math.min(height + 20, maxWavePx + 20));
    }
  }

  // A. Deep translucent liquid glaze (tinted crimson/emerald/steel like thick backlit Bond blood)
  const glazeGrad = ctx.createLinearGradient(0, 0, 0, Math.max(height * 0.25, maxWavePx));
  glazeGrad.addColorStop(0, theme.glazeTop);
  glazeGrad.addColorStop(0.72, theme.glazeMid);
  glazeGrad.addColorStop(1, theme.glazeEdge);
  ctx.fillStyle = glazeGrad;
  ctx.fillRect(0, 0, width, Math.min(height + 20, maxWavePx + 20));

  // A2. Subtle chromatic alchemy during reveal: warm deep Bond crimson toward
  //     the portfolio's vermilion-terracotta accent (#C93D1F) so the retreating
  //     curtain harmonizes natively with the Atlas editorial palette.
  if (handoff && handoff.chromaticWarmth > 0.005) {
    ctx.fillStyle = `rgba(201, 61, 31, ${(handoff.chromaticWarmth * 0.26).toFixed(4)})`;
    ctx.fillRect(0, 0, width, Math.min(height + 20, maxWavePx + 20));
  }

  // B. Preserve haunting visibility of the glowing white aperture & silhouette through the liquid!
  const bleedFade = handoff && handoff.active ? Math.max(0, 1 - handoff.progress * 3.8) : 1;
  if (state.apertureRadiusH > 0.005 && state.irisScale > 0.02 && bleedFade > 0.01) {
    const cx = (state.apertureX + state.shakeX) * width;
    const cy = (state.apertureY + state.shakeY) * height;
    const r = state.apertureRadiusH * height;

    // Gentle luminous bleed where the bright cyclorama shines from behind the pouring code liquid
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const bleedGrad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 1.15);
    bleedGrad.addColorStop(0, `rgba(255, 250, 244, ${(0.22 * bleedFade).toFixed(4)})`);
    bleedGrad.addColorStop(0.75, `rgba(248, 240, 232, ${(0.11 * bleedFade).toFixed(4)})`);
    bleedGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bleedGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // C. Vertical viscous thickness streaks aligned to the drip lobes
  for (let i = 0; i < 5; i++) {
    const lobe = vfx.rivulets[i];
    const lx = lobe.xNorm * width;
    const lw = lobe.width * width * 1.8;
    const lobeGrad = ctx.createLinearGradient(lx - lw, 0, lx + lw, 0);
    lobeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    lobeGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.22)');
    lobeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lobeGrad;
    ctx.fillRect(lx - lw, 0, lw * 2, Math.min(height, maxWavePx));
  }

  // D. Multi-depth Parallax Cascading Binary & Code Columns inside the liquid sheet
  const baseFontSize = Math.max(10, Math.min(16, Math.round(height * 0.019)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const flowAge = Math.max(0, flowTime - SEQUENCE_BEATS.CODE_FLOW_START);

  for (let layer = 0; layer <= 2; layer++) {
    const layerScale = layer === 0 ? 0.78 : layer === 1 ? 1.0 : 1.15;
    const fontPx = Math.max(9, Math.round(baseFontSize * layerScale));
    const rowStep = fontPx * 1.38;
    ctx.font = `${layer === 2 ? 700 : 500} ${fontPx}px "Monaspace Argon", ui-monospace, monospace`;

    for (let c = 0; c < vfx.columns.length; c++) {
      const col = vfx.columns[c];
      if (col.layer !== layer) continue;

      const xPx = col.xNorm * width;
      const sampleIdx = Math.min(sampleCount, Math.max(0, Math.round(col.xNorm * sampleCount)));
      const localFrontY = waveY[sampleIdx];
      if (localFrontY <= 4) continue;

      const maxRowY = Math.min(height + rowStep, localFrontY);
      // Smooth viscous downward binary cascade matched to the unhurried pouring liquid curtain
      const scrollPx = flowAge * col.flowSpeed * 0.86 * rowStep;
      const scrollRows = Math.floor(scrollPx / rowStep);
      const subRowOffset = scrollPx % rowStep;

      // Render rows from top of frame down to the local liquid wavefront
      const numRows = Math.ceil(maxRowY / rowStep) + 1;
      for (let r = 0; r < numRows; r++) {
        const yPx = r * rowStep + subRowOffset - rowStep * 0.5;
        if (yPx < -rowStep || yPx > localFrontY - 2) continue;

        const distFromEdge = localFrontY - yPx;
        const isLeadingTip = distFromEdge < rowStep * 1.65;

        // Deterministic glyph index scrolling downward with fluid
        const streamIndex = r - scrollRows;
        const glyph = pickCodeGlyph(col.tokenSeed, streamIndex, isLeadingTip);

        if (isLeadingTip) {
          // Luminous molten leading-edge binary droplets right at the pouring wavefront!
          ctx.fillStyle = theme.glyphLeading;
          ctx.globalAlpha = state.codeCurtainOpacity * (layer === 2 ? 0.98 : 0.85);
        } else {
          // Subtle viscous wave shimmer inside the liquid curtain
          const shimmer = 0.72 + 0.28 * Math.sin(streamIndex * 0.45 + flowTime * 2.1 + col.tokenSeed);
          ctx.fillStyle = layer === 0 ? theme.glyphSecondary : theme.glyphPrimary;
          ctx.globalAlpha =
            state.codeCurtainOpacity *
            col.alphaWeight *
            shimmer *
            (layer === 0 ? 0.55 : layer === 1 ? 0.8 : 0.92);
        }

        ctx.fillText(glyph, xPx, yPx);
      }
    }
  }

  ctx.restore(); // End wave clip

  // E. Glossy Specular Liquid Meniscus Edge Highlight along the pouring wavefront
  if (state.codeFlowProgress < 0.96) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, waveY[0]);
    for (let i = 1; i <= sampleCount; i++) {
      const x = (i / sampleCount) * width;
      ctx.lineTo(x, waveY[i]);
    }
    ctx.strokeStyle = theme.meniscusHighlight;
    ctx.lineWidth = Math.max(2, height * 0.0045);
    ctx.lineJoin = 'round';
    ctx.shadowColor = theme.swatch;
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Carves an organic, wide-feathered optical iris out of the crimson code curtain
 * centered on the exact gun-barrel aperture, rimmed with a soft warm-paper to
 * vermilion atmospheric halo, and gently dissolves the receding outer curtain.
 */
function applyOpticalIrisHandoff(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TimelineState,
  handoff: RevealHandoffState
): void {
  const cx = (state.apertureX + state.shakeX) * width;
  const cy = (state.apertureY + state.shakeY) * height;
  const maxDist = computeMaxCornerDistance(width, height, cx, cy);
  const outerR = handoff.irisClearFraction * maxDist;
  const feather = Math.max(Math.min(width, height) * 0.18, handoff.irisFeatherFraction * maxDist);
  const innerR = Math.max(0, outerR - feather);

  // 1. Punch the silky feathered optical iris straight through the crimson code curtain
  if (outerR > 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const maskGrad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    maskGrad.addColorStop(0, 'rgba(0, 0, 0, 1)');
    maskGrad.addColorStop(0.42, 'rgba(0, 0, 0, 0.86)');
    maskGrad.addColorStop(0.74, 'rgba(0, 0, 0, 0.36)');
    maskGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = maskGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 2. Soft warm editorial paper (#ECEBE7) -> vermilion (#C93D1F) anamorphic rim halo
  //    riding strictly along the retreating meniscus edge so the revealed center
  //    stays razor-sharp from the instant the portal opens.
  if (handoff.rimHaloIntensity > 0.004 && outerR > 4) {
    const haloInner = innerR + feather * 0.06;
    const haloOuter = outerR + feather * 0.2;
    const intensity = handoff.rimHaloIntensity;

    ctx.save();
    const rimGrad = ctx.createRadialGradient(cx, cy, haloInner, cx, cy, haloOuter);
    rimGrad.addColorStop(0, 'rgba(236, 235, 231, 0)');
    rimGrad.addColorStop(0.32, `rgba(236, 235, 231, ${(intensity * 0.22).toFixed(4)})`);
    rimGrad.addColorStop(0.58, `rgba(201, 61, 31, ${(intensity * 0.18).toFixed(4)})`);
    rimGrad.addColorStop(0.84, `rgba(140, 22, 24, ${(intensity * 0.08).toFixed(4)})`);
    rimGrad.addColorStop(1, 'rgba(140, 22, 24, 0)');
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 3. Smoothly evaporate any remaining outer curtain & vignette to exact 0 alpha
  if (handoff.curtainAlpha < 0.999) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0, handoff.curtainAlpha).toFixed(4)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
