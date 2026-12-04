import React from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import type { MealRecommendation } from '../types/dining';
import {
  buildStoreMapUrl,
  formatDistanceLabel,
  getBusinessStatusClass,
} from '../utils/rouletteMath';

interface RecommendationListProps {
  items: MealRecommendation[];
  locationLabel: string;
  isSampleData: boolean;
  isLoading: boolean;
  winnerIndex: number | null;
  onSelectManualWinner: (index: number) => void;
  onRegenerate: () => void;
}

const SLICE_SWATCHES = ['#C9421D', '#2B5B6C', '#9A630A', '#2F6B4F', '#6D4C7D'];

export const RecommendationList: React.FC<RecommendationListProps> = ({
  items,
  locationLabel,
  isSampleData,
  isLoading,
  winnerIndex,
  onSelectManualWinner,
  onRegenerate,
}) => {
  return (
    <section
      id="recommendations"
      aria-labelledby="recommendations-heading"
      className="rounded-2xl border border-[#E7E3DC] bg-white p-6 sm:p-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EFECE6] pb-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-[#78716C] tabular-nums">
            {isSampleData
              ? `示範顯示店家 · ${locationLabel}`
              : `AI 推薦店家 · ${locationLabel}`}
          </p>
          <h2
            id="recommendations-heading"
            className="mt-1 text-xl font-bold tracking-tight text-[#1C1917] tabular-nums"
          >
            顯示店家（共 {items.length} 家）
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#78716C]">
            提示：店家地圖與營業資訊可能尚未即時更新，建議出發前先電話確認地址與營業狀況再前往。
          </p>
        </div>

        <button
          type="button"
          onClick={onRegenerate}
          disabled={isLoading}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E7E3DC] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#44403C] transition-colors hover:border-[#CFC9BE] hover:text-[#1C1917] disabled:opacity-50 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{items.length === 1 ? '換這 1 家' : `換一組 ${items.length} 家`}</span>
        </button>
      </div>

      {isLoading ? (
        <div
          className="mt-5 space-y-4"
          aria-busy="true"
          aria-label={`AI 正在生成 ${items.length || 3} 家推薦`}
        >
          {Array.from({ length: Math.max(1, items.length || 3) }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-4"
            >
              <div className="h-4 w-28 rounded bg-[#E7E3DC]" />
              <div className="mt-3 h-5 w-3/5 rounded bg-[#E7E3DC]" />
              <div className="mt-2 h-4 w-full rounded bg-[#EFECE6]" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div
          data-testid="empty-recommendations"
          className="mt-5 rounded-xl border border-dashed border-[#DFDBD2] bg-[#FAF9F6] p-5 text-sm text-[#57534E]"
        >
          在「{locationLabel || '目前設定位置'}」方圓 500～1000 公尺內找不到符合條件的店家，請重新輸入位置或調整預算與飲食限制後再試。
        </div>
      ) : (
        <ol className="mt-5 divide-y divide-[#EFECE6]" data-testid="recommendation-list">
          {items.map((item, idx) => {
            const isWinner = winnerIndex === idx;
            const swatch = SLICE_SWATCHES[idx % SLICE_SWATCHES.length];
            const statusColorClass = getBusinessStatusClass(item.businessStatus);
            const mapsHref = buildStoreMapUrl(item, locationLabel);

            return (
              <li
                key={item.id}
                data-winner={isWinner ? 'true' : 'false'}
                className={`py-4 first:pt-1 last:pb-1 transition-colors ${
                  isWinner ? 'rounded-xl bg-[#FFF4F0] px-4 -mx-4' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {/* Clean zero-pill metadata line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#78716C] tabular-nums">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: swatch }}
                        aria-hidden="true"
                      />
                      <span className="font-mono font-semibold text-[#1C1917]">
                        0{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[#1C1917]">{item.priceEstimate}</span>
                      <span aria-hidden="true">·</span>
                      <span>距中心約 {formatDistanceLabel(item.distanceMeters)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${statusColorClass}`}>
                        {item.businessStatus}
                      </span>
                      {isWinner && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#C9421D]">轉盤中選</span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-1.5 text-base font-bold text-[#1C1917]">
                      {item.restaurantName}
                    </h3>
                    <p className="mt-0.5 text-sm font-semibold text-[#C9421D]">
                      推薦餐點：{item.signatureDish}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#57534E]">
                      店家位置：{item.storeAddress || locationLabel}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#2B5B6C] tabular-nums">
                      預估路程：步行約 {item.walkMinutes} 分 · 腳踏車約 {item.bikeMinutes} 分 · 機車約 {item.scooterMinutes} 分
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#44403C]">
                      {item.reason}
                    </p>
                    <p className="mt-1.5 text-xs text-[#78716C] tabular-nums">
                      營業時間參考：{item.businessHours} · 符合條件：{item.dietaryMatch}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectManualWinner(idx)}
                      className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] ${
                        isWinner
                          ? 'border-[#C9421D] bg-[#C9421D] text-white'
                          : 'border-[#E7E3DC] bg-white text-[#44403C] hover:border-[#CFC9BE] hover:text-[#1C1917]'
                      }`}
                    >
                      {isWinner ? '已鎖定' : '就吃這家'}
                    </button>
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`在 Google 地圖顯示 ${item.restaurantName} 的位置`}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#E7E3DC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#CFC9BE] hover:text-[#1C1917] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
                    >
                      <span>地圖</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
};
