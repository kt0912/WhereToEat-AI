import React from 'react';
import { LocateFixed, Minus, Plus, RotateCcw, Utensils } from 'lucide-react';
import type { BudgetId, DiningStyleId } from '../types/dining';
import {
  BUDGET_TIERS,
  DIETARY_OPTIONS,
  DINING_STYLE_OPTIONS,
  MAX_RECOMMEND_COUNT,
  MIN_RECOMMEND_COUNT,
} from '../utils/rouletteMath';

interface PreferencePanelProps {
  budgetId: BudgetId;
  onBudgetChange: (id: BudgetId) => void;
  dietaryIds: string[];
  onToggleDietary: (id: string) => void;
  dietaryOtherEnabled: boolean;
  onToggleDietaryOther: () => void;
  customDietary: string;
  onCustomDietaryChange: (val: string) => void;
  onClearDietary: () => void;
  customDietaryError: string | null;
  diningStyle: DiningStyleId | null;
  onDiningStyleChange: (id: DiningStyleId) => void;
  customDiningStyle: string;
  onCustomDiningStyleChange: (val: string) => void;
  onClearDiningStyle: () => void;
  customDiningStyleError: string | null;
  countInput: string;
  onCountInputChange: (val: string) => void;
  onStepCount: (delta: number) => void;
  countError: string | null;
  validCountPreview: number;
  location: string;
  onLocationChange: (val: string) => void;
  onSelectShortcut: (landmark: string) => void;
  nearbyShortcuts: string[];
  isLoadingShortcuts: boolean;
  onRequestGeolocation: () => void;
  isLocating: boolean;
  geoNote: string | null;
  validationError: string | null;
  isLoading: boolean;
  onGenerate: () => void;
}

