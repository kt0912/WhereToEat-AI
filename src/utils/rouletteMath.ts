import type {
  BudgetId,
  BudgetTier,
  DietaryOption,
  DiningStyleId,
  DiningStyleOption,
  MealRecommendation,
  RecommendRequestPayload,
} from '../types/dining.js';

export const BUDGET_TIERS: BudgetTier[] = [
  {
    id: 'under_100',
    label: '100 元以下',
    rangeText: 'NT$ 60–100',
    promptHint: '銅板省錢價，每人新台幣 100 元以內（如便當、麵攤、飯糰、水餃、巷弄小吃）',
  },
  {
    id: '100_200',
    label: '100–200 元',
    rangeText: 'NT$ 100–200',
    promptHint: '學生日常價位，每人新台幣 100 至 200 元之間（如丼飯、拉麵、咖哩飯、健康餐盒、義大利麵）',
  },
  {
    id: '200_350',
    label: '200–350 元',
    rangeText: 'NT$ 200–350',
    promptHint: '小確幸或聚餐價位，每人新台幣 200 至 350 元（如日式定食、早午餐、小火鍋、泰式簡餐）',
  },
  {
    id: 'over_350',
    label: '350 元以上',
    rangeText: 'NT$ 350+',
    promptHint: '慶祝或大餐預算，每人新台幣 350 元以上（如燒肉、居酒屋、質感義法餐廳、特色鍋物）',
  },
];

export const DIETARY_OPTIONS: DietaryOption[] = [
  { id: 'vegetarian', label: '蔬食 / 素食', promptHint: '必須提供蛋奶素或純素可食的主餐選項' },
  { id: 'no_spicy', label: '不吃辣', promptHint: '餐點不可含有辣味或需可完全做不辣' },
  { id: 'no_beef', label: '不吃牛', promptHint: '不可包含牛肉或牛骨湯底' },
  { id: 'no_seafood', label: '不吃海鮮', promptHint: '避開魚蝦蟹貝等海鮮過敏原' },
  { id: 'light_healthy', label: '清淡少油', promptHint: '偏好原型食物、清湯、少油炸或健康水煮餐' },
  { id: 'high_protein', label: '高蛋白健身', promptHint: '肉類、豆腐或蛋類蛋白質份量充足' },
];

export const DINING_STYLE_OPTIONS: DiningStyleOption[] = [
  { id: 'any', label: '不限形式', promptHint: '內用或外帶皆可，選擇多樣化' },
  { id: 'quick_takeout', label: '趕課快吃', promptHint: '出餐快速、方便外帶或 15 分鐘內完食' },
  { id: 'warm_soup', label: '喝湯暖胃', promptHint: '優先考慮湯麵、鍋物、粥品等熱湯類' },
  { id: 'group_sitdown', label: '同學聚餐', promptHint: '有舒適內用座位、適合 2–6 位同學聊天吃飯' },
];

export const LOCATION_PRESETS: string[] = [
  '台大公館商圈',
  '清大夜市',
  '逢甲商圈',
  '成大育樂街',
  '政大指南路',
  '台北車站微風',
];

export const MIN_RECOMMEND_COUNT = 1;
export const MAX_RECOMMEND_COUNT = 5;
export const DEFAULT_RECOMMEND_COUNT = 3;

export const WHEEL_SLICE_THEMES = [
  {
    fill: '#C9421D',
    text: '#FFFFFF',
    subtext: '#FFE8E0',
    dot: '#FFD1C2',
    label: '紅椒橘',
  },
  {
    fill: '#2B5B6C',
    text: '#FFFFFF',
    subtext: '#D8EDF4',
    dot: '#BCE0EC',
    label: '海鹽藍',
  },
  {
    fill: '#9A630A',
    text: '#FFFFFF',
    subtext: '#FFF3D6',
    dot: '#FFE6AE',
    label: '薑黃金',
  },
  {
    fill: '#2F6B4F',
    text: '#FFFFFF',
    subtext: '#DCF2E6',
    dot: '#BCE3CE',
    label: '羅勒綠',
  },
  {
    fill: '#6D4C7D',
    text: '#FFFFFF',
    subtext: '#EFE5F5',
    dot: '#DFCCEA',
    label: '紫蘇梅',
  },
] as const;

