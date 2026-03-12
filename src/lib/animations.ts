// ─────────────────────────────────────────────
// Clarix — Apple-Style Motion System
// ─────────────────────────────────────────────

export const motionSystem = `
  /* ── Core Timing Functions ── */
  :root {
    --ease-spring:    cubic-bezier(0.175, 0.885, 0.32, 1.275);
    --ease-out-expo:  cubic-bezier(0.16, 1, 0.3, 1);
    --ease-out-quart: cubic-bezier(0.25, 1, 0.5, 1);
    --ease-in-out:    cubic-bezier(0.45, 0, 0.55, 1);
    --ease-elastic:   cubic-bezier(0.68, -0.55, 0.265, 1.55);
  }

  /* ── Soft Fade In ── */
  @keyframes softFadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }

  /* ── Subtle Fade Out ── */
  @keyframes subtleFadeOut {
    from { opacity: 1; }
    to   { opacity: 0; }
  }

  /* ── Spring Expand ── */
  @keyframes springExpand {
    0%   { transform: scale(0.92); opacity: 0; }
    60%  { transform: scale(1.02); opacity: 1; }
    100% { transform: scale(1);    opacity: 1; }
  }

  /* ── Spring Collapse ── */
  @keyframes springCollapse {
    0%   { transform: scale(1);    opacity: 1; }
    100% { transform: scale(0.92); opacity: 0; }
  }

  /* ── Gentle Scale In ── */
  @keyframes gentleScaleIn {
    from { transform: scale(0.96); opacity: 0; }
    to   { transform: scale(1);    opacity: 1; }
  }

  /* ── Ease Slide In ── */
  @keyframes easeSlideIn {
    from { transform: translateY(16px); opacity: 0; }
    to   { transform: translateY(0);    opacity: 1; }
  }

  /* ── Ease Slide Out ── */
  @keyframes easeSlideOut {
    from { transform: translateY(0);    opacity: 1; }
    to   { transform: translateY(16px); opacity: 0; }
  }

  /* ── Content Reveal ── */
  @keyframes contentReveal {
    from { transform: translateY(24px) scale(0.98); opacity: 0; filter: blur(4px); }
    to   { transform: translateY(0)    scale(1);    opacity: 1; filter: blur(0);   }
  }

  /* ── Card Stagger In ── */
  @keyframes cardStaggerIn {
    from { transform: translateY(20px); opacity: 0; }
    to   { transform: translateY(0);    opacity: 1; }
  }

  /* ── Card Soft Lift ── */
  @keyframes cardSoftLift {
    from { transform: translateY(0)   scale(1);    box-shadow: none; }
    to   { transform: translateY(-3px) scale(1.01); box-shadow: 0 12px 40px rgba(0,0,0,0.3); }
  }

  /* ── Number Count Up ── */
  @keyframes numberCountEase {
    from { transform: translateY(8px);  opacity: 0; }
    to   { transform: translateY(0);    opacity: 1; }
  }

  /* ── Data Pulse ── */
  @keyframes dataPulse {
    0%, 100% { opacity: 1;    transform: scale(1);    }
    50%       { opacity: 0.6; transform: scale(0.97); }
  }

  /* ── Line Draw ── */
  @keyframes lineDraw {
    from { stroke-dashoffset: 1000; opacity: 0; }
    to   { stroke-dashoffset: 0;    opacity: 1; }
  }

  /* ── Bar Grow ── */
  @keyframes barGrow {
    from { transform: scaleY(0); transform-origin: bottom; opacity: 0; }
    to   { transform: scaleY(1); transform-origin: bottom; opacity: 1; }
  }

  /* ── Ring Progress Draw ── */
  @keyframes ringProgressDraw {
    from { stroke-dashoffset: 440; }
    to   { stroke-dashoffset: var(--progress); }
  }

  /* ── Chart Stagger Reveal ── */
  @keyframes chartStaggerReveal {
    from { transform: scaleY(0) translateY(10px); opacity: 0; }
    to   { transform: scaleY(1) translateY(0);    opacity: 1; }
  }

  /* ── Hover Soft Highlight ── */
  @keyframes hoverSoftHighlight {
    from { background: rgba(255,255,255,0.03); }
    to   { background: rgba(99,102,241,0.08);  }
  }

  /* ── Hover Elevation ── */
  @keyframes hoverElevation {
    from { transform: translateY(0);    box-shadow: none; }
    to   { transform: translateY(-2px); box-shadow: 0 8px 30px rgba(0,0,0,0.25); }
  }

  /* ── Focus Ring Glow ── */
  @keyframes focusRingGlow {
    0%,100% { box-shadow: 0 0 0 0px rgba(99,102,241,0.4); }
    50%      { box-shadow: 0 0 0 4px rgba(99,102,241,0.2); }
  }

  /* ── List Stagger Reveal ── */
  @keyframes listStaggerReveal {
    from { transform: translateX(-12px); opacity: 0; }
    to   { transform: translateX(0);     opacity: 1; }
  }

  /* ── Row Slide Fade ── */
  @keyframes rowSlideFade {
    from { transform: translateX(-8px); opacity: 0; }
    to   { transform: translateX(0);    opacity: 1; }
  }

  /* ── Skeleton Fade ── */
  @keyframes skeletonFade {
    0%, 100% { opacity: 0.4; }
    50%       { opacity: 0.8; }
  }

  /* ── Shimmer Sweep ── */
  @keyframes shimmerSweep {
    0%   { background-position: -200% 0; }
    100% { background-position:  200% 0; }
  }

  /* ── State Crossfade ── */
  @keyframes stateCrossfade {
    from { opacity: 0; transform: scale(0.98); }
    to   { opacity: 1; transform: scale(1);    }
  }

  /* ── Blur Fade In ── */
  @keyframes blurFadeIn {
    from { opacity: 0; filter: blur(8px);  transform: scale(0.98); }
    to   { opacity: 1; filter: blur(0px);  transform: scale(1);    }
  }

  /* ── Elastic Settle ── */
  @keyframes elasticSettle {
    0%   { transform: scale(0.8);    opacity: 0; }
    50%  { transform: scale(1.05);   opacity: 1; }
    75%  { transform: scale(0.97);   opacity: 1; }
    100% { transform: scale(1);      opacity: 1; }
  }

  /* ── Momentum Scroll ── */
  * { scroll-behavior: smooth; }

  /* ── Page Transition ── */
  @keyframes pageEnter {
    from { opacity: 0; transform: translateY(12px) scale(0.99); filter: blur(2px); }
    to   { opacity: 1; transform: translateY(0)    scale(1);    filter: blur(0);   }
  }

  /* ── Toast Slide In ── */
  @keyframes toastSlideIn {
    from { transform: translateX(120%); opacity: 0; }
    to   { transform: translateX(0);    opacity: 1; }
  }

  /* ── Toast Slide Out ── */
  @keyframes toastSlideOut {
    from { transform: translateX(0);    opacity: 1; }
    to   { transform: translateX(120%); opacity: 0; }
  }

  /* ── Depth Parallax subtle ── */
  @keyframes depthParallax {
    from { transform: translateY(-6px); }
    to   { transform: translateY(6px);  }
  }

  /* ── Cursor Affordance ── */
  @keyframes cursorAffordance {
    0%,100% { transform: scale(1);    }
    50%      { transform: scale(1.08); }
  }

  /* ── Focus Glow ── */
  @keyframes focusGlow {
    0%,100% { box-shadow: 0 0 0 0 rgba(99,102,241,0); }
    50%      { box-shadow: 0 0 20px 4px rgba(99,102,241,0.25); }
  }
`

