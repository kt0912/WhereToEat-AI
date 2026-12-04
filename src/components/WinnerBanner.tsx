import React, { useState } from 'react';
import { Check, Copy, MapPin, RotateCw } from 'lucide-react';
import type { MealRecommendation } from '../types/dining';
import {
  buildStoreMapUrl,
  formatDistanceLabel,
  getBusinessStatusClass,
} from '../utils/rouletteMath';

interface WinnerBannerProps {
  winner: MealRecommendation;
  winnerIndex: number;
  locationLabel: string;
  onSpinAgain: () => void;
}

export const WinnerBanner: React.FC<WinnerBannerProps> = ({
  winner,
  winnerIndex,
  locationLabel,
  onSpinAgain,
}) => {
  const [copied, setCopied] = useState(false);

  const statusColorClass = getBusinessStatusClass(winner.businessStatus);
  const mapsHref = buildStoreMapUrl(winner, locationLabel);
  const displayLocation = winner.storeAddress || locationLabel;

  const handleCopy = async () => {
    const shareText = `今天吃這家！\n店家：${winner.restaurantName}\n推薦餐點：${winner.signatureDish}（${winner.priceEstimate}）\n營業狀態：${winner.businessStatus}（${winner.businessHours}）\n店家位置：${displayLocation}\n距離估算：約 ${formatDistanceLabel(winner.distanceMeters)}（步行 ${winner.walkMinutes} 分 / 腳踏車 ${winner.bikeMinutes} 分 / 機車 ${winner.scooterMinutes} 分）\n推薦理由：${winner.reason}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-live="polite"
      data-testid="winner-banner"
      className="rounded-2xl border border-[#E9C4B8] bg-[#FFF4F0] p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-semibold text-[#9A2E12] tabular-nums">
            <span>
              今日最終決定 · 編號 0{winnerIndex + 1} · {winner.category} · {winner.priceEstimate} · 距離約 {formatDistanceLabel(winner.distanceMeters)}
            </span>
            <span aria-hidden="true">·</span>
            <span className={`font-bold ${statusColorClass}`}>
              {winner.businessStatus}（{winner.businessHours}）
            </span>
          </p>
          <h3 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#1C1917]">
            {winner.restaurantName}
          </h3>
          <p className="mt-1 text-base font-bold text-[#C9421D]">
            必點：{winner.signatureDish}
          </p>
          <p className="mt-1 text-xs font-medium text-[#57534E]">
            店家位置：{displayLocation}
          </p>
          <p className="mt-1 text-xs font-medium text-[#2B5B6C] tabular-nums">
            預估路程：步行約 {winner.walkMinutes} 分 · 腳踏車約 {winner.bikeMinutes} 分 · 機車約 {winner.scooterMinutes} 分
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[#44403C]">
            {winner.reason}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#C9421D] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#B23716] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9421D] focus-visible:ring-offset-2"
        >
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>打開 Google 地圖出發</span>
        </a>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DFDBD2] bg-white px-4 py-2 text-sm font-semibold text-[#1C1917] transition-colors hover:bg-[#FAF9F6] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
        >
          {copied ? (
            <Check className="h-4 w-4 text-[#2B5B6C]" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4 text-[#57534E]" aria-hidden="true" />
          )}
          <span>{copied ? '已複製結果' : '複製揪團分享'}</span>
        </button>

        <button
          type="button"
          onClick={onSpinAgain}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DFDBD2] bg-white px-4 py-2 text-sm font-semibold text-[#57534E] transition-colors hover:text-[#1C1917] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          <span>再轉一次</span>
        </button>
      </div>
    </section>
  );
};