export function computeTravelMetrics(rawDistanceMeters: number): {
  distanceMeters: number;
  walkMinutes: number;
  bikeMinutes: number;
  scooterMinutes: number;
} {
  const safeDistance = Number.isFinite(rawDistanceMeters)
    ? Math.max(50, Math.round(rawDistanceMeters))
    : 500;
  return {
    distanceMeters: safeDistance,
    walkMinutes: Math.max(1, Math.round(safeDistance / 75)),
    bikeMinutes: Math.max(1, Math.round(safeDistance / 230)),
    scooterMinutes: Math.max(1, Math.ceil(safeDistance / 450)),
  };
}

export function formatDistanceLabel(distanceMeters: number): string {
  const safe = Number.isFinite(distanceMeters) ? Math.max(0, Math.round(distanceMeters)) : 0;
  if (safe >= 1000) {
    return `${(safe / 1000).toFixed(1)} 公里`;
  }
  return `${safe} 公尺`;
}

export const DEFAULT_SAMPLE_RECOMMENDATIONS: MealRecommendation[] = [
  {
    id: 'sample-1',
    restaurantName: '藍家割包',
    signatureDish: '綜合偏瘦割包＋四神湯',
    category: '台式小吃',
    priceEstimate: 'NT$ 140',
    ...computeTravelMetrics(320),
    businessStatus: '營業中',
    businessHours: '11:00–23:00',
    storeAddress: '台北市中正區羅斯福路三段316巷8弄3號',
    reason: '公館高人氣老字號，割包肥瘦可客製不加辣，搭配溫潤四神湯剛剛好在學生日常預算內。',
    dietaryMatch: '不吃辣 · 在地名店',
    mapQuery: '藍家割包 台北市中正區羅斯福路三段316巷8弄3號',
  },
  {
    id: 'sample-2',
    restaurantName: '銀座越南美食',
    signatureDish: '嫩雞絲河粉（不辣）',
    category: '越式料理',
    priceEstimate: 'NT$ 135',
    ...computeTravelMetrics(480),
    businessStatus: '營業中',
    businessHours: '11:00–21:00',
    storeAddress: '台北市中正區羅斯福路三段286巷4弄6號',
    reason: '清甜大骨雞湯配滑順河粉爽口不油膩，出餐速度很快，趕下午第一堂課也來得及。',
    dietaryMatch: '不吃辣 · 清淡少油',
    mapQuery: '銀座越南美食 台北市中正區羅斯福路三段286巷4弄6號',
  },
  {
    id: 'sample-3',
    restaurantName: '小飯館兒',
    signatureDish: '醬燒烤肉飯（不辣）',
    category: '韓式料理',
    priceEstimate: 'NT$ 160',
    ...computeTravelMetrics(620),
    businessStatus: '即將休息',
    businessHours: '11:00–14:30、17:00–21:30',
    storeAddress: '台北市中正區汀州路三段202號',
    reason: '台大學生常去的平價韓式餐館，份量充足還附海帶芽與白飯無限續，高 CP 值吃超飽。',
    dietaryMatch: '不吃辣可選 · 份量十足',
    mapQuery: '小飯館兒 台北市中正區汀州路三段202號',
  },
  {
    id: 'sample-4',
    restaurantName: '大盛豬排專門店',
    signatureDish: '酥炸腰內豬排定食',
    category: '日式定食',
    priceEstimate: 'NT$ 185',
    ...computeTravelMetrics(780),
    businessStatus: '營業中',
    businessHours: '11:30–14:30、17:00–21:00',
    storeAddress: '台北市中正區羅斯福路四段52巷16弄15號',
    reason: '厚切腰內肉酥嫩多汁且附高麗菜絲與味噌湯，免服務費兩百元有找，內用空間舒適。',
    dietaryMatch: '不吃牛 · 不吃辣',
    mapQuery: '大盛豬排專門店 台北市中正區羅斯福路四段52巷16弄15號',
  },
  {
    id: 'sample-5',
    restaurantName: 'JJ 義式麵坊',
    signatureDish: '奶油鮮蔬嫩雞義大利麵',
    category: '義式料理',
    priceEstimate: 'NT$ 155',
    ...computeTravelMetrics(540),
    businessStatus: '午休中',
    businessHours: '11:30–14:30、17:00–20:30',
    storeAddress: '台北市中正區羅斯福路三段284巷9號',
    reason: '巷弄內口碑極佳的平價義大利麵，白醬濃郁溫和完全不辣，還附飲料相當划算。',
    dietaryMatch: '不吃牛 · 不吃辣',
    mapQuery: 'JJ 義式麵坊 台北市中正區羅斯福路三段284巷9號',
  },
];

