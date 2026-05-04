import { useEffect, useRef, useState } from 'react';
import './index.css';

/* ── Assets ─────────────────────────────────────────────────────────── */
const IMAGES = [
  ...Array.from({ length: 10 }, (_, i) => `/asset/50/Layer ${i + 41}.png`),
  ...Array.from({ length: 40 }, (_, i) => `/asset/50/Layer ${i + 1}.png`),
];

const TOTAL_FRAMES = 50;
const N = IMAGES.length; // 15

/* ── Stages ──────────────────────────────────────────────────────────── */
const STAGES = [
  { from: 0,     to: 0.125, label: 'INITIALISING',    sub: 'Ghost sketch forming…'      },
  { from: 0.125, to: 0.375, label: 'STRUCTURE',        sub: 'Outline & wireframe locked' },
  { from: 0.375, to: 0.625, label: 'MATERIALISING',    sub: 'Parts assembling in zero-g' },
  { from: 0.625, to: 0.875, label: 'TEXTURES & LIGHT', sub: 'Golden rim light engaged'   },
  { from: 0.875, to: 1.001, label: 'RENDER COMPLETE',  sub: 'Premium sneaker – final'    },
];

/* ── Easing ──────────────────────────────────────────────────────────── */
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

/* ── Static data ─────────────────────────────────────────────────────── */
const PARTICLES = Array.from({ length: 65 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  size: Math.random() * 3 + 1,
  dur: Math.random() * 10 + 7,
  delay: Math.random() * -14,
  gold: i % 3 === 0,
  drift: (Math.random() - 0.5) * 50,
}));

const DEBRIS = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  x: 25 + Math.random() * 50,
  y: 15 + Math.random() * 70,
  w: Math.random() * 20 + 4,
  h: Math.random() * 5 + 1.5,
  angle: Math.random() * 360,
  dur: Math.random() * 5 + 3,
  delay: Math.random() * 4,
}));

