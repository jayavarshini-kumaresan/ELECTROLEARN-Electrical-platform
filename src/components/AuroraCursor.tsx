import { useEffect, useRef } from 'react';

interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseColor(value: string): RgbaColor | null {
  const match = value.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
  if (!match) return null;
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] === undefined ? 1 : Number(match[4]),
  };
}

function isDarkSurface(el: Element | null): boolean {
  let node: Element | null = el;
  while (node) {
    const explicit = node.getAttribute('data-cursor-theme');
    if (explicit === 'dark') return true;
    if (explicit === 'light') return false;

    const tag = node.tagName.toLowerCase();
    // Dark photographic hero or schematic SVG canvases inside espresso panels
    if (node.classList.contains('hero-showcase-frame')) return true;
    if (node.classList.contains('aurora-btn-primary')) return true;
    if (tag === 'svg' && node.closest('[data-cursor-theme="dark"]')) return true;

    const style = window.getComputedStyle(node);
    const bg = parseColor(style.backgroundColor);
    if (bg && bg.a >= 0.45) {
      // Relative luminance (Rec. 709)
      const lum = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
      return lum < 0.48;
    }
    node = node.parentElement;
  }
  return false; // Default Warm White canvas is light
}

/**
 * Dual-ring magnetic, contrast-adaptive custom cursor with slow orbital accent,
 * interactive hover ("VIEW" badge on component cards), subtle click ripple,
 * and gentle magnetic pull on primary buttons.
 *
 * - Disabled on mobile/touch devices and when prefers-reduced-motion is set.
 * - Never blocks clicks, selection, scrolling, or keyboard focus.
 */