// ─────────────────────────────────────────────
// Animation helper classes
// ─────────────────────────────────────────────
export const animate = {
  softFadeIn:       'animation: softFadeIn 0.4s var(--ease-out-expo) both',
  springExpand:     'animation: springExpand 0.5s var(--ease-spring) both',
  gentleScaleIn:    'animation: gentleScaleIn 0.35s var(--ease-out-expo) both',
  easeSlideIn:      'animation: easeSlideIn 0.4s var(--ease-out-expo) both',
  contentReveal:    'animation: contentReveal 0.5s var(--ease-out-expo) both',
  blurFadeIn:       'animation: blurFadeIn 0.5s var(--ease-out-expo) both',
  elasticSettle:    'animation: elasticSettle 0.6s var(--ease-spring) both',
  pageEnter:        'animation: pageEnter 0.45s var(--ease-out-expo) both',
  toastSlideIn:     'animation: toastSlideIn 0.35s var(--ease-spring) both',
  toastSlideOut:    'animation: toastSlideOut 0.25s var(--ease-in-out) both',
  listStaggerReveal: (i: number) => `animation: listStaggerReveal 0.4s var(--ease-out-expo) ${i * 0.05}s both`,
  cardStaggerIn:    (i: number) => `animation: cardStaggerIn 0.45s var(--ease-out-expo) ${i * 0.06}s both`,
  barGrow:          (i: number) => `animation: barGrow 0.6s var(--ease-spring) ${i * 0.08}s both`,
  shimmerSweep:     'background: linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.09) 50%, rgba(255,255,255,0.04) 75%); background-size: 200% 100%; animation: shimmerSweep 1.6s infinite',
}