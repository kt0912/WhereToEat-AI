import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSegmentAtAngle,
  computeTargetRotation,
  normalizeAngle,
  parseRecommendationCount,
  validateRecommendInput,
} from './rouletteMath';

test('normalizeAngle wraps negative and multi-turn degrees cleanly', () => {
  assert.equal(normalizeAngle(0), 0);
  assert.equal(normalizeAngle(360), 0);
  assert.equal(normalizeAngle(450), 90);
  assert.equal(normalizeAngle(-90), 270);
  assert.equal(normalizeAngle(-450), 270);
});

test('computeSegmentAtAngle resolves 1 to 5 slices accurately clockwise from 12 oclock', () => {
  assert.equal(computeSegmentAtAngle(0, 1), 0);
  assert.equal(computeSegmentAtAngle(180, 1), 0);

  // 2 slices: [0, 180) and [180, 360)
  assert.equal(computeSegmentAtAngle(270, 2), 0);
  assert.equal(computeSegmentAtAngle(90, 2), 1);

  // 3 slices: [0, 120), [120, 240), [240, 360)
  assert.equal(computeSegmentAtAngle(300, 3), 0);
  assert.equal(computeSegmentAtAngle(180, 3), 1);
  assert.equal(computeSegmentAtAngle(60, 3), 2);
  assert.equal(computeSegmentAtAngle(300 + 360 * 5, 3), 0);

  // 5 slices: 72deg each
  assert.equal(computeSegmentAtAngle(324, 5), 0);
  assert.equal(computeSegmentAtAngle(252, 5), 1);
  assert.equal(computeSegmentAtAngle(180, 5), 2);
  assert.equal(computeSegmentAtAngle(108, 5), 3);
  assert.equal(computeSegmentAtAngle(36, 5), 4);
});

test('computeTargetRotation always advances forward and lands inside targetIndex across counts 1..5', () => {
  for (const count of [1, 2, 3, 4, 5]) {
    for (let startAngle = 0; startAngle < 720; startAngle += 73) {
      for (let targetIndex = 0; targetIndex < count; targetIndex++) {
        for (const jitter of [0, 0.5, 1]) {
          const nextAngle = computeTargetRotation(startAngle, targetIndex, count, 5, jitter);
          assert.ok(
            nextAngle >= startAngle + 5 * 360,
            `Expected ${nextAngle} >= ${startAngle + 1800}`
          );
          const resolved = computeSegmentAtAngle(nextAngle, count);
          assert.equal(
            resolved,
            targetIndex,
            `count=${count}, start=${startAngle}, target=${targetIndex}, jitter=${jitter}, nextAngle=${nextAngle} resolved to ${resolved}`
          );
        }
      }
    }
  }
});

test('parseRecommendationCount accepts integers 1..5 and rejects invalid values', () => {
  for (const n of [1, 2, 3, 4, 5]) {
    assert.equal(parseRecommendationCount(n), n);
    assert.equal(parseRecommendationCount(String(n)), n);
  }
  for (const bad of [0, 6, -1, 2.5, '0', '6', '', 'abc', null]) {
    assert.equal(parseRecommendationCount(bad), null);
  }
});

