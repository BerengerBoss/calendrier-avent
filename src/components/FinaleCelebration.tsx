import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { RotateCcw, X } from 'lucide-react';

interface FinaleCelebrationProps {
  firstName?: string;
  openedCount: number;
  totalCount: number;
  quizScore: { correct: number; total: number };
  onClose: () => void;
}

const COLORS = ['#D9A441', '#F2C96B', '#A8201A', '#FBF6EC', '#1F5A43'];

/** Full-page thank-you show, triggered by the last tile of the calendar. */
export const FinaleCelebration: React.FC<FinaleCelebrationProps> = ({
  firstName,
  openedCount,
  totalCount,
  quizScore,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timers = useRef<number[]>([]);
  const [run, setRun] = useState(0); // bump to replay

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const play = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const fire = confetti.create(canvas, { resize: true, useWorker: true });
    fire.reset();
    clearTimers();
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

    if (reduced) {
      fire({ particleCount: 80, spread: 100, origin: { y: 0.6 }, colors: COLORS, disableForReducedMotion: false });
      return;
    }

    // 1. Opening blast from the bottom
    at(150, () => {
      fire({ particleCount: 160, spread: 100, startVelocity: 62, origin: { x: 0.5, y: 1 }, colors: COLORS, shapes: ['star', 'circle'], scalar: 1.25 });
    });
    // 2. Side cannons
    for (let i = 0; i < 6; i++) {
      at(500 + i * 180, () => {
        fire({ particleCount: 45, angle: 60, spread: 60, startVelocity: 70, origin: { x: 0, y: 0.85 }, colors: COLORS });
        fire({ particleCount: 45, angle: 120, spread: 60, startVelocity: 70, origin: { x: 1, y: 0.85 }, colors: COLORS });
      });
    }
    // 3. Fireworks all over the sky
    for (let i = 0; i < 14; i++) {
      at(1700 + i * 380, () => {
        const x = 0.12 + Math.random() * 0.76;
        const y = 0.12 + Math.random() * 0.35;
        fire({
          particleCount: 90,
          spread: 360,
          startVelocity: 28 + Math.random() * 10,
          gravity: 0.7,
          ticks: 180,
          origin: { x, y },
          colors: [COLORS[i % COLORS.length], '#FBF6EC', '#F2C96B'],
          shapes: i % 3 === 0 ? ['star'] : ['circle', 'star'],
          scalar: 1.1,
        });
      });
    }
    // 4. Golden snowfall to finish
    const end = 7500 + 6000;
    const snow = () => {
      fire({
        particleCount: 3,
        startVelocity: 0,
        ticks: 320,
        gravity: 0.35,
        drift: Math.random() - 0.5,
        origin: { x: Math.random(), y: -0.05 },
        colors: ['#FBF6EC', '#F2C96B'],
        shapes: ['circle'],
        scalar: 0.9,
      });
    };
    for (let t = 7500; t < end; t += 120) at(t, snow);
  }, []);

  useEffect(() => {
    play();
    return clearTimers;
  }, [play, run]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const icon = `${import.meta.env.BASE_URL}icon-512.png`;
  // Title size follows the text length so "Merci Prénom !" always fits on screen
  const name = (firstName ?? '').trim();
  const titleChars = `Merci ${name} !`.length;
  const titleSize = `clamp(40px, ${(150 / titleChars).toFixed(2)}vw, 180px)`;
  const quizPct = quizScore.total > 0 ? Math.round((quizScore.correct / quizScore.total) * 100) : null;

  return (
    <div
      key={run}
      role="dialog"
      aria-modal="true"
      aria-label="Merci d’avoir participé"
      className="fixed inset-0 z-[95] overflow-y-auto finale-backdrop"
    >
      {/* Rotating light rays & twinkling stars */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="finale-rays" />
        {Array.from({ length: 26 }, (_, i) => (
          <span
            key={i}
            className="finale-star"
            style={{
              left: `${(i * 37) % 100}%`,
              top: `${(i * 53) % 100}%`,
              animationDelay: `${(i % 7) * 0.4}s`,
              transform: `scale(${0.5 + ((i * 13) % 10) / 10})`,
            }}
          />
        ))}
      </div>

      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 w-full h-full z-[2]" />

      <button
        type="button"
        onClick={onClose}
        aria-label="Fermer"
        className="fixed top-4 right-4 z-[3] p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
      >
        <X className="w-6 h-6" />
      </button>

      <div className="relative z-[1] min-h-full flex flex-col items-center justify-center text-center px-5 py-16 text-white">
        <img
          src={icon}
          alt=""
          className="finale-in finale-float w-36 h-36 sm:w-48 sm:h-48 rounded-[28px] shadow-2xl ring-1 ring-white/20"
          style={{ animationDelay: '0.1s' }}
        />

        <p
          className="finale-in mt-8 text-sm sm:text-base font-semibold uppercase tracking-[0.3em] text-[#F2C96B]"
          style={{ animationDelay: '0.6s' }}
        >
          {totalCount} cases plus tard…
        </p>

        <h1
          className="finale-in finale-title font-display font-semibold leading-[1.05] mt-3 w-full max-w-[94vw] break-words [text-wrap:balance]"
          style={{ animationDelay: '0.9s', fontSize: titleSize }}
        >
          {/* "!" stays glued to the name; "Merci" may wrap above a very long name */}
          Merci{name ? <> {name}{'\u00A0'}!</> : '\u00A0!'}
        </h1>

        <p
          className="finale-in mt-6 max-w-2xl text-lg sm:text-2xl text-white/90 leading-snug"
          style={{ animationDelay: '1.5s' }}
        >
          Merci d’avoir gratté, testé et partagé les cases du{' '}
          <strong className="text-white">Calendrier de l’Avent Human Capital</strong>.
        </p>

        <div
          className="finale-in mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl"
          style={{ animationDelay: '2.1s' }}
        >
          <div className="rounded-2xl bg-white/10 backdrop-blur-sm ring-1 ring-white/15 px-6 py-5">
            <div className="font-display text-5xl font-semibold text-[#F2C96B]">
              {openedCount}
              <span className="text-2xl text-white/60">/{totalCount}</span>
            </div>
            <div className="text-sm uppercase tracking-wider text-white/70 mt-1">cases grattées</div>
          </div>
          <div className="rounded-2xl bg-white/10 backdrop-blur-sm ring-1 ring-white/15 px-6 py-5">
            <div className="font-display text-5xl font-semibold text-[#F2C96B]">
              {quizScore.total > 0 ? (
                <>
                  {quizScore.correct}
                  <span className="text-2xl text-white/60">/{quizScore.total}</span>
                </>
              ) : (
                '–'
              )}
            </div>
            <div className="text-sm uppercase tracking-wider text-white/70 mt-1">
              {quizPct !== null ? `bonnes réponses aux quiz (${quizPct} %)` : 'quiz'}
            </div>
          </div>
        </div>

        <p
          className="finale-in mt-10 font-display text-2xl sm:text-3xl text-white"
          style={{ animationDelay: '2.7s' }}
        >
          Joyeuses fêtes, et à l’année prochaine !
        </p>

        <div className="finale-in mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: '3.1s' }}>
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 ring-1 ring-white/25 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Rejouer
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-3 rounded-full bg-[#A8201A] hover:bg-[#8E1B16] font-semibold cursor-pointer"
          >
            Retour au calendrier
          </button>
        </div>
      </div>
    </div>
  );
};
