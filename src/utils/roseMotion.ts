export interface RoseMotionElements {
  root: HTMLElement;
  paper: HTMLElement;
  rose: HTMLElement;
  baseOpacity: number;
}

export function initRoseMotion({ root, paper, rose, baseOpacity }: RoseMotionElements): () => void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    rose.style.opacity = String(baseOpacity);
    rose.style.transform = 'translate3d(0, 0, 0) scale(1)';
    paper.style.transform = 'translate3d(0, 0, 0)';
    return () => {};
  }

  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  let rafId = 0;
  let listenersAttached = false;
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let scrollY = window.scrollY || 0;
  const startTime = performance.now();

  const onMouseMove = (e: MouseEvent) => {
    targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  const onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    targetX = (t.clientX / window.innerWidth - 0.5) * 0.9;
    targetY = (t.clientY / window.innerHeight - 0.5) * 0.9;
  };
  const onScroll = () => {
    scrollY = window.scrollY || 0;
  };

  const attachListeners = () => {
    if (listenersAttached) return;
    listenersAttached = true;
    window.addEventListener(isCoarse ? 'touchmove' : 'mousemove', isCoarse ? (onTouchMove as EventListener) : (onMouseMove as EventListener), { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
  };
  const detachListeners = () => {
    if (!listenersAttached) return;
    listenersAttached = false;
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('scroll', onScroll);
  };

  const renderFrame = (now: number) => {
    const elapsed = now - startTime;
    const introEase = 1 - Math.pow(1 - Math.min(1, elapsed / 1200), 3);
    if (isCoarse) {
      targetX *= 0.96;
      targetY *= 0.96;
    }
    currentX += (targetX - currentX) * 0.06;
    currentY += (targetY - currentY) * 0.06;

    const breatheWave = Math.sin((elapsed / 10500) * Math.PI * 2);
    const scale = 1.015 + breatheWave * 0.015;
    const roseX = -currentX * 14;
    const roseY = -currentY * 10 + breatheWave * 6 + (1 - introEase) * 22 + Math.min(140, scrollY * 0.2);
    const roseRot = -currentX * 1.5;

    paper.style.transform = `translate3d(${(-currentX * 3.5).toFixed(2)}px, ${(-currentY * 3.5).toFixed(2)}px, 0)`;
    rose.style.transform = `translate3d(${roseX.toFixed(2)}px, ${roseY.toFixed(2)}px, 0) rotate(${roseRot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    rose.style.opacity = (baseOpacity * introEase * Math.max(0.55, 1 - scrollY / 1600)).toFixed(3);
    rafId = window.requestAnimationFrame(renderFrame);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      root.dataset.paused = 'true';
      detachListeners();
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    } else {
      delete root.dataset.paused;
      attachListeners();
      if (!rafId) rafId = window.requestAnimationFrame(renderFrame);
    }
  };

  document.addEventListener('visibilitychange', onVisibilityChange);
  if (!document.hidden) {
    attachListeners();
    rafId = window.requestAnimationFrame(renderFrame);
  } else {
    root.dataset.paused = 'true';
  }

  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    detachListeners();
    window.cancelAnimationFrame(rafId);
  };
}