export function buildStoreMapQuery(
  item: Pick<MealRecommendation, 'restaurantName' | 'storeAddress' | 'mapQuery'>,
  fallbackLocation = ''
): string {
  const name = item.restaurantName.trim();
  const addr = item.storeAddress?.trim() || '';
  const rawQuery = item.mapQuery?.trim() || '';
  const location = fallbackLocation.trim();

  if (rawQuery && name && rawQuery.includes(name)) {
    if (addr && !rawQuery.includes(addr)) {
      return `${name} ${addr}`.trim();
    }
    return rawQuery;
  }

  const placeContext = addr || location;
  if (name && placeContext) {
    return `${name} ${placeContext}`.trim();
  }
  return name || rawQuery || placeContext;
}

export function buildStoreMapUrl(
  item: Pick<MealRecommendation, 'restaurantName' | 'storeAddress' | 'mapQuery'>,
  fallbackLocation = ''
): string {
  const query = buildStoreMapQuery(item, fallbackLocation);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function getBusinessStatusClass(status: string): string {
  const s = status.trim();
  if (s.includes('營業中') || s.includes('24')) {
    return 'text-[#1F5E3B]';
  }
  if (s.includes('即將') || s.includes('午休')) {
    return 'text-[#92400E]';
  }
  if (s.includes('休息') || s.includes('公休') || s.includes('打烊')) {
    return 'text-[#991B1B]';
  }
  return 'text-[#57534E]';
}

export function formatClientTimeLabel(date: Date = new Date()): string {
  const weekdays = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
  const day = weekdays[date.getDay()] ?? '今日';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${hh}:${mm}`;
}

/**
 * Normalizes any degree angle into [0, 360).
 */
export function normalizeAngle(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Given a wheel whose slices start clockwise from 12 o'clock (slice 0 = [0, 360/N)),
 * and rotated clockwise by `rotationDeg`, returns the active slice index under the
 * fixed 12 o'clock pointer.
 */
export function computeSegmentAtAngle(rotationDeg: number, segmentCount: number): number {
  if (!Number.isFinite(rotationDeg) || segmentCount <= 0) {
    return 0;
  }
  const sliceAngle = 360 / segmentCount;
  const normalizedRotation = normalizeAngle(rotationDeg);
  // Rotating clockwise by R puts local wheel angle (360 - R) at 12 o'clock.
  const pointerAngleOnWheel = normalizeAngle(360 - normalizedRotation);
  const index = Math.floor(pointerAngleOnWheel / sliceAngle);
  return Math.min(segmentCount - 1, Math.max(0, index));
}

/**
 * Computes the next cumulative clockwise rotation (in degrees) so the wheel
 * spins forward `extraSpins` full revolutions and settles inside `targetIndex`.
 * `jitterRatio` (0..1) picks an interior position within [0.2, 0.8] of the slice
 * so the pointer never stops ambiguously near a divider line.
 */
export function computeTargetRotation(
  currentRotationDeg: number,
  targetIndex: number,
  segmentCount: number,
  extraSpins = 5,
  jitterRatio = 0.5
): number {
  if (segmentCount <= 0) {
    return currentRotationDeg;
  }
  const safeTargetIndex = ((targetIndex % segmentCount) + segmentCount) % segmentCount;
  const clampedJitter = Math.min(1, Math.max(0, Number.isFinite(jitterRatio) ? jitterRatio : 0.5));
  const sliceOffsetFraction = 0.2 + clampedJitter * 0.6;
  const sliceAngle = 360 / segmentCount;

  const targetLocalAngle = (safeTargetIndex + sliceOffsetFraction) * sliceAngle;
  const desiredModRotation = normalizeAngle(360 - targetLocalAngle);
  const currentMod = normalizeAngle(currentRotationDeg);

  let forwardDelta = desiredModRotation - currentMod;
  if (forwardDelta <= 0) {
    forwardDelta += 360;
  }

  const spins = Math.max(1, Math.floor(extraSpins));
  return currentRotationDeg + spins * 360 + forwardDelta;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  field?: 'location' | 'count' | 'customDietary' | 'customDiningStyle';
  sanitized?: RecommendRequestPayload;
}

const VALID_BUDGET_IDS = new Set<BudgetId>(['under_100', '100_200', '200_350', 'over_350']);
const VALID_STYLE_IDS = new Set<DiningStyleId>([
  'any',
  'quick_takeout',
  'warm_soup',
  'group_sitdown',
  'other',
]);
const VALID_DIETARY_IDS = new Set<string>(DIETARY_OPTIONS.map((item) => item.id));

export function parseRecommendationCount(raw: unknown): number | null {
  if (typeof raw === 'number') {
    if (Number.isInteger(raw) && raw >= MIN_RECOMMEND_COUNT && raw <= MAX_RECOMMEND_COUNT) {
      return raw;
    }
    return null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const parsed = Number(trimmed);
    if (
      Number.isInteger(parsed) &&
      parsed >= MIN_RECOMMEND_COUNT &&
      parsed <= MAX_RECOMMEND_COUNT
    ) {
      return parsed;
    }
  }
  return null;
}

export function validateRecommendInput(
  input: Partial<Omit<RecommendRequestPayload, 'count'>> & {
    count?: unknown;
    dietaryOtherEnabled?: boolean;
  }
): ValidationResult {
  const location = typeof input.location === 'string' ? input.location.trim() : '';
  if (!location) {
    return {
      valid: false,
      field: 'location',
      error: '請輸入目前位置或地址，或點擊「使用 GPS 定位」。',
    };
  }
  if (location.length > 80) {
    return {
      valid: false,
      field: 'location',
      error: '位置名稱請控制在 80 個字以內。',
    };
  }

  const rawCount = input.count === undefined ? DEFAULT_RECOMMEND_COUNT : input.count;
  const count = parseRecommendationCount(rawCount);
  if (count === null) {
    return {
      valid: false,
      field: 'count',
      error: `推薦家數請輸入 ${MIN_RECOMMEND_COUNT} 到 ${MAX_RECOMMEND_COUNT} 之間的整數。`,
    };
  }

  const customDietary =
    typeof input.customDietary === 'string' ? input.customDietary.trim() : '';
  if (input.dietaryOtherEnabled && !customDietary) {
    return {
      valid: false,
      field: 'customDietary',
      error: '請輸入自訂的飲食限制與偏好，或取消點選「其他」。',
    };
  }
  if (customDietary.length > 60) {
    return {
      valid: false,
      field: 'customDietary',
      error: '自訂飲食限制請控制在 60 個字以內。',
    };
  }

  const diningStyle: DiningStyleId | null =
    input.diningStyle && VALID_STYLE_IDS.has(input.diningStyle) ? input.diningStyle : null;

  const customDiningStyle =
    typeof input.customDiningStyle === 'string' ? input.customDiningStyle.trim() : '';
  if (diningStyle === 'other' && !customDiningStyle) {
    return {
      valid: false,
      field: 'customDiningStyle',
      error: '請輸入自訂的用餐情境，或改選其他項目／清除。',
    };
  }
  if (customDiningStyle.length > 60) {
    return {
      valid: false,
      field: 'customDiningStyle',
      error: '自訂用餐情境請控制在 60 個字以內。',
    };
  }

  const budgetId: BudgetId =
    input.budgetId && VALID_BUDGET_IDS.has(input.budgetId) ? input.budgetId : '100_200';

  const rawDietary = Array.isArray(input.dietaryIds) ? input.dietaryIds : [];
  const dietaryIds = Array.from(
    new Set(rawDietary.filter((id): id is string => typeof id === 'string' && VALID_DIETARY_IDS.has(id)))
  );

  const excludeNames = Array.isArray(input.excludeNames)
    ? input.excludeNames
        .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
        .map((n) => n.trim())
        .slice(0, 12)
    : undefined;

  const coordinates =
    input.coordinates &&
    typeof input.coordinates.latitude === 'number' &&
    typeof input.coordinates.longitude === 'number' &&
    Number.isFinite(input.coordinates.latitude) &&
    Number.isFinite(input.coordinates.longitude)
      ? {
          latitude: input.coordinates.latitude,
          longitude: input.coordinates.longitude,
        }
      : undefined;

  const clientTimeLabel =
    typeof input.clientTimeLabel === 'string' && input.clientTimeLabel.trim().length > 0
      ? input.clientTimeLabel.trim().slice(0, 32)
      : undefined;

  return {
    valid: true,
    sanitized: {
      location,
      budgetId,
      dietaryIds,
      customDietary: customDietary || undefined,
      diningStyle,
      customDiningStyle: diningStyle === 'other' ? customDiningStyle : undefined,
      count,
      clientTimeLabel,
      coordinates,
      excludeNames,
    },
  };
}