/* ── Main App ────────────────────────────────────────────────────────── */
export default function App() {
  // p = smooth lerped progress (0–1) driven by rAF loop
  const [p, setP] = useState(0);

  // refs – no re-render needed for scroll target
  const scrollTarget  = useRef(0); // raw from scroll events
  const smoothP       = useRef(0); // current lerped value
  const rafId         = useRef(null);

  // Crossfade: track which of 2 image slots is "front"
  const [front, setFront]   = useState(0); // 0 or 1
  const [imgs, setImgs]     = useState([IMAGES[0], IMAGES[0]]);
  const lastImgIdx          = useRef(0);

  /* ── Preload ── */
  useEffect(() => {
    IMAGES.forEach((src) => { const i = new Image(); i.src = src; });
  }, []);

  /* ── Scroll listener → update target ── */
  useEffect(() => {
    function onScroll() {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollTarget.current = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* ── rAF loop: lerp smoothP toward scrollTarget ── */
  useEffect(() => {
    function tick() {
      // lerp factor: lowered to 0.04 for buttery smoothness
      smoothP.current = lerp(smoothP.current, scrollTarget.current, 0.04);

      // Only update React state if value changed meaningfully
      if (Math.abs(smoothP.current - p) > 0.0002) {
        setP(smoothP.current);
      }

      rafId.current = requestAnimationFrame(tick);
    }
    rafId.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId.current);
  }, []); // eslint-disable-line

  /* ── Crossfade when image index changes ── */
  const imgIdx = Math.min(Math.floor(p * N), N - 1);
  useEffect(() => {
    if (imgIdx === lastImgIdx.current) return;
    lastImgIdx.current = imgIdx;
    const newFront = 1 - front;
    setImgs((prev) => {
      const next = [...prev];
      next[newFront] = IMAGES[imgIdx];
      return next;
    });
    setFront(newFront);
  }, [imgIdx]); // eslint-disable-line

  /* ── Derived visuals ── */
  const frame = Math.round(p * TOTAL_FRAMES);
  const stage = STAGES.find((s) => p >= s.from && p < s.to) ?? STAGES[STAGES.length - 1];

  // Keep the shoe in the middle horizontally
  let tx = 0;

  const ty    = Math.sin(p * Math.PI * 10) * (p < 0.875 ? 12 : 5);
  const scale = 0.72 + easeInOutCubic(p) * 0.28;
  const glow  = Math.max(0, (p - 0.5) / 0.5);
  const bri   = (0.55 + easeInOutCubic(p) * 0.45).toFixed(3);
  const sat   = (0.3  + glow * 0.7).toFixed(3);
  const glowPx    = Math.round(glow * 55);
  const glowAlpha = (glow * 0.55).toFixed(3);
  const hintOpacity = Math.max(0, 1 - p * 15).toFixed(3);
  const debrisVis   = p > 0.375 && p < 0.875;

  const imgFilter = `
    drop-shadow(0 30px 60px rgba(0,0,0,0.85))
    drop-shadow(0 0 ${glowPx}px rgba(212,175,55,${glowAlpha}))
    brightness(${bri})
    saturate(${sat})
  `;

  return (
    <>
      {/* Background FX */}
      <div className="bg-scene" aria-hidden="true">
        <div className="vignette" />
        <div className="spotlight-top" />
        <div className="golden-haze"   style={{ opacity: glow * 0.42 }} />
        <div className="floor-reflect" style={{ opacity: 0.18 + glow * 0.42 }} />
      </div>

      {/* Particles */}
      <div className="particles-layer" aria-hidden="true">
        {PARTICLES.map((pt) => (
          <span
            key={pt.id}
            className={`pt${pt.gold ? ' pt--gold' : ''}`}
            style={{
              left: `${pt.x}vw`,
              width: pt.size,
              height: pt.size,
              '--dur':   `${pt.dur}s`,
              '--delay': `${pt.delay}s`,
              '--drift': `${pt.drift}px`,
              opacity: 0.15 + glow * 0.55,
            }}
          />
        ))}
      </div>

      {/* Debris */}
      <div
        className="debris-layer"
        aria-hidden="true"
        style={{ opacity: debrisVis ? 1 : 0, transition: 'opacity 0.8s ease' }}
      >
        {DEBRIS.map((d) => (
          <span
            key={d.id}
            className="debris"
            style={{
              left:   `${d.x}vw`,
              top:    `${d.y}vh`,
              width:   d.w,
              height:  d.h,
              '--angle': `${d.angle}deg`,
              '--dur':   `${d.dur}s`,
              '--delay': `${d.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Scroll driver */}
      <div className="scroll-driver">
        <div className="sticky-stage">

          {/* Sneaker — smooth CSS transition on transform */}
          <div
            className="sneaker-wrap"
            style={{
              transform: `translateX(${tx}vw) translateY(${ty}px) scale(${scale})`,
              willChange: 'transform',
            }}
          >
            <div
              className="rim-halo"
              style={{ opacity: glow, transform: `scale(${0.8 + glow * 0.4})` }}
            />

            {/* Two-slot crossfade */}
            {[0, 1].map((slot) => (
              <img
                key={slot}
                src={imgs[slot]}
                alt="Futuristic sneaker assembly"
                className="sneaker-img"
                style={{
                  filter:    imgFilter,
                  opacity:   front === slot ? 1 : 0,
                  transition: 'opacity 0.08s linear',
                  position:  slot === 0 ? 'relative' : 'absolute',
                  top: 0, left: 0,
                  willChange: 'opacity, filter',
                }}
              />
            ))}
          </div>

          {/* HUD */}
          <div className="hud" aria-live="polite">
            <div className="hud__stage">{stage.label}</div>
            <div className="hud__sub">{stage.sub}</div>
            <div className="hud__frame">
              FRAME {String(frame).padStart(2, '0')} / {TOTAL_FRAMES}
            </div>
          </div>

          {/* Progress bar */}
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${p * 100}%` }} />
            <div className="progress-dot"  style={{ left:  `${p * 100}%` }} />
          </div>

          {/* Scroll hint */}
          <div className="scroll-hint" style={{ opacity: hintOpacity }}>
            <span className="scroll-hint__line" />
            <span>SCROLL TO BUILD</span>
          </div>

        </div>
      </div>
    </>
  );
}