export const PreferencePanel: React.FC<PreferencePanelProps> = ({
  budgetId,
  onBudgetChange,
  dietaryIds,
  onToggleDietary,
  dietaryOtherEnabled,
  onToggleDietaryOther,
  customDietary,
  onCustomDietaryChange,
  onClearDietary,
  customDietaryError,
  diningStyle,
  onDiningStyleChange,
  customDiningStyle,
  onCustomDiningStyleChange,
  onClearDiningStyle,
  customDiningStyleError,
  countInput,
  onCountInputChange,
  onStepCount,
  countError,
  validCountPreview,
  location,
  onLocationChange,
  onSelectShortcut,
  nearbyShortcuts,
  isLoadingShortcuts,
  onRequestGeolocation,
  isLocating,
  geoNote,
  validationError,
  isLoading,
  onGenerate,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate();
  };

  const activeDietaryCount = dietaryIds.length + (dietaryOtherEnabled ? 1 : 0);
  const hasAnyDietary = activeDietaryCount > 0 || customDietary.trim().length > 0;
  const hasAnyDiningStyle = diningStyle !== null || customDiningStyle.trim().length > 0;

  return (
    <section
      id="preferences"
      aria-labelledby="preferences-heading"
      className="rounded-2xl border border-[#E7E3DC] bg-white p-6 sm:p-7"
    >
      <div className="mb-6 border-b border-[#EFECE6] pb-4">
        <p className="text-xs font-medium text-[#78716C] tabular-nums">
          步驟 01 · 設定今日條件
        </p>
        <h2
          id="preferences-heading"
          className="mt-1 text-xl font-bold tracking-tight text-[#1C1917]"
        >
          告訴 AI 你現在想怎麼吃
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* 1. Location */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="location-input"
              className="block text-sm font-semibold text-[#1C1917]"
            >
              目前位置
            </label>
            <button
              type="button"
              onClick={onRequestGeolocation}
              disabled={isLocating}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[#C9421D] transition-colors hover:bg-[#FFF3EE] disabled:opacity-50 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              {isLocating ? '取得定位中...' : '使用 GPS 定位'}
            </button>
          </div>

          <input
            id="location-input"
            type="text"
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="例如：屏東大學民生校區、台北市中正區羅斯福路四段1號..."
            maxLength={80}
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? 'location-error location-hint' : 'location-hint'}
            className={`mt-2 w-full min-h-[44px] rounded-xl border bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
              validationError
                ? 'border-[#B91C1C] focus:ring-[#B91C1C]/30'
                : 'border-[#DFDBD2] focus:border-[#D94E28] focus:ring-[#D94E28]/25'
            }`}
          />

          {validationError && (
            <p id="location-error" role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
              {validationError}
            </p>
          )}

          <p id="location-hint" className="mt-1.5 text-xs leading-relaxed text-[#78716C]">
            提示：GPS 定位結果不一定完全精確，可改為手動輸入目前所在地址或位置（例如：屏東大學民生校區）。
          </p>

          {geoNote && !validationError && (
            <p className="mt-1 text-xs text-[#2B5B6C]">{geoNote}</p>
          )}

          {isLoadingShortcuts && (
            <p className="mt-2 text-xs text-[#78716C]">正在偵測所在區域的明顯地點...</p>
          )}

          {nearbyShortcuts.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="附近明顯地點">
              {nearbyShortcuts.map((landmark) => {
                const active = location.trim() === landmark;
                return (
                  <button
                    key={landmark}
                    type="button"
                    onClick={() => onSelectShortcut(landmark)}
                    aria-pressed={active}
                    className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-white'
                        : 'border-[#E7E3DC] bg-[#FAF9F6] text-[#57534E] hover:border-[#CFC9BE] hover:text-[#1C1917]'
                    }`}
                  >
                    {landmark}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Budget */}
        <div>
          <span className="block text-sm font-semibold text-[#1C1917]">
            每人預算區間
          </span>
          <div
            className="mt-2.5 grid grid-cols-2 gap-2"
            role="radiogroup"
            aria-label="每人預算區間"
          >
            {BUDGET_TIERS.map((tier) => {
              const selected = budgetId === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onBudgetChange(tier.id)}
                  className={`flex min-h-[52px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] ${
                    selected
                      ? 'border-[#C9421D] bg-[#FFF4F0] text-[#9A2E12]'
                      : 'border-[#E7E3DC] bg-white text-[#44403C] hover:border-[#CFC9BE] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <span className="text-sm font-bold leading-tight whitespace-nowrap">
                    {tier.label}
                  </span>
                  <span
                    className={`mt-0.5 font-mono text-xs tabular-nums whitespace-nowrap ${
                      selected ? 'text-[#C9421D]' : 'text-[#78716C]'
                    }`}
                  >
                    {tier.rangeText}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Dietary Restrictions */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="block text-sm font-semibold text-[#1C1917]">
              飲食限制與偏好
            </span>
            <span className="text-xs text-[#78716C] tabular-nums">
              {activeDietaryCount > 0 ? `已選 ${activeDietaryCount} 項` : '可複選，不選則不限'}
            </span>
          </div>
          <div
            className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4"
            role="group"
            aria-label="飲食限制與偏好"
          >
            {DIETARY_OPTIONS.map((option) => {
              const checked = dietaryIds.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => onToggleDietary(option.id)}
                  className={`flex min-h-[44px] items-center justify-center rounded-xl border px-2 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] ${
                    checked
                      ? 'border-[#2B5B6C] bg-[#EDF5F7] text-[#1D424F]'
                      : 'border-[#E7E3DC] bg-white text-[#44403C] hover:border-[#CFC9BE] hover:bg-[#FAF9F6]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}

            <button
              type="button"
              aria-pressed={dietaryOtherEnabled}
              onClick={onToggleDietaryOther}
              className={`flex min-h-[44px] items-center justify-center rounded-xl border px-2 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] ${
                dietaryOtherEnabled
                  ? 'border-[#2B5B6C] bg-[#EDF5F7] text-[#1D424F]'
                  : 'border-[#E7E3DC] bg-white text-[#44403C] hover:border-[#CFC9BE] hover:bg-[#FAF9F6]'
              }`}
            >
              其他
            </button>

            <button
              type="button"
              onClick={onClearDietary}
              disabled={!hasAnyDietary}
              aria-label="清除飲食限制與偏好"
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-dashed border-[#D6D1C7] bg-[#FAF9F6] px-2 py-2 text-xs font-semibold text-[#57534E] transition-colors hover:border-[#9A2E12] hover:bg-[#FFF4F0] hover:text-[#9A2E12] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>清除</span>
            </button>
          </div>

          {dietaryOtherEnabled && (
            <div className="mt-2.5">
              <label htmlFor="custom-dietary-input" className="sr-only">
                自訂飲食限制與偏好
              </label>
              <input
                id="custom-dietary-input"
                type="text"
                value={customDietary}
                onChange={(e) => onCustomDietaryChange(e.target.value)}
                placeholder="請輸入其他飲食限制（例如：不吃香菜、無麩質、不要香菇）"
                maxLength={60}
                aria-invalid={Boolean(customDietaryError)}
                aria-describedby={customDietaryError ? 'custom-dietary-error' : undefined}
                className={`w-full min-h-[44px] rounded-xl border bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                  customDietaryError
                    ? 'border-[#B91C1C] focus:ring-[#B91C1C]/30'
                    : 'border-[#DFDBD2] focus:border-[#2B5B6C] focus:ring-[#2B5B6C]/25'
                }`}
              />
              {customDietaryError && (
                <p
                  id="custom-dietary-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                >
                  {customDietaryError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* 4. Dining Style */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="block text-sm font-semibold text-[#1C1917]">
              用餐情境
            </span>
            <span className="text-xs text-[#78716C]">
              {diningStyle === null ? '目前未選擇' : '單選'}
            </span>
          </div>
          <div
            className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3"
            role="radiogroup"
            aria-label="用餐情境"
          >
            {DINING_STYLE_OPTIONS.map((style) => {
              const selected = diningStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onDiningStyleChange(style.id)}
                  className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] ${
                    selected
                      ? 'border-[#1C1917] bg-[#1C1917] text-white'
                      : 'border-[#E7E3DC] bg-white text-[#57534E] hover:border-[#CFC9BE] hover:text-[#1C1917]'
                  }`}
                >
                  {style.label}
                </button>
              );
            })}

            <button
              type="button"
              role="radio"
              aria-checked={diningStyle === 'other'}
              onClick={() => onDiningStyleChange('other')}
              className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] ${
                diningStyle === 'other'
                  ? 'border-[#1C1917] bg-[#1C1917] text-white'
                  : 'border-[#E7E3DC] bg-white text-[#57534E] hover:border-[#CFC9BE] hover:text-[#1C1917]'
              }`}
            >
              其他
            </button>

            <button
              type="button"
              onClick={onClearDiningStyle}
              disabled={!hasAnyDiningStyle}
              aria-label="清除用餐情境"
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-dashed border-[#D6D1C7] bg-[#FAF9F6] px-2.5 py-2 text-xs font-semibold text-[#57534E] transition-colors hover:border-[#9A2E12] hover:bg-[#FFF4F0] hover:text-[#9A2E12] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>清除</span>
            </button>
          </div>

          {diningStyle === 'other' && (
            <div className="mt-2.5">
              <label htmlFor="custom-style-input" className="sr-only">
                自訂用餐情境
              </label>
              <input
                id="custom-style-input"
                type="text"
                value={customDiningStyle}
                onChange={(e) => onCustomDiningStyleChange(e.target.value)}
                placeholder="請輸入其他用餐情境（例如：安靜看書配咖啡、宵夜時段）"
                maxLength={60}
                aria-invalid={Boolean(customDiningStyleError)}
                aria-describedby={customDiningStyleError ? 'custom-style-error' : undefined}
                className={`w-full min-h-[44px] rounded-xl border bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                  customDiningStyleError
                    ? 'border-[#B91C1C] focus:ring-[#B91C1C]/30'
                    : 'border-[#DFDBD2] focus:border-[#1C1917] focus:ring-[#1C1917]/20'
                }`}
              />
              {customDiningStyleError && (
                <p
                  id="custom-style-error"
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                >
                  {customDiningStyleError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* 5. Recommendation Count (1-5) */}
        <div>
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor="recommend-count-input"
              className="block text-sm font-semibold text-[#1C1917]"
            >
              推薦家數
            </label>
            <span className="text-xs text-[#78716C] tabular-nums">
              最少 {MIN_RECOMMEND_COUNT} 間，最多 {MAX_RECOMMEND_COUNT} 間
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onStepCount(-1)}
              disabled={validCountPreview <= MIN_RECOMMEND_COUNT && countInput.trim() !== ''}
              aria-label="減少推薦家數"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E7E3DC] bg-[#FAF9F6] text-[#1C1917] transition-colors hover:border-[#CFC9BE] hover:bg-white disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>

            <input
              id="recommend-count-input"
              type="number"
              min={MIN_RECOMMEND_COUNT}
              max={MAX_RECOMMEND_COUNT}
              step={1}
              inputMode="numeric"
              value={countInput}
              onChange={(e) => onCountInputChange(e.target.value)}
              aria-invalid={Boolean(countError)}
              aria-describedby={countError ? 'count-error' : undefined}
              className={`min-h-[44px] w-24 rounded-xl border bg-[#FAF9F6] px-3 py-2 text-center font-mono text-base font-bold text-[#1C1917] tabular-nums transition-colors focus:bg-white focus:outline-none focus:ring-2 ${
                countError
                  ? 'border-[#B91C1C] focus:ring-[#B91C1C]/30'
                  : 'border-[#DFDBD2] focus:border-[#D94E28] focus:ring-[#D94E28]/25'
              }`}
            />

            <button
              type="button"
              onClick={() => onStepCount(1)}
              disabled={validCountPreview >= MAX_RECOMMEND_COUNT && countInput.trim() !== ''}
              aria-label="增加推薦家數"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#E7E3DC] bg-[#FAF9F6] text-[#1C1917] transition-colors hover:border-[#CFC9BE] hover:bg-white disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>

            <span className="text-sm text-[#57534E]">家顯示店家</span>
          </div>

          {countError && (
            <p id="count-error" role="alert" className="mt-1.5 text-xs font-medium text-[#B91C1C]">
              {countError}
            </p>
          )}
        </div>

        {/* Submit CTA */}
        <div className="pt-1">
          <button
            type="submit"
            disabled={isLoading}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#C9421D] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#B23716] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9421D] focus-visible:ring-offset-2"
          >
            <Utensils className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {isLoading
                ? `AI 正在挑選附近 ${validCountPreview} 家好店...`
                : `AI 生成 ${validCountPreview} 家推薦店家`}
            </span>
          </button>
        </div>
      </form>
    </section>
  );
};
