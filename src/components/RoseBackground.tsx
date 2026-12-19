import { useEffect, useRef } from 'react';
import { initRoseMotion } from '../utils/roseMotion';

interface RoseBackgroundProps {
  variant: 'home' | 'inner';
  isDark: boolean;
}

const PETALS = [
  { left: '8%', size: 13, duration: '18s', delay: '-2s', opacity: 0.32, color: '#8E2C4A' },
  { left: '17%', size: 10, duration: '22s', delay: '-9s', opacity: 0.26, color: '#B8628F' },
  { left: '26%', size: 15, duration: '16s', delay: '-5s', opacity: 0.34, color: '#5A1A2B' },
  { left: '35%', size: 11, duration: '21s', delay: '-14s', opacity: 0.28, color: '#B8628F' },
  { left: '46%', size: 14, duration: '19s', delay: '-7s', opacity: 0.36, color: '#8E2C4A' },
  { left: '57%', size: 10, duration: '24s', delay: '-12s', opacity: 0.25, color: '#5A1A2B' },
  { left: '68%', size: 16, duration: '17s', delay: '-3s', opacity: 0.32, color: '#B8628F' },
  { left: '78%', size: 12, duration: '20s', delay: '-11s', opacity: 0.3, color: '#8E2C4A' },
  { left: '87%', size: 14, duration: '15s', delay: '-6s', opacity: 0.32, color: '#5A1A2B' },
  { left: '93%', size: 11, duration: '23s', delay: '-16s', opacity: 0.26, color: '#B8628F' },
];

export function RoseBackground({ variant, isDark }: RoseBackgroundProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const roseRef = useRef<HTMLDivElement>(null);

  const isHome = variant === 'home';
  const baseOpacity = isDark ? (isHome ? 0.42 : 0.18) : isHome ? 0.92 : 0.25;

  useEffect(() => {
    const root = rootRef.current;
    const paper = paperRef.current;
    const rose = roseRef.current;
    if (!root || !paper || !rose) return;

    return initRoseMotion({
      root,
      paper,
      rose,
      baseOpacity,
    });
  }, [baseOpacity, variant]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="rose-bg-root pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#F5F3EE] select-none dark:bg-[#1E181B]"
    >
      {/* Layer 1: Cream paper texture */}
      <div
        ref={paperRef}
        className="absolute -inset-3 bg-cover bg-center will-change-transform dark:opacity-10"
        style={{ backgroundImage: 'url(`${import.meta.env.BASE_URL}assets/paper-texture.webp`)}}
      />

      {/* Layer 2: Full bloom rose positioned higher on home, lower-right & faded on inner pages */}
      <div
        className={
          isHome
            ? 'absolute inset-x-0 bottom-[14vh] flex justify-center md:bottom-[8vh]'
            : 'absolute bottom-[3vh] right-[2vw] flex justify-end'
        }
      >
        <div
          ref={roseRef}
          style={{ opacity: baseOpacity }}
          className={
            isHome
              ? 'w-full max-w-[780px] origin-center will-change-[transform,opacity] md:w-[60vw]'
              : 'w-[44vw] max-w-[340px] origin-bottom-right will-change-[transform,opacity] md:w-[26vw]'
          }
        >
          <picture>
            <source srcSet={`${import.meta.env.BASE_URL}assets/rose-full-bloom.webp`} type="image/webp" />
            <img
             src={`${import.meta.env.BASE_URL}assets/rose-full-bloom.png`}
              width={564}
              height={423}
              alt=""
              decoding="async"
              className="block h-auto w-full select-none"
            />
          </picture>
        </div>
      </div>

      {/* Layer 3: Subtle floating rose petals */}
      <div className="rose-petals-layer absolute inset-0 overflow-hidden">
        {PETALS.map((petal, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            width={petal.size}
            height={petal.size}
            className="rose-petal absolute -top-8"
            style={
              {
                left: petal.left,
                '--petal-opacity': petal.opacity * (isDark ? 0.3 : isHome ? 0.65 : 0.25),
                animationDuration: petal.duration,
                animationDelay: petal.delay,
              } as React.CSSProperties
            }
          >
            <path
              d="M12 2C16.8 5.2 19.5 10.6 17.6 16.2C16.1 20.5 11.4 22.2 8.2 19.8C4.8 17.2 4.6 11.2 7.5 6.8C8.8 4.8 10.3 3.2 12 2Z"
              fill={petal.color}
            />
          </svg>
        ))}
      </div>
    </div>
  );
}
