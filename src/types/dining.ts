export type BudgetId = 'under_100' | '100_200' | '200_350' | 'over_350';

export type DiningStyleId = 'any' | 'quick_takeout' | 'warm_soup' | 'group_sitdown' | 'other';

export interface BudgetTier {
  id: BudgetId;
  label: string;
  rangeText: string;
  promptHint: string;
}

export interface DietaryOption {
  id: string;
  label: string;
  promptHint: string;
}

export interface DiningStyleOption {
  id: Exclude<DiningStyleId, 'other'>;
  label: string;
  promptHint: string;
}

export interface MealRecommendation {
  id: string;
  restaurantName: string;
  signatureDish: string;
  category: string;
  priceEstimate: string;
  distanceMeters: number;
  walkMinutes: number;
  bikeMinutes: number;
  scooterMinutes: number;
  businessStatus: string;
  businessHours: string;
  storeAddress?: string;
  reason: string;
  dietaryMatch: string;
  mapQuery: string;
}

export interface RecommendRequestPayload {
  location: string;
  budgetId: BudgetId;
  dietaryIds: string[];
  customDietary?: string;
  diningStyle: DiningStyleId | null;
  customDiningStyle?: string;
  count: number;
  clientTimeLabel?: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  excludeNames?: string[];
}

export interface RecommendResponsePayload {
  recommendations: MealRecommendation[];
  locationLabel: string;
  generatedAt: string;
  noMatch?: boolean;
  noMatchMessage?: string;
}

export interface NearbyLandmarksResponse {
  areaLabel: string;
  landmarks: string[];
}
