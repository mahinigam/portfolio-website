import type {
  BondSilhouettePack,
  NormalizedSilhouetteFrame,
} from './spriteSheetExtractor';
import type { TimelineState } from './types';
import { clamp01, lerp } from './timeline';

// Reusable offscreen scratch canvas for smooth distance-faded directional body shadows
let shadowScratchCanvas: HTMLCanvasElement | null = null;
let shadowScratchCtx: CanvasRenderingContext2D | null = null;

function getShadowScratch(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  if (!shadowScratchCanvas) {
    shadowScratchCanvas = document.createElement('canvas');
    shadowScratchCtx = shadowScratchCanvas.getContext('2d')!;
  }
  const targetW = Math.max(64, Math.ceil(w));
  const targetH = Math.max(64, Math.ceil(h));
  if (shadowScratchCanvas.width !== targetW || shadowScratchCanvas.height !== targetH) {
    shadowScratchCanvas.width = targetW;
    shadowScratchCanvas.height = targetH;
  }
  return { canvas: shadowScratchCanvas, ctx: shadowScratchCtx! };
}

/**
 * Draws the stark Daniel Craig white studio cyclorama aperture (lit from the top-left
 * corner) + the smooth photorealistic rotoscoped gentleman's suit silhouette sequence
 * with true top-left projected body shadows and rock-steady matte glasses.
 */
export function renderApertureAndSubject(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TimelineState,
  pack: BondSilhouettePack | null
): void {
  ctx.clearRect(0, 0, width, height);

  // Dead cinema black surround
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  if (state.apertureRadiusH <= 0.002) return;

  const shakePxX = state.shakeX * width;
  const shakePxY = state.shakeY * height;
  const cx = state.apertureX * width + shakePxX;
  const cy = state.apertureY * height + shakePxY;
  const radius = state.apertureRadiusH * height;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.025, 0, Math.PI * 2);
  ctx.clip();

  // 1. Studio white cyclorama lit from the TOP-LEFT corner (key light upper-left -> soft falloff lower-right)
  const bgGrad = ctx.createRadialGradient(
    cx - radius * 0.24,
    cy - radius * 0.26,
    radius * 0.06,
    cx + radius * 0.06,
    cy + radius * 0.06,
    radius * 1.18
  );
  bgGrad.addColorStop(0, '#ffffff');
  bgGrad.addColorStop(0.55, state.muzzleFlash > 0.06 ? '#ffffff' : '#f6f8fb');
  bgGrad.addColorStop(0.84, '#d9e0e8');
  bgGrad.addColorStop(1, '#8c96a4');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(cx - radius * 1.1, cy - radius * 1.1, radius * 2.2, radius * 2.2);

  // Seamless studio cyclorama infinity cove + subtle floor plane anchored behind footY
  const floorY = cy + radius * 0.74;
  const coveTop = floorY - radius * 0.12;
  const floorGrad = ctx.createLinearGradient(0, coveTop, 0, cy + radius * 1.02);
  floorGrad.addColorStop(0, 'rgba(176, 184, 196, 0)');
  floorGrad.addColorStop(0.28, 'rgba(164, 173, 186, 0.09)');
  floorGrad.addColorStop(0.54, 'rgba(146, 156, 170, 0.20)');
  floorGrad.addColorStop(1, 'rgba(98, 106, 120, 0.36)');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(cx - radius * 1.1, coveTop, radius * 2.2, radius * 0.56);

  // 2. Render Photorealistic Rotoscoped Silhouette Choreography
  if (state.subjectOpacity > 0.005 && pack && pack.walkFrames.length > 0) {
    renderPhotorealisticSequence(ctx, cx, cy, radius, state, pack);
  }

  // 3. Delicate airy translucent gunsmoke drifting upward from the Walther PPK barrel
  if (state.smokeProgress > 0 && state.smokeProgress < 1) {
    drawDelicateGunsmoke(ctx, cx, cy, radius, state.smokeProgress);
  }

  ctx.restore();
}