test('validateRecommendInput enforces location and count bounds 1..5', () => {
  const invalidLoc = validateRecommendInput({ location: '   ', budgetId: '100_200', count: 3 });
  assert.equal(invalidLoc.valid, false);
  assert.equal(invalidLoc.field, 'location');

  const invalidCountLow = validateRecommendInput({ location: '清大夜市', count: 0 });
  assert.equal(invalidCountLow.valid, false);
  assert.equal(invalidCountLow.field, 'count');

  const invalidCountHigh = validateRecommendInput({ location: '清大夜市', count: 6 });
  assert.equal(invalidCountHigh.valid, false);
  assert.equal(invalidCountHigh.field, 'count');

  const valid = validateRecommendInput({
    location: '  台大公館商圈  ',
    budgetId: '100_200',
    dietaryIds: ['no_spicy', 'vegetarian', 'no_spicy', 'unknown_tag'],
    diningStyle: 'quick_takeout',
    count: 5,
    clientTimeLabel: '週四 12:30',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.sanitized, {
    location: '台大公館商圈',
    budgetId: '100_200',
    dietaryIds: ['no_spicy', 'vegetarian'],
    customDietary: undefined,
    diningStyle: 'quick_takeout',
    customDiningStyle: undefined,
    count: 5,
    clientTimeLabel: '週四 12:30',
    coordinates: undefined,
    excludeNames: undefined,
  });
});

test('validateRecommendInput handles cleared diningStyle and custom "other" inputs', () => {
  const cleared = validateRecommendInput({
    location: '逢甲商圈',
    dietaryIds: [],
    diningStyle: null,
    count: 3,
  });
  assert.equal(cleared.valid, true);
  assert.equal(cleared.sanitized?.diningStyle, null);

  const missingCustomDietary = validateRecommendInput({
    location: '逢甲商圈',
    dietaryOtherEnabled: true,
    customDietary: '   ',
    count: 3,
  });
  assert.equal(missingCustomDietary.valid, false);
  assert.equal(missingCustomDietary.field, 'customDietary');

  const missingCustomStyle = validateRecommendInput({
    location: '逢甲商圈',
    diningStyle: 'other',
    customDiningStyle: '',
    count: 3,
  });
  assert.equal(missingCustomStyle.valid, false);
  assert.equal(missingCustomStyle.field, 'customDiningStyle');

  const validCustom = validateRecommendInput({
    location: '逢甲商圈',
    dietaryIds: ['no_spicy'],
    dietaryOtherEnabled: true,
    customDietary: ' 不吃香菜 ',
    diningStyle: 'other',
    customDiningStyle: ' 適合獨自閱讀 ',
    count: 2,
  });
  assert.equal(validCustom.valid, true);
  assert.equal(validCustom.sanitized?.customDietary, '不吃香菜');
  assert.equal(validCustom.sanitized?.customDiningStyle, '適合獨自閱讀');
});

test('getBusinessStatusClass and formatClientTimeLabel produce expected outputs', async () => {
  const { getBusinessStatusClass, formatClientTimeLabel } = await import('./rouletteMath');
  assert.equal(getBusinessStatusClass('營業中'), 'text-[#1F5E3B]');
  assert.equal(getBusinessStatusClass('午休中'), 'text-[#92400E]');
  assert.equal(getBusinessStatusClass('即將休息'), 'text-[#92400E]');
  assert.equal(getBusinessStatusClass('休息中'), 'text-[#991B1B]');
  assert.equal(formatClientTimeLabel(new Date('2026-12-03T09:05:00')), '週四 09:05');
});

test('buildStoreMapQuery and buildStoreMapUrl always target store name and location', async () => {
  const { buildStoreMapQuery, buildStoreMapUrl, computeTravelMetrics, formatDistanceLabel } =
    await import('./rouletteMath');
  assert.equal(
    buildStoreMapQuery(
      {
        restaurantName: '藍家割包',
        storeAddress: '台北市中正區羅斯福路三段316巷8弄3號',
        mapQuery: '台大公館商圈 割包',
      },
      '台大公館商圈'
    ),
    '藍家割包 台北市中正區羅斯福路三段316巷8弄3號'
  );
  assert.equal(
    buildStoreMapQuery(
      {
        restaurantName: '小飯館兒',
        mapQuery: '台大公館商圈 韓式料理',
      },
      '台大公館商圈'
    ),
    '小飯館兒 台大公館商圈'
  );
  assert.ok(
    buildStoreMapUrl(
      {
        restaurantName: '銀座越南美食',
        storeAddress: '台北市中正區羅斯福路三段286巷4弄6號',
        mapQuery: '銀座越南美食',
      },
      '台大公館商圈'
    ).includes(encodeURIComponent('銀座越南美食 台北市中正區羅斯福路三段286巷4弄6號'))
  );

  const metrics = computeTravelMetrics(900);
  assert.equal(metrics.distanceMeters, 900);
  assert.equal(metrics.walkMinutes, 12);
  assert.equal(metrics.bikeMinutes, 4);
  assert.equal(metrics.scooterMinutes, 2);
  assert.equal(formatDistanceLabel(450), '450 公尺');
  assert.equal(formatDistanceLabel(1000), '1.0 公里');
});
