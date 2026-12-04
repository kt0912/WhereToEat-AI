import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseGeminiErrorInfo,
  parseNearbyLandmarksText,
  parseRecommendationsJson,
} from './geminiHelpers';

test('parseGeminiErrorInfo extracts nested JSON status and classifies transient errors', () => {
  const api503 = new Error(
    JSON.stringify({
      error: {
        code: 503,
        message: 'This model is currently experiencing high demand.',
        status: 'UNAVAILABLE',
      },
    })
  );
  const parsed503 = parseGeminiErrorInfo(api503);
  assert.equal(parsed503.status, 503);
  assert.equal(parsed503.isTransient, true);
  assert.ok(!parsed503.message.includes('\n'));

  const api429 = Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 });
  assert.equal(parseGeminiErrorInfo(api429).isTransient, true);

  const fetchErr = new Error('fetch failed');
  assert.equal(parseGeminiErrorInfo(fetchErr).isTransient, true);

  const auth403 = Object.assign(new Error('PERMISSION_DENIED: invalid key'), { status: 403 });
  const parsed403 = parseGeminiErrorInfo(auth403);
  assert.equal(parsed403.status, 403);
  assert.equal(parsed403.isTransient, false);
});

test('parseRecommendationsJson filters >1000m, computes travel times, and handles noMatch', () => {
  const fenced = [
    '```json',
    JSON.stringify({
      hasMatch: true,
      recommendations: [
        {
          restaurantName: '公館牛肉麵',
          signatureDish: '半筋半肉麵',
          category: '台式麵食',
          priceEstimate: 'NT$ 160',
          distanceMeters: 600,
          businessStatus: '營業中',
          businessHours: '11:00–21:00',
          storeAddress: '台北市中正區羅斯福路三段316巷',
          reason: '湯頭濃郁，距離中心約六百公尺。',
          dietaryMatch: '不吃辣',
          mapQuery: '台大公館商圈 牛肉麵',
        },
        {
          restaurantName: '太遠的店',
          signatureDish: '套餐',
          category: '台式',
          priceEstimate: 'NT$ 150',
          distanceMeters: 1600,
          businessStatus: '營業中',
          businessHours: '11:00–21:00',
          storeAddress: '台北市大安區敦化南路',
          reason: '超過一公里應被過濾。',
          dietaryMatch: '不吃辣',
          mapQuery: '太遠的店',
        },
      ],
    }),
    '```',
  ].join('\n');

  const result = parseRecommendationsJson(fenced, '台大公館', 3);
  assert.equal(result.hasMatch, true);
  assert.equal(result.recommendations.length, 1);
  assert.equal(result.recommendations[0].restaurantName, '公館牛肉麵');
  assert.equal(result.recommendations[0].distanceMeters, 600);
  assert.equal(result.recommendations[0].walkMinutes, 8);
  assert.equal(result.recommendations[0].bikeMinutes, 3);
  assert.equal(result.recommendations[0].scooterMinutes, 2);
  assert.equal(result.recommendations[0].mapQuery, '公館牛肉麵 台北市中正區羅斯福路三段316巷');

  const noMatchRes = parseRecommendationsJson(
    JSON.stringify({
      hasMatch: false,
      noMatchReason: '該位置方圓 500～1000 公尺內找不到符合條件的店家。',
      recommendations: [],
    }),
    '火星表面',
    3
  );
  assert.equal(noMatchRes.hasMatch, false);
  assert.equal(noMatchRes.recommendations.length, 0);
  assert.ok(noMatchRes.noMatchReason?.includes('500～1000'));

  assert.throws(() => parseRecommendationsJson('   ', '台大公館', 1), /EMPTY_RESPONSE/);
  assert.throws(() => parseRecommendationsJson('{bad json', '台大公館', 1), /INVALID_JSON/);
});

test('parseNearbyLandmarksText extracts area label and deduplicated landmarks', () => {
  const parsed = parseNearbyLandmarksText(
    'AREA: 台北市大安區公館一帶\nLANDMARKS: 捷運公館站 | 台灣大學正門口 | 水源市場 | 捷運公館站',
    ['自來水園區']
  );
  assert.equal(parsed.areaLabel, '台北市大安區公館一帶');
  assert.deepEqual(parsed.landmarks, ['捷運公館站', '台灣大學正門口', '水源市場', '自來水園區']);
});

