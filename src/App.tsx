/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { AlertCircle } from 'lucide-react';
import { Header } from './components/Header';
import { PreferencePanel } from './components/PreferencePanel';
import { RecommendationList } from './components/RecommendationList';
import { RouletteWheel } from './components/RouletteWheel';
import { WinnerBanner } from './components/WinnerBanner';
import type {
  BudgetId,
  DiningStyleId,
  MealRecommendation,
  NearbyLandmarksResponse,
  RecommendResponsePayload,
} from './types/dining';
import {
  DEFAULT_RECOMMEND_COUNT,
  DEFAULT_SAMPLE_RECOMMENDATIONS,
  MAX_RECOMMEND_COUNT,
  MIN_RECOMMEND_COUNT,
  formatClientTimeLabel,
  parseRecommendationCount,
  validateRecommendInput,
} from './utils/rouletteMath';

export default function App() {
  const [budgetId, setBudgetId] = useState<BudgetId>('100_200');
  const [dietaryIds, setDietaryIds] = useState<string[]>(['no_spicy']);
  const [dietaryOtherEnabled, setDietaryOtherEnabled] = useState<boolean>(false);
  const [customDietary, setCustomDietary] = useState<string>('');
  const [customDietaryError, setCustomDietaryError] = useState<string | null>(null);

  const [diningStyle, setDiningStyle] = useState<DiningStyleId | null>('any');
  const [customDiningStyle, setCustomDiningStyle] = useState<string>('');
  const [customDiningStyleError, setCustomDiningStyleError] = useState<string | null>(null);

  const [countInput, setCountInput] = useState<string>(String(DEFAULT_RECOMMEND_COUNT));
  const [countError, setCountError] = useState<string | null>(null);
  const [location, setLocation] = useState<string>('');
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | undefined>(
    undefined
  );
  const [nearbyShortcuts, setNearbyShortcuts] = useState<string[]>([]);
  const [isLoadingShortcuts, setIsLoadingShortcuts] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [geoNote, setGeoNote] = useState<string | null>(null);
  const hasEditedLocationRef = useRef<boolean>(false);

  const [recommendations, setRecommendations] = useState<MealRecommendation[]>(
    DEFAULT_SAMPLE_RECOMMENDATIONS.slice(0, DEFAULT_RECOMMEND_COUNT)
  );
  const [activeLocationLabel, setActiveLocationLabel] = useState<string>('示範位置（尚未定位）');
  const [isSampleData, setIsSampleData] = useState<boolean>(true);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [noMatchMessage, setNoMatchMessage] = useState<string | null>(null);

  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);
  const [spinTriggerCount, setSpinTriggerCount] = useState<number>(0);

  const parsedCount = parseRecommendationCount(countInput);
  const validCountPreview = parsedCount ?? DEFAULT_RECOMMEND_COUNT;

  const handleToggleDietary = (id: string) => {
    setDietaryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleDietaryOther = () => {
    setDietaryOtherEnabled((prev) => {
      const next = !prev;
      if (!next) {
        setCustomDietaryError(null);
      }
      return next;
    });
  };

  const handleCustomDietaryChange = (val: string) => {
    setCustomDietary(val);
    if (customDietaryError && val.trim()) {
      setCustomDietaryError(null);
    }
  };

  const handleClearDietary = () => {
    setDietaryIds([]);
    setDietaryOtherEnabled(false);
    setCustomDietary('');
    setCustomDietaryError(null);
  };

  const handleDiningStyleChange = (id: DiningStyleId) => {
    setDiningStyle(id);
    if (id !== 'other') {
      setCustomDiningStyleError(null);
    }
  };

  const handleCustomDiningStyleChange = (val: string) => {
    setCustomDiningStyle(val);
    if (customDiningStyleError && val.trim()) {
      setCustomDiningStyleError(null);
    }
  };

  const handleClearDiningStyle = () => {
    setDiningStyle(null);
    setCustomDiningStyle('');
    setCustomDiningStyleError(null);
  };

  const applyValidCountToSampleWheel = (nextCount: number) => {
    if (isSampleData) {
      setRecommendations(DEFAULT_SAMPLE_RECOMMENDATIONS.slice(0, nextCount));
      setWinnerIndex(null);
    }
  };

  const handleCountInputChange = (val: string) => {
    setCountInput(val);
    const next = parseRecommendationCount(val);
    if (next !== null) {
      setCountError(null);
      applyValidCountToSampleWheel(next);
    }
  };

  const handleStepCount = (delta: number) => {
    const base = parseRecommendationCount(countInput) ?? DEFAULT_RECOMMEND_COUNT;
    const clamped = Math.min(MAX_RECOMMEND_COUNT, Math.max(MIN_RECOMMEND_COUNT, base + delta));
    setCountInput(String(clamped));
    setCountError(null);
    applyValidCountToSampleWheel(clamped);
  };

  const handleLocationChange = (val: string) => {
    hasEditedLocationRef.current = true;
    setLocation(val);
    setCoordinates(undefined);
    setGeoNote(null);
    setNoMatchMessage(null);
    if (validationError && val.trim()) {
      setValidationError(null);
    }
  };

  const handleSelectShortcut = (landmark: string) => {
    hasEditedLocationRef.current = true;
    setLocation(landmark);
    setCoordinates(undefined);
    setNoMatchMessage(null);
    setValidationError(null);
  };

  const detectGpsAndLandmarks = (manualTrigger: boolean) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setNearbyShortcuts([]);
      if (manualTrigger) {
        setGeoNote('此瀏覽器不支援 GPS 定位，請直接輸入目前位置或地址。');
      }
      return;
    }

    if (manualTrigger) {
      setIsLocating(true);
    }
    setGeoNote(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setCoordinates(coords);
        setValidationError(null);
        setNoMatchMessage(null);
        setIsLocating(false);
        setIsLoadingShortcuts(true);

        try {
          const res = await fetch('/api/nearby-landmarks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(coords),
          });
          if (res.ok) {
            const data = (await res.json()) as Partial<NearbyLandmarksResponse>;
            const landmarks = Array.isArray(data.landmarks)
              ? data.landmarks.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
              : [];
            setNearbyShortcuts(landmarks);
            const detectedArea = data.areaLabel?.trim() || '目前 GPS 定位位置';
            if (manualTrigger || !hasEditedLocationRef.current) {
              setLocation(detectedArea);
              setActiveLocationLabel(detectedArea);
            }
            setGeoNote(
              `已取得 GPS 定位（${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}），下方顯示附近明顯地點快捷鍵。`
            );
          } else if (manualTrigger || !hasEditedLocationRef.current) {
            setLocation('目前 GPS 定位位置');
            setGeoNote(
              `已取得定位座標（${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)}），將以所在位置方圓 500～1000 公尺搜尋。`
            );
          }
        } catch {
          if (manualTrigger || !hasEditedLocationRef.current) {
            setLocation('目前 GPS 定位位置');
          }
        } finally {
          setIsLoadingShortcuts(false);
        }
      },
      () => {
        setNearbyShortcuts([]);
        setCoordinates(undefined);
        if (manualTrigger) {
          setGeoNote('尚未開啟 GPS 或未授權定位權限，請直接輸入目前位置或地址。');
        }
        setIsLocating(false);
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    detectGpsAndLandmarks(false);
  }, []);

  const requestRecommendations = async (excludePrevious: boolean) => {
    const check = validateRecommendInput({
      location,
      budgetId,
      dietaryIds,
      dietaryOtherEnabled,
      customDietary: dietaryOtherEnabled ? customDietary : undefined,
      diningStyle,
      customDiningStyle: diningStyle === 'other' ? customDiningStyle : undefined,
      count: countInput,
      clientTimeLabel: formatClientTimeLabel(),
      coordinates,
      excludeNames: excludePrevious
        ? recommendations.map((item) => item.restaurantName)
        : undefined,
    });

    if (!check.valid || !check.sanitized) {
      if (check.field === 'count') {
        setCountError(check.error ?? '推薦家數請輸入 1 到 5 之間的整數。');
      } else if (check.field === 'customDietary') {
        setCustomDietaryError(check.error ?? '請輸入自訂的飲食限制與偏好。');
      } else if (check.field === 'customDiningStyle') {
        setCustomDiningStyleError(check.error ?? '請輸入自訂的用餐情境。');
      } else {
        setValidationError(check.error ?? '請輸入目前位置');
      }
      return;
    }

    setValidationError(null);
    setCountError(null);
    setCustomDietaryError(null);
    setCustomDiningStyleError(null);
    setApiError(null);
    setNoMatchMessage(null);
    setIsLoading(true);
    setWinnerIndex(null);

    try {
      const response = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(check.sanitized),
      });

      const rawBody = await response.text();
      let data: Partial<RecommendResponsePayload> & { error?: string } = {};
      if (rawBody) {
        try {
          data = JSON.parse(rawBody) as Partial<RecommendResponsePayload> & { error?: string };
        } catch {
          data = {};
        }
      }

      if (!response.ok) {
        setApiError(
          data.error ??
            (response.status === 503
              ? 'AI 推薦服務目前較為忙碌，請稍候幾秒後再試。'
              : 'AI 推薦服務暫時無法使用，請稍後再試。')
        );
        return;
      }

      if (data.noMatch || !Array.isArray(data.recommendations) || data.recommendations.length === 0) {
        setRecommendations([]);
        setActiveLocationLabel(data.locationLabel ?? check.sanitized.location);
        setIsSampleData(false);
        setNoMatchMessage(
          data.noMatchMessage ??
            `在「${check.sanitized.location}」方圓 500～1000 公尺內找不到符合目前條件的店家，請重新輸入位置或調整篩選條件。`
        );
        return;
      }

      setRecommendations(data.recommendations.slice(0, check.sanitized.count));
      setActiveLocationLabel(data.locationLabel ?? check.sanitized.location);
      setIsSampleData(false);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        document.getElementById('roulette')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch {
      setApiError('無法連線到推薦伺服器，請確認網路狀態後再試。');
    } finally {
      setIsLoading(false);
    }
  };

  const triggerSpin = () => {
    if (isSpinning || isLoading || recommendations.length === 0) return;
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      document.getElementById('roulette')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setSpinTriggerCount((c) => c + 1);
  };

  const handleSpinStart = () => {
    setIsSpinning(true);
    setWinnerIndex(null);
  };

  const handleSpinComplete = (selectedIndex: number) => {
    setIsSpinning(false);
    setWinnerIndex(selectedIndex);
  };

  const currentWinner =
    winnerIndex !== null && recommendations[winnerIndex]
      ? recommendations[winnerIndex]
      : null;

  return (
    <div id="top" className="min-h-screen bg-[#F8F7F4] text-[#1C1917]">
      <Header onQuickSpin={triggerSpin} isSpinning={isSpinning} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Editorial Hero Intro */}
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold text-[#C9421D] tabular-nums">
            校園美食決策工具 · AI 推薦 × 幸運轉盤
          </p>
          <h1
            className="mt-2 text-3xl font-extrabold tracking-tight text-[#1C1917] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            下課不知道吃什麼？讓 AI 先篩選好店，再用轉盤秒決定
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-[#57534E]">
            勾選預算上限、飲食禁忌、推薦家數（1–5 間）與目前位置，系統會搜尋方圓 500～1000 公尺內符合條件的店家，並計算步行、腳踏車與機車距離。
          </p>
        </div>

        {/* No-Match Reminder Banner */}
        {noMatchMessage && (
          <div
            role="alert"
            data-testid="no-match-banner"
            className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#F59E0B]/45 bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{noMatchMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setNoMatchMessage(null);
                document.getElementById('location-input')?.focus();
              }}
              className="min-h-[36px] rounded-lg border border-[#F59E0B]/50 bg-white px-3 py-1 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer whitespace-nowrap"
            >
              重新輸入條件
            </button>
          </div>
        )}

        {/* API Error Alert */}
        {apiError && (
          <div
            role="alert"
            data-testid="api-error-banner"
            className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#F2B8B5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{apiError}</span>
            </div>
            <button
              type="button"
              onClick={() => requestRecommendations(false)}
              className="min-h-[36px] rounded-lg border border-[#F2B8B5] bg-white px-3 py-1 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer whitespace-nowrap"
            >
              再試一次
            </button>
          </div>
        )}

        {/* Primary 2-Column Workspace */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Column: Preferences */}
          <div className="space-y-8 lg:sticky lg:top-6 lg:col-span-5">
            <PreferencePanel
              budgetId={budgetId}
              onBudgetChange={setBudgetId}
              dietaryIds={dietaryIds}
              onToggleDietary={handleToggleDietary}
              dietaryOtherEnabled={dietaryOtherEnabled}
              onToggleDietaryOther={handleToggleDietaryOther}
              customDietary={customDietary}
              onCustomDietaryChange={handleCustomDietaryChange}
              onClearDietary={handleClearDietary}
              customDietaryError={customDietaryError}
              diningStyle={diningStyle}
              onDiningStyleChange={handleDiningStyleChange}
              customDiningStyle={customDiningStyle}
              onCustomDiningStyleChange={handleCustomDiningStyleChange}
              onClearDiningStyle={handleClearDiningStyle}
              customDiningStyleError={customDiningStyleError}
              countInput={countInput}
              onCountInputChange={handleCountInputChange}
              onStepCount={handleStepCount}
              countError={countError}
              validCountPreview={validCountPreview}
              location={location}
              onLocationChange={handleLocationChange}
              onSelectShortcut={handleSelectShortcut}
              nearbyShortcuts={nearbyShortcuts}
              isLoadingShortcuts={isLoadingShortcuts}
              onRequestGeolocation={() => detectGpsAndLandmarks(true)}
              isLocating={isLocating}
              geoNote={geoNote}
              validationError={validationError}
              isLoading={isLoading}
              onGenerate={() => requestRecommendations(false)}
            />
          </div>

          {/* Right Column: Dominant Interactive Wheel + Winner + Picks */}
          <div className="space-y-6 lg:col-span-7">
            <RouletteWheel
              items={recommendations}
              isLoading={isLoading}
              isSpinning={isSpinning}
              winnerIndex={winnerIndex}
              onSpinStart={handleSpinStart}
              onSpinComplete={handleSpinComplete}
              spinTriggerCount={spinTriggerCount}
            />

            {currentWinner && winnerIndex !== null && (
              <WinnerBanner
                winner={currentWinner}
                winnerIndex={winnerIndex}
                locationLabel={activeLocationLabel}
                onSpinAgain={triggerSpin}
              />
            )}

            <RecommendationList
              items={recommendations}
              locationLabel={activeLocationLabel}
              isSampleData={isSampleData}
              isLoading={isLoading}
              winnerIndex={winnerIndex}
              onSelectManualWinner={(idx) => setWinnerIndex(idx)}
              onRegenerate={() => requestRecommendations(true)}
            />
          </div>
        </div>
      </main>

      <footer className="mt-12 border-t border-[#E7E3DC] bg-[#F8F7F4] py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#78716C] sm:px-6 lg:px-8">
          <span>今天吃什麼？智慧決策轉盤</span>
          <span>實際營業與菜單價格請以現場或地圖標示為準</span>
        </div>
      </footer>
      <Analytics />
    </div>
  );
}
