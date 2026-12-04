import type { MealRecommendation, NearbyLandmarksResponse } from '../types/dining.js';
import { buildStoreMapQuery, computeTravelMetrics } from './rouletteMath.js';

export interface ParsedGeminiError {
  status?: number;
  message: string;
  isTransient: boolean;
}

export interface ParsedRecommendationResult {
  hasMatch: boolean;
  noMatchReason?: string;
  recommendations: MealRecommendation[];
}

/**
 * Normalizes SDK ApiError, nested JSON error strings, network errors, and timeouts
 * into a structured single-line diagnostic and transient retry flag.
 */
export function parseGeminiErrorInfo(err: unknown): ParsedGeminiError {
  const errObj = (err && typeof err === 'object' ? err : {}) as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
    name?: unknown;
    cause?: unknown;
  };

  let status = typeof errObj.status === 'number' ? errObj.status : undefined;
  let message =
    typeof errObj.message === 'string' && errObj.message.trim().length > 0
      ? errObj.message.trim()
      : err instanceof Error
        ? err.message
        : String(err);

  if (!status && typeof errObj.code === 'number') {
    status = errObj.code;
  }

  // @google/genai ApiError often serializes `{ "error": { "code": 503, "message": "...", "status": "UNAVAILABLE" } }` inside `message`.
  if (message.startsWith('{') && message.endsWith('}')) {
    try {
      const parsed = JSON.parse(message) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed.error) {
        if (!status && typeof parsed.error.code === 'number') {
          status = parsed.error.code;
        }
        const nestedMsg = [parsed.error.status, parsed.error.message]
          .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
          .join(': ');
        if (nestedMsg) {
          message = nestedMsg;
        }
      }
    } catch {
      // Keep original message if not valid JSON
    }
  }

  const singleLineMessage = message.replace(/\s+/g, ' ').trim();
  const upper = singleLineMessage.toUpperCase();
  const errCodeStr = typeof errObj.code === 'string' ? errObj.code.toUpperCase() : '';
  const errName = typeof errObj.name === 'string' ? errObj.name.toUpperCase() : '';

  const isAuthOrConfigError =
    status === 400 ||
    status === 401 ||
    status === 403 ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY NOT VALID') ||
    upper.includes('PERMISSION_DENIED');

  const isTransient =
    !isAuthOrConfigError &&
    (status === 429 ||
      status === 500 ||
      status === 502 ||
      status === 503 ||
      status === 504 ||
      upper.includes('UNAVAILABLE') ||
      upper.includes('HIGH DEMAND') ||
      upper.includes('RESOURCE_EXHAUSTED') ||
      upper.includes('OVERLOADED') ||
      upper.includes('RATE LIMIT') ||
      upper.includes('FETCH FAILED') ||
      upper.includes('TIMEOUT') ||
      upper.includes('TIMED OUT') ||
      upper.includes('EMPTY_RESPONSE') ||
      upper.includes('INVALID_JSON') ||
      errCodeStr === 'ECONNRESET' ||
      errCodeStr === 'ETIMEDOUT' ||
      errCodeStr === 'ECONNREFUSED' ||
      errCodeStr === 'EAI_AGAIN' ||
      errName === 'ABORTERROR' ||
      errName === 'SYNTAXERROR');

  return {
    status,
    message: singleLineMessage,
    isTransient,
  };
}

function stripJsonFences(rawText: string): string {
  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }
  if (!cleaned.startsWith('{')) {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
    }
  }
  return cleaned;
}

/**
 * Extracts and validates the `recommendations` array from raw model JSON text,
 * enforcing the 500-1000m search radius (<= 1000m) and computing walk/bike/scooter metrics.
 */