/**
 * Projects a real directional floor shadow directly from the character's current
 * body & walking/aiming pose, as if illuminated by a crisp cinema key light positioned
 * in the TOP-LEFT corner (casting the body, swinging legs, jacket, arms, and head
 * diagonally downward and to the RIGHT across the studio floor).
 *
 * Includes distance-based umbra-to-penumbra softening + crisp ambient-occlusion
 * sole contact creases directly beneath grounded shoes.
 */
function drawTopLeftProjectedBodyShadow(
  ctx: CanvasRenderingContext2D,
  frame: NormalizedSilhouetteFrame,
  anchorScreenX: number,
  footY: number,
  drawW: number,
  drawH: number,
  opacity: number
): void {
  if (opacity <= 0.01) return;

  // Top-left key light projection parameters on the studio floor plane:
  // Light comes from upper-left -> shadow stretches cleanly to the RIGHT (+x) and
  // gently downward (+y into the foreground floor perspective) behind/beside his feet!
  const shearX = 0.88; // strong top-left directional cast toward right side of floor
  const squashY = 0.22; // flat studio floor perspective compression
  const shadowSpanX = drawW + drawH * shearX + 48;
  const shadowSpanY = drawH * squashY + 42;

  const { canvas: scratch, ctx: sCtx } = getShadowScratch(shadowSpanX, shadowSpanY);
  sCtx.clearRect(0, 0, scratch.width, scratch.height);

  // Origin inside scratch canvas where (anchorScreenX, footY) maps
  const originX = drawW * frame.anchorX + 20;
  const originY = 14;

  // 1. Project actual body silhouette onto the studio floor plane with soft 3-pass penumbra
  sCtx.save();
  sCtx.translate(originX, originY);
  // Flip vertically downward onto floor (y_floor = +squashY * heightAboveFoot) and shear RIGHT (+x)
  // For a pixel at local (lx, ly) where ly <= 0 (height above foot = -ly):
  //   screenX = lx + (-ly) * shearX = lx - shearX * ly  -> matrix c = -shearX
  //   screenY = (-ly) * squashY     = -squashY * ly      -> matrix d = -squashY
  sCtx.transform(1, 0, -shearX, -squashY, 0, 0);

  // Soft penumbra outer halo (simulates realistic cinema studio softbox diffusion)
  sCtx.globalAlpha = 0.24;
  sCtx.drawImage(
    frame.shadowCanvas,
    -drawW * frame.anchorX + 3,
    -drawH * frame.soleBottomY - 3,
    drawW,
    drawH
  );
  sCtx.drawImage(
    frame.shadowCanvas,
    -drawW * frame.anchorX - 2,
    -drawH * frame.soleBottomY + 2,
    drawW,
    drawH
  );

  // Core projected body silhouette umbra
  sCtx.globalAlpha = 0.52;
  sCtx.drawImage(
    frame.shadowCanvas,
    -drawW * frame.anchorX,
    -drawH * frame.soleBottomY,
    drawW,
    drawH
  );
  sCtx.restore();

  // 2. Apply physically accurate distance fade: strongest & crispest right at his shoes,
  //    softening smoothly as the shadow of torso, arms & head stretches rightward across the floor!
  sCtx.save();
  sCtx.globalCompositeOperation = 'destination-in';
  const falloffGrad = sCtx.createLinearGradient(
    originX - drawW * 0.25,
    originY,
    originX + drawH * shearX * 0.95,
    originY + drawH * squashY * 0.95
  );
  falloffGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  falloffGrad.addColorStop(0.22, 'rgba(0, 0, 0, 0.44)');
  falloffGrad.addColorStop(0.58, 'rgba(0, 0, 0, 0.20)');
  falloffGrad.addColorStop(0.88, 'rgba(0, 0, 0, 0.07)');
  falloffGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = falloffGrad;
  sCtx.fillRect(0, 0, scratch.width, scratch.height);
  sCtx.restore();

  // Composite the projected directional body shadow onto the studio floor
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(scratch, anchorScreenX - originX, footY - originY);

  // 3. Crisp tight ambient-occlusion sole contact creases ONLY under grounded shoes
  //    (plus subtle rightward cast offset beneath lifted feet during stride!)
  const frameLeft = anchorScreenX - drawW * frame.anchorX;
  const contacts = frame.footContacts;
  for (let i = 0; i < contacts.length; i++) {
    const fc = contacts[i];
    const groundFactor = clamp01(1 - fc.lift / 0.075);

    // Directional soft shoe shadow offset slightly right-down away from top-left light
    const liftShiftX = drawH * (0.012 + fc.lift * shearX * 0.72);
    const liftShiftY = drawH * (0.003 + fc.lift * squashY * 0.85);
    const shoeX = frameLeft + fc.centerX * drawW + liftShiftX;
    const shoeY = footY + liftShiftY;
    const castRx = Math.max(drawH * 0.04, fc.width * drawW * (0.56 + fc.lift * 1.8));
    const castRy = Math.max(2.2, drawH * (0.01 + fc.lift * 0.08));
    const castAlpha = 0.1 + 0.16 * groundFactor;

    const castGrad = ctx.createRadialGradient(shoeX, shoeY, castRx * 0.08, shoeX, shoeY, castRx);
    castGrad.addColorStop(0, `rgba(10, 14, 20, ${castAlpha})`);
    castGrad.addColorStop(0.65, `rgba(14, 18, 26, ${castAlpha * 0.42})`);
    castGrad.addColorStop(1, 'rgba(14, 18, 26, 0)');
    ctx.fillStyle = castGrad;
    ctx.beginPath();
    ctx.ellipse(shoeX, shoeY, castRx, castRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tight dark ambient-occlusion crease hugging the grounded sole flush on footY
    if (groundFactor > 0.3) {
      const contactScreenX = frameLeft + fc.contactX * drawW + drawH * 0.004;
      const contactRx = Math.max(drawH * 0.022, fc.contactWidth * drawW * 0.54);
      const contactRy = Math.max(1.4, drawH * 0.0042);
      const aoAlpha = 0.54 * groundFactor * groundFactor;

      const aoGrad = ctx.createRadialGradient(
        contactScreenX,
        footY + 0.5,
        0,
        contactScreenX,
        footY + 0.5,
        contactRx
      );
      aoGrad.addColorStop(0, `rgba(4, 6, 10, ${aoAlpha})`);
      aoGrad.addColorStop(0.7, `rgba(6, 8, 12, ${aoAlpha * 0.48})`);
      aoGrad.addColorStop(1, 'rgba(6, 8, 12, 0)');
      ctx.fillStyle = aoGrad;
      ctx.beginPath();
      ctx.ellipse(contactScreenX, footY + 0.5, contactRx, contactRy, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws rock-steady, normal-proportioned, 100% MATTE rectangular glasses seated
 * squarely at eye level on the nose bridge. The side temple arm blends seamlessly
 * into the matte black face silhouette (zero visible line across the face).
 */
function drawProfileGlasses(
  ctx: CanvasRenderingContext2D,
  frame: NormalizedSilhouetteFrame,
  drawW: number,
  drawH: number
): void {
  const ga = frame.glassesAnchor;
  if (!ga) return;

  const localLeft = -drawW * frame.anchorX;
  const localTop = -drawH * frame.soleBottomY;

  const bridgeX = localLeft + ga.bridgeX * drawW;
  const eyeY = localTop + ga.eyeY * drawH;
  const headD = ga.headDepth * drawW;

  // Normal human-scale rectangular eyeglasses seated cleanly on the nose bridge at eye level
  const lensH = Math.max(4.2, headD * 0.195);
  const lensW = Math.max(3.0, headD * 0.135);
  // Protrude gently in front of the eye/nose-bridge notch so only the realistic
  // front lens contour is visible against the white backdrop while the temple blends into the head!
  const lensX = bridgeX - lensW * 0.58;
  const lensTop = eyeY - lensH * 0.45;

  ctx.save();

  // 1. Subtle muted matte dark lens tint (zero white shine, zero glare)
  ctx.fillStyle = 'rgba(48, 55, 66, 0.2)';
  ctx.beginPath();
  ctx.roundRect(lensX, lensTop, lensW, lensH, Math.max(0.9, lensH * 0.16));
  ctx.fill();

  // 2. Crisp matte obsidian rectangular frame contour blending cleanly into the face silhouette
  ctx.strokeStyle = '#06070a';
  ctx.lineWidth = Math.max(1.3, lensH * 0.18);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(lensX, lensTop, lensW, lensH, Math.max(0.9, lensH * 0.16));
  ctx.stroke();

  // 3. Seamless matte black temple root blending invisibly into the black head silhouette
  ctx.strokeStyle = '#06070a';
  ctx.lineWidth = Math.max(1.15, lensH * 0.15);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lensX + lensW * 0.85, lensTop + lensH * 0.24);
  ctx.lineTo(bridgeX + headD * 0.24, lensTop + lensH * 0.24);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a single normalized silhouette frame locked strictly to `(anchorScreenX, footY)`
 * so the lowest shoe sole pixel always meets the studio floor plane with zero gap.
 */
function drawNormalizedFrame(
  ctx: CanvasRenderingContext2D,
  frame: NormalizedSilhouetteFrame,
  anchorScreenX: number,
  footY: number,
  figH: number,
  alpha: number,
  scaleX = 1,
  scaleY = 1,
  tiltRad = 0,
  renderGlassesOverlay = false
): void {
  if (alpha <= 0.005) return;
  const aspect = frame.width / frame.height;
  const drawH = (figH / frame.soleBottomY) * scaleY;
  const drawW = drawH * aspect * (scaleX / scaleY);

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(anchorScreenX, footY);
  if (Math.abs(tiltRad) > 0.0005) {
    ctx.rotate(tiltRad);
  }
  ctx.drawImage(
    frame.canvas,
    -drawW * frame.anchorX,
    -drawH * frame.soleBottomY,
    drawW,
    drawH
  );

  if (renderGlassesOverlay) {
    drawProfileGlasses(ctx, frame, drawW, drawH);
  }

  ctx.restore();
}

function renderPhotorealisticSequence(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  state: TimelineState,
  pack: BondSilhouettePack
): void {
  const figH = radius * 1.48;
  const footY = cy + radius * 0.74;
  const xPos = cx + state.subjectOffsetX * radius * 1.02;
  const tTurn = state.turnAimProgress;

  // ---------------------------------------------------------------------------
  // PHASE A: RELAXED, UNHURRIED 8-BEAT TAILORED SUIT STROLL (Locked Ground & Head)
  // ---------------------------------------------------------------------------
  if (tTurn <= 0.02) {
    const walkCount = pack.walkFrames.length;
    const cyclePhase = state.walkCycle / (Math.PI * 2);
    const continuousIdx = cyclePhase * walkCount;
    const frameIdx = ((Math.floor(continuousIdx) % walkCount) + walkCount) % walkCount;
    const activeFrame = pack.walkFrames[frameIdx];

    // Rock-steady upright gentleman posture (no artificial vertical scale stretch so
    // the head and glasses never bounce up and down while shoes stay locked to footY!)
    const strideLean = -0.004 * state.walkIntensity;

    const aspect = activeFrame.width / activeFrame.height;
    const drawH = figH / activeFrame.soleBottomY;
    const drawW = drawH * aspect;

    // 1. Real top-left directional projected body shadow across the studio floor
    drawTopLeftProjectedBodyShadow(
      ctx,
      activeFrame,
      xPos,
      footY,
      drawW,
      drawH,
      state.subjectOpacity
    );

    // 2. Crisp tailored gentleman's suit silhouette + rock-steady matte profile glasses
    ctx.save();
    ctx.globalAlpha = state.subjectOpacity;
    drawNormalizedFrame(
      ctx,
      activeFrame,
      xPos,
      footY,
      figH,
      1,
      1,
      1,
      strideLean,
      true
    );
    ctx.restore();
    return;
  }

  // ---------------------------------------------------------------------------
  // PHASE B: SMOOTH, CLASSY GENTLEMAN PIVOT -> LOCKED HERO WALTHER PPK AIM
  // Glides continuously through all upright rotational poses turning directly
  // toward the camera: Halt -> Jacket Reach -> Smooth Draw -> Raise -> Front-On -> Hero Lock
  // ---------------------------------------------------------------------------
  const turnFrames = pack.turnFrames;
  const turnSequence: NormalizedSilhouetteFrame[] = [...turnFrames, pack.heroAimFrame];

  const maxIdx = Math.max(0, turnSequence.length - 1);
  // Subtle ease so he holds the classy front-on aim lock cleanly right before firing
  const seqPos = clamp01(tTurn / 0.94) * maxIdx;
  const idxA = Math.min(maxIdx, Math.floor(seqPos));
  const idxB = Math.min(maxIdx, idxA + 1);
  const frac = seqPos - idxA;
  // Tight optical motion-blur blend strictly at the end of each keyframe beat
  const rawBlend = clamp01((frac - 0.68) / 0.32);
  const blend = rawBlend * rawBlend * (3 - 2 * rawBlend);

  const frameA = turnSequence[idxA];
  const frameB = turnSequence[idxB];
  const dominantFrame = blend >= 0.5 ? frameB : frameA;
  const secondaryFrame = blend >= 0.5 ? frameA : frameB;
  const secondaryAlpha = blend >= 0.5 ? (1 - blend) * 0.72 : blend * 0.72;

  // Dynamic recoil kick when firing the Walther PPK + subtle rotational scale-in
  const recoilScale = 1 + state.gunRecoil * 0.042;
  const recoilTilt = -state.gunRecoil * 0.028;
  const heroScaleBoost = lerp(1.0, 1.042, clamp01((tTurn - 0.65) / 0.35));

  const effFigH = figH * heroScaleBoost;
  const domAspect = dominantFrame.width / dominantFrame.height;
  const domDrawH = (effFigH / dominantFrame.soleBottomY) * recoilScale;
  const domDrawW = domDrawH * domAspect;

  // 1. Real top-left directional projected body shadow locked to the dominant turn stance
  drawTopLeftProjectedBodyShadow(
    ctx,
    dominantFrame,
    xPos,
    footY,
    domDrawW,
    domDrawH,
    state.subjectOpacity
  );

  // 2. Crisp tailored suit silhouette with smooth optical micro-blend between adjacent turn beats
  ctx.save();
  ctx.globalAlpha = state.subjectOpacity;
  if (idxA !== idxB && secondaryAlpha > 0.02) {
    drawNormalizedFrame(
      ctx,
      secondaryFrame,
      xPos,
      footY,
      effFigH,
      secondaryAlpha,
      recoilScale,
      recoilScale,
      recoilTilt,
      false
    );
  }
  drawNormalizedFrame(
    ctx,
    dominantFrame,
    xPos,
    footY,
    effFigH,
    1,
    recoilScale,
    recoilScale,
    recoilTilt,
    false
  );
  ctx.restore();
}

/**
 * Delicate airy rising gunsmoke mist emerging directly from the dead-center
 * Walther PPK barrel tip aimed straight into the camera lens.
 */
function drawDelicateGunsmoke(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  p: number
): void {
  const fade = Math.sin(clamp01(p) * Math.PI) * 0.28;
  if (fade <= 0.005) return;

  // Exact muzzle origin on tailored-suit heroAimFrame (chin/eye line pointed straight at lens)
  const muzzleX = cx + radius * 0.015;
  const muzzleY = cy - radius * 0.56;

  ctx.save();
  for (let i = 0; i < 5; i++) {
    const t = clamp01(p - i * 0.07);
    if (t <= 0) continue;
    const puffX = muzzleX + Math.sin(t * 4.5 + i * 1.9) * radius * 0.07;
    const puffY = muzzleY - t * radius * (0.22 + i * 0.075);
    const puffR = radius * (0.045 + t * 0.13 + i * 0.015);
    const puffAlpha = fade * (1 - t * 0.72) * (1 - i * 0.12);

    const grad = ctx.createRadialGradient(puffX, puffY, 0, puffX, puffY, puffR);
    grad.addColorStop(0, `rgba(155, 165, 180, ${puffAlpha})`);
    grad.addColorStop(0.55, `rgba(188, 196, 208, ${puffAlpha * 0.42})`);
    grad.addColorStop(1, 'rgba(220, 226, 235, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(puffX, puffY, puffR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