export function AuroraCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const viewLabelRef = useRef<HTMLSpanElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);
  const rippleHostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const viewLabel = viewLabelRef.current;
    const orbit = orbitRef.current;
    const rippleHost = rippleHostRef.current;
    if (!dot || !ring || !viewLabel || !orbit || !rippleHost) return;

    let rafId: number | null = null;
    let visible = false;
    let pointerX = -100;
    let pointerY = -100;
    let ringX = -100;
    let ringY = -100;
    let ringSize = 32;
    let targetRingSize = 32;
    let dotScale = 1;
    let targetDotScale = 1;
    let orbitAngle = 0;
    let orbitSpeed = 0.016;
    let darkBg = false;
    let hoverMode: 'default' | 'interactive' | 'view' = 'default';
    let lastSampleTime = 0;
    let activeMagnet: HTMLElement | null = null;
    let lastMoveTime = 0;

    const applyPalette = () => {
      // Adaptive contrast colors strictly from the Pale Rose / Umber Brown palette
      const mainColor = darkBg ? '#FAF7F5' : '#493632'; // Warm White on dark, Dark Mocha on light
      const accentColor = darkBg ? '#D6ADAD' : '#5F4E4A'; // Pale Rose on dark, Umber Brown on light
      const ringBg =
        hoverMode === 'view'
          ? darkBg
            ? 'rgba(214, 173, 173, 0.94)'
            : 'rgba(95, 78, 74, 0.92)'
          : hoverMode === 'interactive'
            ? darkBg
              ? 'rgba(214, 173, 173, 0.16)'
              : 'rgba(95, 78, 74, 0.1)'
            : 'transparent';
      const ringBorder =
        hoverMode === 'view'
          ? darkBg
            ? 'rgba(250, 247, 245, 0.65)'
            : 'rgba(235, 213, 210, 0.8)'
          : darkBg
            ? 'rgba(214, 173, 173, 0.72)'
            : 'rgba(95, 78, 74, 0.56)';
      const viewText = darkBg ? '#241F1E' : '#FAF7F5';
      const glow =
        hoverMode === 'interactive'
          ? darkBg
            ? '0 0 18px rgba(214, 173, 173, 0.28)'
            : '0 0 18px rgba(95, 78, 74, 0.18)'
          : hoverMode === 'view'
            ? '0 10px 26px rgba(36, 31, 30, 0.22)'
            : 'none';

      dot.style.backgroundColor = mainColor;
      ring.style.borderColor = ringBorder;
      ring.style.backgroundColor = ringBg;
      ring.style.boxShadow = glow;
      orbit.style.backgroundColor = accentColor;
      viewLabel.style.color = viewText;
      viewLabel.style.opacity = hoverMode === 'view' ? '1' : '0';
      viewLabel.style.transform = hoverMode === 'view' ? 'scale(1)' : 'scale(0.8)';
    };

    const releaseMagnet = () => {
      if (activeMagnet) {
        activeMagnet.style.transform = '';
        activeMagnet = null;
      }
    };

    const sampleContext = (x: number, y: number, target: EventTarget | null) => {
      const el = (target instanceof Element ? target : null) || document.elementFromPoint(x, y);
      const nextDark = isDarkSurface(el);

      let nextMode: 'default' | 'interactive' | 'view' = 'default';
      if (el) {
        if (el.closest('[data-cursor="view"]')) {
          nextMode = 'view';
        } else if (
          el.closest('button, a, [role="button"], input[type="range"], input[type="checkbox"], select, label[for]')
        ) {
          nextMode = 'interactive';
        }
      }

      if (nextDark !== darkBg || nextMode !== hoverMode) {
        darkBg = nextDark;
        hoverMode = nextMode;
        targetRingSize = hoverMode === 'view' ? 68 : hoverMode === 'interactive' ? 46 : 32;
        targetDotScale = hoverMode === 'view' ? 0 : hoverMode === 'interactive' ? 0.52 : 1;
        applyPalette();
      }
    };

    const render = () => {
      const now = performance.now();
      // Smooth delayed trailing for the outer ring
      ringX += (pointerX - ringX) * 0.16;
      ringY += (pointerY - ringY) * 0.16;
      ringSize += (targetRingSize - ringSize) * 0.18;
      dotScale += (targetDotScale - dotScale) * 0.22;

      // Subtle slow orbit speed increases slightly only while actively moving
      const moving = now - lastMoveTime < 280;
      const desiredSpeed = hoverMode === 'view' ? 0.008 : moving ? 0.022 : 0.008;
      orbitSpeed += (desiredSpeed - orbitSpeed) * 0.06;
      orbitAngle += orbitSpeed;

      const orbitRadius = ringSize * 0.5 + 3;
      const ox = ringX + Math.cos(orbitAngle) * orbitRadius;
      const oy = ringY + Math.sin(orbitAngle) * orbitRadius;

      const op = visible ? '1' : '0';
      dot.style.opacity = hoverMode === 'view' ? '0' : op;
      ring.style.opacity = op;
      orbit.style.opacity = hoverMode === 'view' ? '0' : visible ? '0.88' : '0';

      dot.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%) scale(${dotScale.toFixed(3)})`;
      ring.style.width = `${ringSize.toFixed(1)}px`;
      ring.style.height = `${ringSize.toFixed(1)}px`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      orbit.style.transform = `translate3d(${ox}px, ${oy}px, 0) translate(-50%, -50%)`;

      if (visible) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    };

    const startLoop = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const onMove = (e: MouseEvent) => {
      if (!visible) {
        ringX = e.clientX;
        ringY = e.clientY;
        visible = true;
        applyPalette();
      }
      pointerX = e.clientX;
      pointerY = e.clientY;
      lastMoveTime = performance.now();

      // Throttle elementFromPoint/luminance checks for lightweight 60fps
      if (lastMoveTime - lastSampleTime > 40) {
        lastSampleTime = lastMoveTime;
        sampleContext(e.clientX, e.clientY, e.target);
      }

      // Subtle magnetic response on primary buttons (max ~4.5px shift)
      const magEl = e.target instanceof Element ? e.target.closest<HTMLElement>('.aurora-btn-primary, [data-magnetic]') : null;
      if (magEl && !magEl.hasAttribute('disabled')) {
        if (activeMagnet && activeMagnet !== magEl) {
          activeMagnet.style.transform = '';
        }
        activeMagnet = magEl;
        const rect = magEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = Math.max(-5, Math.min(5, (e.clientX - cx) * 0.08));
        const dy = Math.max(-4, Math.min(4, (e.clientY - cy) * 0.08));
        magEl.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
      } else {
        releaseMagnet();
      }

      startLoop();
    };

    const onDown = (e: MouseEvent) => {
      sampleContext(e.clientX, e.clientY, e.target);
      const ripple = document.createElement('span');
      ripple.className = 'cursor-ripple pointer-events-none fixed rounded-full';
      const rippleColor = darkBg ? 'rgba(214, 173, 173, 0.72)' : 'rgba(95, 78, 74, 0.45)';
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;
      ripple.style.width = '44px';
      ripple.style.height = '44px';
      ripple.style.border = `1.5px solid ${rippleColor}`;
      ripple.style.backgroundColor = darkBg ? 'rgba(250, 247, 245, 0.08)' : 'rgba(214, 173, 173, 0.16)';
      rippleHost.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 540);
    };

    const onLeave = () => {
      visible = false;
      releaseMagnet();
      dot.style.opacity = '0';
      ring.style.opacity = '0';
      orbit.style.opacity = '0';
    };

    applyPalette();
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    document.addEventListener('mouseleave', onLeave, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      releaseMagnet();
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      document.removeEventListener('mouseleave', onLeave);
      rippleHost.innerHTML = '';
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] hidden lg:block">
      <div ref={rippleHostRef} className="pointer-events-none fixed inset-0" />
      <div
        ref={ringRef}
        className="pointer-events-none fixed left-0 top-0 flex items-center justify-center rounded-full border transition-[background-color,border-color,box-shadow,opacity] duration-200"
        style={{ width: 32, height: 32, opacity: 0, willChange: 'transform, width, height' }}
      >
        <span
          ref={viewLabelRef}
          className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] transition-[opacity,transform,color] duration-200"
          style={{ opacity: 0, transform: 'scale(0.8)' }}
        >
          VIEW
        </span>
      </div>
      <div
        ref={orbitRef}
        className="pointer-events-none fixed left-0 top-0 h-[4px] w-[4px] rounded-full transition-[background-color,opacity] duration-200"
        style={{ opacity: 0, willChange: 'transform' }}
      />
      <div
        ref={dotRef}
        className="pointer-events-none fixed left-0 top-0 h-[6px] w-[6px] rounded-full transition-[background-color,opacity] duration-200"
        style={{ opacity: 0, willChange: 'transform' }}
      />
    </div>
  );
}
