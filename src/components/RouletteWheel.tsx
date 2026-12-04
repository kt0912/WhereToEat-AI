import React, { useEffect, useRef, useState } from 'react';
import { RotateCw, Volume2, VolumeX } from 'lucide-react';
import type { MealRecommendation } from '../types/dining';
import {
  WHEEL_SLICE_THEMES,
  computeSegmentAtAngle,
  computeTargetRotation,
} from '../utils/rouletteMath';
import { playWheelTick, playWinnerChime } from '../utils/soundFx';

interface RouletteWheelProps {
  items: MealRecommendation[];
  isLoading: boolean;
  isSpinning: boolean;
  winnerIndex: number | null;
  onSpinStart: () => void;
  onSpinComplete: (selectedIndex: number) => void;
  spinTriggerCount: number;
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1)}…`;
}

function describeSlicePath(
  cx: number,
  cy: number,
  radius: number,
  startDegClockwiseFromTop: number,
  endDegClockwiseFromTop: number
): string {
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const startRad = toRad(startDegClockwiseFromTop);
  const endRad = toRad(endDegClockwiseFromTop);
  const x1 = cx + radius * Math.cos(startRad);
  const y1 = cy + radius * Math.sin(startRad);
  const x2 = cx + radius * Math.cos(endRad);
  const y2 = cy + radius * Math.sin(endRad);
  const largeArcFlag = endDegClockwiseFromTop - startDegClockwiseFromTop > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
}

export const RouletteWheel: React.FC<RouletteWheelProps> = ({
  items,
  isLoading,
  isSpinning,
  winnerIndex,
  onSpinStart,
  onSpinComplete,
  spinTriggerCount,
}) => {
  const [rotationDeg, setRotationDeg] = useState<number>(300);
  const [pointerKick, setPointerKick] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const rotationRef = useRef<number>(300);
  const animFrameRef = useRef<number | null>(null);
  const kickTimerRef = useRef<number | null>(null);
  const lastHandledTriggerRef = useRef<number>(0);

  const count = Math.max(1, items.length);
  const sliceAngle = 360 / count;
  const currentHoverIndex = computeSegmentAtAngle(rotationDeg, count);

  const startSpinAnimation = () => {
    if (isSpinning || isLoading || items.length === 0) return;

    onSpinStart();

    const targetIndex = Math.floor(Math.random() * count);
    const jitter = 0.25 + Math.random() * 0.5;
    const startRot = rotationRef.current;
    const endRot = computeTargetRotation(startRot, targetIndex, count, 5, jitter);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      rotationRef.current = endRot;
      setRotationDeg(endRot);
      playWinnerChime(muted);
      onSpinComplete(computeSegmentAtAngle(endRot, count));
      return;
    }

    const duration = 3600;
    const startTime = performance.now();
    let prevSegment = computeSegmentAtAngle(startRot, count);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic-out quartic settling for natural friction feel
      const eased = 1 - Math.pow(1 - t, 3.6);
      const current = startRot + (endRot - startRot) * eased;
      rotationRef.current = current;
      setRotationDeg(current);

      const seg = computeSegmentAtAngle(current, count);
      if (seg !== prevSegment) {
        prevSegment = seg;
        playWheelTick(muted);
        setPointerKick(true);
        if (kickTimerRef.current) {
          window.clearTimeout(kickTimerRef.current);
        }
        kickTimerRef.current = window.setTimeout(() => setPointerKick(false), 75);
      }

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
        playWinnerChime(muted);
        onSpinComplete(computeSegmentAtAngle(endRot, count));
      }
    };

    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
    }
    animFrameRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    if (spinTriggerCount > lastHandledTriggerRef.current) {
      lastHandledTriggerRef.current = spinTriggerCount;
      startSpinAnimation();
    }
  });

  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (kickTimerRef.current !== null) {
        window.clearTimeout(kickTimerRef.current);
      }
    };
  }, []);

  const activeIndex = isSpinning ? currentHoverIndex : winnerIndex ?? currentHoverIndex;
  const activeItem = items[activeIndex];

  return (
    <section
      id="roulette"
      aria-labelledby="roulette-heading"
      className="rounded-2xl border border-[#E7E3DC] bg-white p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFECE6] pb-4">
        <div>
          <p className="text-xs font-medium text-[#78716C] tabular-nums">
            步驟 02 · 互動式決策轉盤
          </p>
          <h2
            id="roulette-heading"
            className="mt-1 text-xl font-bold tracking-tight text-[#1C1917]"
          >
            交給轉盤決定今天吃哪一家
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setMuted((prev) => !prev)}
          aria-label={muted ? '開啟轉盤音效' : '靜音轉盤音效'}
          aria-pressed={!muted}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E7E3DC] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#CFC9BE] hover:text-[#1C1917] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
        >
          {muted ? (
            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{muted ? '音效已關' : '音效開啟'}</span>
        </button>
      </div>

      {/* Wheel Stage */}
      <div className="mt-6 flex flex-col items-center">
        <div
          className="relative flex w-full max-w-[380px] items-center justify-center"
          data-testid="roulette-wheel"
          data-spinning={isSpinning ? 'true' : 'false'}
          data-winner-index={winnerIndex !== null ? String(winnerIndex) : ''}
        >
          {/* Fixed 12 o'clock Pointer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2"
            style={{
              transform: `rotate(${pointerKick ? '-10deg' : '0deg'})`,
              transformOrigin: '50% 6px',
              transition: 'transform 75ms ease-out',
            }}
          >
            <svg width="36" height="40" viewBox="0 0 36 40" fill="none">
              <path
                d="M18 38L4 10C2.8 7.5 4.6 4 7.5 4H28.5C31.4 4 33.2 7.5 32 10L18 38Z"
                fill="#1C1917"
                stroke="#F8F7F4"
                strokeWidth="3"
              />
              <circle cx="18" cy="11" r="3.5" fill="#F8F7F4" />
            </svg>
          </div>

          <svg
            viewBox="0 0 400 400"
            className="h-auto w-full drop-shadow-sm select-none"
            role="img"
            aria-label={`${count}選一美食決策轉盤`}
          >
            {/* Outer Rim */}
            <circle cx="200" cy="200" r="194" fill="#1C1917" />
            <circle cx="200" cy="200" r="181" fill="#FAF9F6" />

            {/* Outer Rim Tick Dots */}
            {Array.from({ length: 24 }).map((_, i) => {
              const angle = (i * 15 * Math.PI) / 180;
              const x = 200 + 187.5 * Math.cos(angle);
              const y = 200 + 187.5 * Math.sin(angle);
              return (
                <circle
                  key={i}
                  cx={x}
                  cy={y}
                  r={i % 2 === 0 ? 2.4 : 1.5}
                  fill={i % 2 === 0 ? '#E7E3DC' : '#78716C'}
                />
              );
            })}

            {/* Rotating Wheel Group */}
            {items.length === 0 ? (
              <g>
                <circle cx="200" cy="200" r="176" fill="#F4F1EA" stroke="#DFDBD2" strokeWidth="3" />
                <text
                  x="200"
                  y="190"
                  textAnchor="middle"
                  fill="#44403C"
                  fontSize="16"
                  fontWeight="700"
                >
                  尚無符合條件的店家
                </text>
                <text
                  x="200"
                  y="218"
                  textAnchor="middle"
                  fill="#78716C"
                  fontSize="12.5"
                >
                  請重新輸入位置或調整條件
                </text>
              </g>
            ) : (
              <g
                style={{
                  transform: `rotate(${rotationDeg}deg)`,
                  transformOrigin: '200px 200px',
                }}
              >
                {items.map((item, idx) => {
                  const startDeg = idx * sliceAngle;
                  const endDeg = (idx + 1) * sliceAngle;
                  const midDeg = count === 1 ? 0 : startDeg + sliceAngle / 2;
                  const theme = WHEEL_SLICE_THEMES[idx % WHEEL_SLICE_THEMES.length];
                  const isDense = count >= 5;

                  return (
                    <g key={item.id}>
                      {count === 1 ? (
                        <circle
                          cx="200"
                          cy="200"
                          r="176"
                          fill={theme.fill}
                          stroke="#FAF9F6"
                          strokeWidth="3"
                        />
                      ) : (
                        <path
                          d={describeSlicePath(200, 200, 176, startDeg, endDeg)}
                          fill={theme.fill}
                          stroke="#FAF9F6"
                          strokeWidth="3"
                        />
                      )}
                    <g
                      style={{
                        transform: `rotate(${midDeg}deg)`,
                        transformOrigin: '200px 200px',
                      }}
                    >
                      <text
                        x="200"
                        y={isDense ? '62' : '66'}
                        textAnchor="middle"
                        fill={theme.subtext}
                        fontSize={isDense ? '10' : '11'}
                        fontWeight="700"
                        className="tabular-nums"
                      >
                        {`0${idx + 1} · ${truncateText(item.category, isDense ? 5 : 6)}`}
                      </text>
                      <text
                        x="200"
                        y={isDense ? '84' : '90'}
                        textAnchor="middle"
                        fill={theme.text}
                        fontSize={isDense ? '13.5' : '15'}
                        fontWeight="800"
                      >
                        {truncateText(item.restaurantName, isDense ? 7 : 8)}
                      </text>
                      <text
                        x="200"
                        y={isDense ? '105' : '112'}
                        textAnchor="middle"
                        fill={theme.subtext}
                        fontSize={isDense ? '10.5' : '11.5'}
                        fontWeight="600"
                      >
                        {truncateText(item.signatureDish, isDense ? 8 : 9)}
                      </text>
                      <text
                        x="200"
                        y={isDense ? '126' : '133'}
                        textAnchor="middle"
                        fill={theme.text}
                        fontSize={isDense ? '10.5' : '11'}
                        fontWeight="600"
                        className="tabular-nums"
                      >
                        {item.priceEstimate}
                      </text>
                    </g>
                  </g>
                );
              })}

                {/* Center Hub Ring */}
                <circle cx="200" cy="200" r="42" fill="#FAF9F6" />
                <circle cx="200" cy="200" r="36" fill="#1C1917" />
              </g>
            )}
          </svg>

          {/* Interactive Center Hub Button */}
          {items.length > 0 && (
            <button
              type="button"
              onClick={startSpinAnimation}
              disabled={isSpinning || isLoading}
              aria-label="點擊轉盤中心開始抽籤"
              className="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#1C1917] text-sm font-extrabold text-white transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] focus-visible:ring-offset-2"
            >
              {isSpinning ? '...' : '開轉'}
            </button>
          )}
        </div>

        {/* Live Pointer Indicator Text (Non-hue-only affordance) */}
        <div
          aria-live="polite"
          className="mt-4 flex min-h-[28px] items-center justify-center text-center text-sm text-[#57534E]"
        >
          {isLoading ? (
            <span>正在更新轉盤上的顯示店家...</span>
          ) : items.length === 0 ? (
            <span>目前位置 500～1000 公尺內尚無符合店家，請重新輸入條件</span>
          ) : isSpinning && activeItem ? (
            <span className="font-semibold text-[#1C1917]">
              目前指向：0{activeIndex + 1} · {activeItem.restaurantName}
            </span>
          ) : winnerIndex !== null && items[winnerIndex] ? (
            <span className="font-semibold text-[#9A2E12]">
              已抽出最終決定：0{winnerIndex + 1} · {items[winnerIndex].restaurantName}
            </span>
          ) : (
            <span>按下轉盤中心或下方按鈕，抽出今天吃哪一家</span>
          )}
        </div>

        {/* Primary Spin Button */}
        <div className="mt-4 w-full max-w-[320px]">
          <button
            type="button"
            onClick={startSpinAnimation}
            disabled={isSpinning || isLoading || items.length === 0}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1C1917] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#342F2C] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] focus-visible:ring-offset-2"
          >
            <RotateCw
              className={`h-4 w-4 shrink-0 ${isSpinning ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">
              {isSpinning
                ? '命運轉盤轉動中...'
                : winnerIndex !== null
                  ? '不服再轉一次'
                  : '開始轉盤決定！'}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
