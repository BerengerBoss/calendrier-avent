import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { QuizQuestion } from '../types/advent';

interface TimelineGameProps {
  question: QuizQuestion; // kind 'timeline'
  /** Seed so the shuffle is stable for a given card/question. */
  seed: string;
  /** Called once per event at validation: item index, index of the date placed on it, correct? */
  onItemAnswer: (itemIndex: number, chosenIndex: number, correct: boolean) => void;
  onValidated: (correctCount: number) => void;
  onNext: () => void;
  nextLabel: string;
}

const COLORS = ['#A8201A', '#1F5A43', '#D9A441', '#FBF6EC'];

/** Deterministic shuffle (never returns the original order when n > 1). */
function shuffled(n: number, seed: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (n > 1 && a.every((v, i) => v === i)) a.push(a.shift()!);
  return a;
}

export const TimelineGame: React.FC<TimelineGameProps> = ({
  question,
  seed,
  onItemAnswer,
  onValidated,
  onNext,
  nextLabel,
}) => {
  const items = question.items ?? [];
  const eventOrder = useMemo(() => shuffled(items.length, `${seed}|events`), [items.length, seed]);
  const dateOrder = useMemo(() => shuffled(items.length, `${seed}|dates`), [items.length, seed]);

  /** event index -> index of the item whose date was placed on it */
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [validated, setValidated] = useState(false);
  const [dragOver, setDragOver] = useState<number | null>(null);

  const usedDates = new Set(Object.values(placed));
  const allPlaced = items.length > 0 && Object.keys(placed).length === items.length;
  const correctCount = items.filter((_, e) => placed[e] === e).length;

  const place = (dateIdx: number, eventIdx: number) => {
    if (validated) return;
    setPlaced((prev) => {
      const next = { ...prev };
      for (const [k, v] of Object.entries(next)) if (v === dateIdx) delete next[Number(k)];
      next[eventIdx] = dateIdx;
      return next;
    });
    setSelected(null);
  };

  const unplace = (eventIdx: number) => {
    if (validated) return;
    setPlaced((prev) => {
      const next = { ...prev };
      delete next[eventIdx];
      return next;
    });
  };

  const handleSlotClick = (eventIdx: number) => {
    if (validated) return;
    if (selected !== null) place(selected, eventIdx);
    else if (placed[eventIdx] !== undefined) unplace(eventIdx);
  };

  const validate = () => {
    if (!allPlaced || validated) return;
    setValidated(true);
    items.forEach((_, e) => onItemAnswer(e, placed[e], placed[e] === e));
    onValidated(correctCount);
    if (correctCount === items.length) {
      confetti({ particleCount: 120, spread: 90, origin: { y: 0.6 }, colors: COLORS, shapes: ['star', 'circle'] });
    } else if (correctCount > 0) {
      confetti({ particleCount: 40, spread: 60, origin: { y: 0.65 }, colors: COLORS });
    }
  };

  const reset = () => {
    setPlaced({});
    setSelected(null);
  };

  const chip = (dateIdx: number, opts: { inSlot?: boolean } = {}) => (
    <span
      draggable={!validated}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', String(dateIdx));
        e.dataTransfer.effectAllowed = 'move';
      }}
      className={`inline-flex items-center justify-center min-w-[72px] px-3 py-2 rounded-lg font-display text-lg font-semibold select-none ${
        validated ? '' : 'cursor-grab active:cursor-grabbing'
      } ${
        opts.inSlot
          ? 'bg-[#0E3B2E] text-[#F2C96B]'
          : selected === dateIdx
          ? 'bg-[#A8201A] text-white ring-4 ring-[#A8201A]/25 -translate-y-0.5'
          : 'bg-[#0E3B2E] text-[#F2C96B] hover:-translate-y-0.5'
      } transition-all`}
    >
      {items[dateIdx].date}
    </span>
  );

  return (
    <div className="space-y-4">
      <p className="font-display text-lg sm:text-xl font-bold leading-snug animate-slide-up">{question.question}</p>

      {/* Date tray */}
      {!validated && (
        <div
          className="rounded-xl bg-[#FBF1DC] border border-[#D9A441]/40 p-3"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const d = Number(e.dataTransfer.getData('text/plain'));
            const ev = Object.entries(placed).find(([, v]) => v === d)?.[0];
            if (ev !== undefined) unplace(Number(ev));
          }}
        >
          <div className="text-xs font-semibold text-[#9A6B12] mb-2">
            Glissez chaque date sur son événement (ou touchez une date, puis l’événement)
          </div>
          <div className="flex flex-wrap gap-2 min-h-[44px]">
            {dateOrder
              .filter((d) => !usedDates.has(d))
              .map((d) => (
                <button key={d} type="button" onClick={() => setSelected(selected === d ? null : d)} className="cursor-pointer">
                  {chip(d)}
                </button>
              ))}
            {usedDates.size === items.length && (
              <span className="text-sm text-[#1C2B24]/60 self-center">Toutes les dates sont placées.</span>
            )}
          </div>
        </div>
      )}

      {/* Events with their slot */}
      <ul className="space-y-2">
        {eventOrder.map((e, pos) => {
          const d = placed[e];
          const ok = validated && d === e;
          const ko = validated && d !== e;
          return (
            <li
              key={e}
              style={{ animationDelay: `${pos * 50}ms` }}
              onDragOver={(ev) => {
                if (validated) return;
                ev.preventDefault();
                setDragOver(e);
              }}
              onDragLeave={() => setDragOver((v) => (v === e ? null : v))}
              onDrop={(ev) => {
                ev.preventDefault();
                setDragOver(null);
                place(Number(ev.dataTransfer.getData('text/plain')), e);
              }}
              onClick={() => handleSlotClick(e)}
              className={`animate-slide-up flex items-center gap-3 rounded-xl border p-2.5 pr-3 transition-colors ${
                ok
                  ? 'border-[#1F5A43] bg-[#EAF2EC]'
                  : ko
                  ? 'border-[#A8201A] bg-[#F8E3E1]'
                  : dragOver === e || (selected !== null && d === undefined)
                  ? 'border-[#D9A441] bg-[#FBF1DC] cursor-pointer'
                  : 'border-[#1C2B24]/15 bg-white cursor-pointer'
              }`}
            >
              <div
                className={`shrink-0 w-[92px] h-12 rounded-lg flex items-center justify-center ${
                  d === undefined ? 'border-2 border-dashed border-[#1C2B24]/25 text-[#1C2B24]/35 text-sm' : ''
                }`}
              >
                {d === undefined ? 'date ?' : chip(d, { inSlot: true })}
              </div>
              <span className="flex-1 text-[15px] font-medium leading-snug">{items[e].label}</span>
              {ok && <Check className="w-5 h-5 text-[#1F5A43] shrink-0" />}
              {ko && (
                <span className="shrink-0 flex items-center gap-1 text-sm font-semibold text-[#A8201A]">
                  <X className="w-4 h-4" /> {items[e].date}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {!validated ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={reset}
            disabled={Object.keys(placed).length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-[#1C2B24]/70 hover:bg-[#FBF6EC] cursor-pointer disabled:opacity-30"
          >
            <RotateCcw className="w-4 h-4" /> Recommencer
          </button>
          <button
            type="button"
            onClick={validate}
            disabled={!allPlaced}
            className="px-5 py-2.5 rounded-lg bg-[#A8201A] hover:bg-[#8E1B16] text-white font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Valider ma frise
          </button>
        </div>
      ) : (
        <div className="space-y-4 animate-pop-in">
          <div
            className={`rounded-xl p-3.5 font-display text-lg font-bold ${
              correctCount === items.length ? 'bg-[#EAF2EC] text-[#1F5A43]' : 'bg-[#FBF1DC] text-[#1C2B24]'
            }`}
          >
            {correctCount === items.length
              ? `🎯 Sans faute : ${correctCount}/${items.length} !`
              : `${correctCount}/${items.length} bien placé${correctCount > 1 ? 's' : ''}. Voici la frise dans l’ordre :`}
          </div>

          {/* The real timeline, revealed step by step */}
          <ol className="relative pl-8">
            <span aria-hidden className="absolute left-[11px] top-2 bottom-2 w-[3px] rounded-full bg-[#D9A441]/60" />
            {items.map((it, i) => (
              <li
                key={i}
                className="timeline-step relative pb-4 last:pb-0"
                style={{ animationDelay: `${0.15 + i * 0.35}s` }}
              >
                <span
                  aria-hidden
                  className={`absolute -left-[29px] top-1 w-[19px] h-[19px] rounded-full border-[3px] border-white shadow ${
                    placed[i] === i ? 'bg-[#1F5A43]' : 'bg-[#A8201A]'
                  }`}
                />
                <div className="font-display text-2xl font-semibold text-[#9A6B12] leading-none">{it.date}</div>
                <div className="font-semibold text-[15px] mt-1">{it.label}</div>
                {it.detail && <p className="text-sm text-[#1C2B24]/70 mt-0.5 leading-relaxed">{it.detail}</p>}
              </li>
            ))}
          </ol>

          {question.explanation && (
            <p className="text-sm leading-relaxed whitespace-pre-line rounded-xl bg-[#FBF6EC] border border-[#1C2B24]/10 p-3.5">
              {question.explanation}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1F5A43] hover:bg-[#174634] text-white text-sm font-semibold cursor-pointer"
            >
              {nextLabel} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