export function parseRecommendationsJson(
  rawText: string,
  location: string,
  expectedCount: number
): ParsedRecommendationResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('EMPTY_RESPONSE: AI returned empty text');
  }

  const cleaned = stripJsonFences(trimmed);
  let parsed: {
    hasMatch?: boolean;
    noMatchReason?: string;
    recommendations?: Array<
      Partial<MealRecommendation> & { distanceMeters?: unknown; walkMinutes?: unknown }
    >;
  };

  try {
    parsed = JSON.parse(cleaned) as typeof parsed;
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new Error(`INVALID_JSON: ${reason}`);
  }

  const noMatchReason =
    typeof parsed.noMatchReason === 'string' && parsed.noMatchReason.trim().length > 0
      ? parsed.noMatchReason.trim()
      : undefined;

  if (parsed.hasMatch === false) {
    return {
      hasMatch: false,
      noMatchReason:
        noMatchReason ??
        `在「${location}」方圓 500～1000 公尺內找不到符合目前條件的店家，請重新輸入位置或調整條件。`,
      recommendations: [],
    };
  }

  const rawList = Array.isArray(parsed.recommendations)
    ? parsed.recommendations.slice(0, expectedCount)
    : [];

  const stamp = Date.now();
  const recommendations: MealRecommendation[] = [];

  rawList.forEach((item, idx) => {
    const rawMeters = Number(item.distanceMeters);
    const fallbackMeters = Number.isFinite(Number(item.walkMinutes))
      ? Math.round(Number(item.walkMinutes) * 75)
      : 500;
    const candidateMeters = Number.isFinite(rawMeters) && rawMeters > 0 ? rawMeters : fallbackMeters;

    // Enforce the 500-1000m radius boundary (allow up to 1000m)
    if (candidateMeters > 1000) {
      return;
    }

    const travel = computeTravelMetrics(candidateMeters);
    const restaurantName = String(item.restaurantName || `推薦店家 ${idx + 1}`).trim();
    const storeAddress =
      typeof item.storeAddress === 'string' && item.storeAddress.trim().length > 0
        ? item.storeAddress.trim()
        : undefined;
    const rawMapQuery = typeof item.mapQuery === 'string' ? item.mapQuery.trim() : '';

    recommendations.push({
      id: `ai-${stamp}-${recommendations.length + 1}`,
      restaurantName,
      signatureDish: String(item.signatureDish || '招牌主餐').trim(),
      category: String(item.category || '精選美食').trim(),
      priceEstimate: String(item.priceEstimate || 'NT$ 150').trim(),
      distanceMeters: travel.distanceMeters,
      walkMinutes: travel.walkMinutes,
      bikeMinutes: travel.bikeMinutes,
      scooterMinutes: travel.scooterMinutes,
      businessStatus: String(item.businessStatus || '營業中').trim(),
      businessHours: String(item.businessHours || '11:00–21:00').trim(),
      storeAddress,
      reason: String(item.reason || '符合你設定的預算與飲食條件。').trim(),
      dietaryMatch: String(item.dietaryMatch || '符合條件').trim(),
      mapQuery: buildStoreMapQuery(
        { restaurantName, storeAddress, mapQuery: rawMapQuery },
        location
      ),
    });
  });

  if (recommendations.length === 0) {
    return {
      hasMatch: false,
      noMatchReason:
        noMatchReason ??
        `在「${location}」方圓 500～1000 公尺內找不到符合目前條件的店家，請重新輸入位置或放寬條件。`,
      recommendations: [],
    };
  }

  return {
    hasMatch: true,
    recommendations,
  };
}

/**
 * Parses AREA / LANDMARKS output (or JSON) from nearby-landmarks lookup into clean distinct labels.
 */
export function parseNearbyLandmarksText(
  rawText: string,
  groundingTitles: string[] = []
): NearbyLandmarksResponse {
  const trimmed = rawText.trim();
  let areaLabel = '';
  const landmarks: string[] = [];

  if (trimmed.startsWith('{') || trimmed.includes('"landmarks"')) {
    try {
      const parsed = JSON.parse(stripJsonFences(trimmed)) as {
        areaLabel?: string;
        landmarks?: unknown[];
      };
      if (typeof parsed.areaLabel === 'string') {
        areaLabel = parsed.areaLabel.trim();
      }
      if (Array.isArray(parsed.landmarks)) {
        for (const item of parsed.landmarks) {
          if (typeof item === 'string' && item.trim()) {
            landmarks.push(item.trim());
          }
        }
      }
    } catch {
      // Fallback to line-based parsing
    }
  }

  if (!areaLabel || landmarks.length === 0) {
    const areaMatch = trimmed.match(/(?:AREA|目前區域|所在位置)\s*[:：]\s*(.+)/i);
    if (areaMatch?.[1] && !areaLabel) {
      areaLabel = areaMatch[1].replace(/[*`]/g, '').trim();
    }

    const landmarksMatch = trimmed.match(/(?:LANDMARKS|明顯地點|附近地標)\s*[:：]\s*(.+)/i);
    if (landmarksMatch?.[1] && landmarks.length === 0) {
      const parts = landmarksMatch[1]
        .split(/[|、,，/]+/)
        .map((s) => s.replace(/[*`]/g, '').trim())
        .filter((s) => s.length >= 2 && s.length <= 24);
      landmarks.push(...parts);
    }
  }

  for (const title of groundingTitles) {
    const clean = title.trim();
    if (clean.length >= 2 && clean.length <= 24) {
      landmarks.push(clean);
    }
  }

  const deduped = Array.from(new Set(landmarks)).slice(0, 5);
  return {
    areaLabel: areaLabel || deduped[0] || '目前 GPS 定位位置',
    landmarks: deduped,
  };
}

