import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { BUDGET_TIERS, DIETARY_OPTIONS, DINING_STYLE_OPTIONS, validateRecommendInput, } from '../utils/rouletteMath.js';
import { parseGeminiErrorInfo, parseNearbyLandmarksText, parseRecommendationsJson, } from '../utils/geminiHelpers.js';
function getConfiguredApiKey() {
    const runtimeEnv = globalThis.process?.env;
    const apiKey = runtimeEnv?.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'GEMINI_API_KEY' || apiKey === 'MY_GEMINI_API_KEY') {
        return null;
    }
    return apiKey;
}
export function createGeminiClient() {
    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
        return null;
    }
    return new GoogleGenAI({
        apiKey,
        httpOptions: {
            headers: {
                'User-Agent': 'aistudio-build',
            },
        },
    });
}
export function getHealthPayload() {
    return {
        status: 'ok',
        aiConfigured: Boolean(getConfiguredApiKey()),
    };
}
export function buildRecommendationPrompt(payload) {
    const budget = BUDGET_TIERS.find((b) => b.id === payload.budgetId) ?? BUDGET_TIERS[1];
    const style = payload.diningStyle
        ? DINING_STYLE_OPTIONS.find((s) => s.id === payload.diningStyle)
        : undefined;
    const dietaryLabels = payload.dietaryIds
        .map((id) => DIETARY_OPTIONS.find((d) => d.id === id))
        .filter((d) => Boolean(d));
    const dietaryLines = dietaryLabels.map((d) => `- ${d.label}（${d.promptHint}）`);
    if (payload.customDietary) {
        dietaryLines.push(`- 其他自訂限制與偏好：${payload.customDietary}`);
    }
    const dietarySection = dietaryLines.length > 0 ? dietaryLines.join('\n') : '- 無特殊飲食限制';
    let styleText = '未特別指定用餐情境（內用或外帶皆可）';
    if (payload.diningStyle === 'other' && payload.customDiningStyle) {
        styleText = `其他自訂情境（${payload.customDiningStyle}）`;
    }
    else if (style) {
        styleText = `${style.label}（${style.promptHint}）`;
    }
    const coordsNote = payload.coordinates
        ? `（GPS 參考座標：緯度 ${payload.coordinates.latitude.toFixed(4)}、經度 ${payload.coordinates.longitude.toFixed(4)}）`
        : '';
    const excludeNote = payload.excludeNames && payload.excludeNames.length > 0
        ? `\n請避開以下剛出現過的店家或品項，提供新鮮不同的 ${payload.count} 個選擇：${payload.excludeNames.join('、')}`
        : '';
    const diversityRule = payload.count === 1
        ? '- 必須精準回傳 1 筆最符合條件的推薦。'
        : `- 必須精準回傳 ${payload.count} 筆推薦，且這 ${payload.count} 家的料理類別盡量不重複（例如不要全部都是咖哩或都是麵）。`;
    const timeLabel = payload.clientTimeLabel ||
        new Intl.DateTimeFormat('zh-TW', {
            timeZone: 'Asia/Taipei',
            weekday: 'short',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        }).format(new Date());
    return [
        '你是一位熟悉台灣各地美食與交通動線的在地美食顧問。',
        `請以「中心位置」為搜尋圓心，於方圓 500～1000 公尺範圍內（距離不得超過 1000 公尺），推薦最多「${payload.count} 家」最適合現在去吃的真實店家與招牌餐點：`,
        '',
        `1. 中心位置：${payload.location} ${coordsNote}`,
        `2. 目前時間：${timeLabel}`,
        `3. 每人預算：${budget.label}（${budget.promptHint}）`,
        `4. 飲食限制與偏好：\n${dietarySection}`,
        `5. 用餐形式：${styleText}`,
        excludeNote,
        '',
        '輸出要求：',
        diversityRule,
        '- 必須嚴格搜尋「中心位置」方圓 500～1000 公尺內真實存在、具明確店名的餐廳或小吃店；禁止只填餐點名稱或泛稱（如「巷口咖哩飯」），也嚴禁捏造店家或推薦超過 1000 公尺的店家。',
        '- 若「中心位置」無法辨識、過於偏僻，或方圓 500～1000 公尺內確實找不到任何符合預算／飲食限制／用餐形式的店家：請把 hasMatch 設為 false、recommendations 設為空陣列 []，並在 noMatchReason 用親切繁體中文提醒使用者重新輸入位置或調整條件。',
        '- 若找得到符合條件的店家，請將 hasMatch 設為 true，並填寫 distanceMeters（從中心位置出發的實際距離公尺數，50–1000 之間的整數）。',
        '- restaurantName 必須是完整具體的店家名稱（例如「藍家割包」、「小飯館兒」、「銀座越南美食」），不可只有料理或餐點名稱。',
        '- storeAddress 請提供該店家位於該區域的具體地址或清楚路段地標（例如「台北市中正區羅斯福路三段316巷8弄3號」）。',
        '- businessStatus 請依據「目前時間」與該類店家的常見營業時間，標註明確的營業狀態（從「營業中」、「即將休息」、「午休中」、「休息中」、「24 小時營業」擇一）。',
        '- businessHours 請提供常見營業時段摘要（例如 `11:00–21:00` 或 `11:30–14:30、17:00–21:00`）。',
        '- 每一家必須完全符合使用者的飲食限制，並在 dietaryMatch 用精簡 2-3 個詞彙說明符合點（用 `·` 分隔）。',
        '- reason 請用親切自然、有說服力的繁體中文（30-55 字），說明為什麼這個預算與距離最適合吃這家店與招牌菜。',
        '- priceEstimate 請用 `NT$ 數字` 格式（例如 `NT$ 145`），必須落在設定預算區間內。',
        '- mapQuery 必須用於 Google 地圖精準定位該店家（格式：`店家名稱 店家地址或路段`，不可只填餐點名稱）。',
    ].join('\n');
}
function runWithTimeout(promise, timeoutMs) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            reject(new Error(`TIMEOUT: Gemini request exceeded ${timeoutMs}ms`));
        }, timeoutMs);
        promise.then((value) => {
            clearTimeout(timer);
            resolve(value);
        }, (error) => {
            clearTimeout(timer);
            reject(error);
        });
    });
}
async function generateRecommendationsWithRetry(ai, prompt, location, count) {
    const modelsToTry = [
        'gemini-3.1-flash-lite',
        'gemini-3.1-flash-lite',
        'gemini-3.1-flash-lite',
        'gemini-3.1-flash-lite',
    ];
    const backoffsMs = [600, 1000, 1500];
    let lastError;
    for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
        const model = modelsToTry[attempt];
        try {
            const response = await runWithTimeout(ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            hasMatch: {
                                type: Type.BOOLEAN,
                                description: '方圓 500～1000 公尺內是否至少找到 1 家符合條件的店家',
                            },
                            noMatchReason: {
                                type: Type.STRING,
                                description: '當 hasMatch 為 false 時，說明原因並建議使用者重新輸入位置或條件',
                            },
                            recommendations: {
                                type: Type.ARRAY,
                                description: `方圓 500～1000 公尺內最多 ${count} 家推薦店家`,
                                items: {
                                    type: Type.OBJECT,
                                    properties: {
                                        restaurantName: {
                                            type: Type.STRING,
                                            description: '真實具體的店家名稱（如：藍家割包、小飯館兒，禁止只填餐點名稱，16字以內）',
                                        },
                                        signatureDish: {
                                            type: Type.STRING,
                                            description: '推薦點購的具體主餐名稱（18字以內）',
                                        },
                                        category: {
                                            type: Type.STRING,
                                            description: '料理類型（例如：日式丼飯、台式便當、韓式料理、健康餐盒）',
                                        },
                                        priceEstimate: {
                                            type: Type.STRING,
                                            description: '預估價格，例如 NT$ 145',
                                        },
                                        distanceMeters: {
                                            type: Type.INTEGER,
                                            description: '從中心位置出發的預估距離公尺數（整數 50-1000）',
                                        },
                                        businessStatus: {
                                            type: Type.STRING,
                                            description: '目前營業狀態，例如：營業中、即將休息、午休中、休息中、24 小時營業',
                                        },
                                        businessHours: {
                                            type: Type.STRING,
                                            description: '常見營業時段，例如：11:00–21:00',
                                        },
                                        storeAddress: {
                                            type: Type.STRING,
                                            description: '店家地址或明確路段位置，例如：台北市中正區羅斯福路三段316巷8弄3號',
                                        },
                                        reason: {
                                            type: Type.STRING,
                                            description: '30-55 字推薦理由，說明為何符合預算、飲食限制與目前位置',
                                        },
                                        dietaryMatch: {
                                            type: Type.STRING,
                                            description: '符合條件摘要，例如：不吃辣 · 高蛋白',
                                        },
                                        mapQuery: {
                                            type: Type.STRING,
                                            description: 'Google 地圖搜尋店家位置的關鍵字（必須包含店家名稱與地址或路段）',
                                        },
                                    },
                                    required: [
                                        'restaurantName',
                                        'signatureDish',
                                        'category',
                                        'priceEstimate',
                                        'distanceMeters',
                                        'businessStatus',
                                        'businessHours',
                                        'storeAddress',
                                        'reason',
                                        'dietaryMatch',
                                        'mapQuery',
                                    ],
                                },
                            },
                        },
                        required: ['hasMatch', 'recommendations'],
                    },
                },
            }), 20_000);
            return parseRecommendationsJson(response.text ?? '', location, count);
        }
        catch (err) {
            lastError = err;
            const info = parseGeminiErrorInfo(err);
            if (!info.isTransient || attempt === modelsToTry.length - 1) {
                throw err;
            }
            const baseDelay = backoffsMs[attempt] ?? 1500;
            const jitter = Math.floor(Math.random() * 250);
            console.warn(`[/api/recommend] Transient attempt ${attempt + 1}/${modelsToTry.length} (${model}) status=${info.status ?? 'n/a'}: ${info.message}`);
            await new Promise((resolve) => setTimeout(resolve, baseDelay + jitter));
        }
    }
    throw lastError;
}
async function fetchNearbyLandmarksWithGps(ai, latitude, longitude) {
    try {
        const response = await runWithTimeout(ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: [
                `使用者目前 GPS 座標為緯度 ${latitude.toFixed(5)}、經度 ${longitude.toFixed(5)}。`,
                '請找出這個位置所在區域名稱，以及方圓 1 公里內最明顯、同學常用來定位的地標（例如捷運站、大學校門、知名市場、大型地標或商圈路口，4 至 5 個）。',
                '請嚴格依照下列兩行純文字格式回覆，不要加入其他說明：',
                'AREA: <所在縣市行政區與路段或區域簡稱>',
                'LANDMARKS: <地標1> | <地標2> | <地標3> | <地標4> | <地標5>',
            ].join('\n'),
            config: {
                tools: [{ googleMaps: {} }],
                toolConfig: {
                    retrievalConfig: {
                        latLng: { latitude, longitude },
                    },
                },
            },
        }), 7_000);
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
        const groundingTitles = Array.isArray(chunks)
            ? chunks
                .map((c) => c.maps?.title)
                .filter((t) => typeof t === 'string' && t.trim().length > 0)
            : [];
        const parsed = parseNearbyLandmarksText(response.text ?? '', groundingTitles);
        if (parsed.landmarks.length > 0) {
            return parsed;
        }
    }
    catch (err) {
        const info = parseGeminiErrorInfo(err);
        console.warn(`[/api/nearby-landmarks] Maps grounding fallback: ${info.message}`);
    }
    const fallbackModels = [
        'gemini-3.1-flash-lite',
        'gemini-3.1-flash-lite',
        'gemini-3.1-flash-lite',
    ];
    let lastErr;
    for (let i = 0; i < fallbackModels.length; i++) {
        const model = fallbackModels[i];
        try {
            const fallbackResponse = await runWithTimeout(ai.models.generateContent({
                model,
                contents: `請根據 GPS 座標（緯度 ${latitude.toFixed(5)}、經度 ${longitude.toFixed(5)}），回傳所在區域簡稱 areaLabel（繁體中文）與方圓 1 公里內 4 至 5 個明顯地標名稱 landmarks（如捷運站、學校、市場、重要路口或著名設施）。`,
                config: {
                    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            areaLabel: { type: Type.STRING },
                            landmarks: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: ['areaLabel', 'landmarks'],
                    },
                },
            }), 15_000);
            const parsed = parseNearbyLandmarksText(fallbackResponse.text ?? '');
            if (parsed.landmarks.length > 0) {
                return parsed;
            }
            throw new Error('EMPTY_RESPONSE: landmarks empty');
        }
        catch (err) {
            lastErr = err;
            const info = parseGeminiErrorInfo(err);
            if (!info.isTransient || i === fallbackModels.length - 1) {
                throw err;
            }
            await new Promise((resolve) => setTimeout(resolve, 600 * (i + 1)));
        }
    }
    throw lastErr;
}
export async function handleNearbyLandmarksRequest(rawBody) {
    const { latitude, longitude } = (rawBody && typeof rawBody === 'object' ? rawBody : {});
    if (typeof latitude !== 'number' ||
        typeof longitude !== 'number' ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180) {
        return {
            status: 400,
            body: { error: 'GPS 座標格式不正確。' },
        };
    }
    const ai = createGeminiClient();
    if (!ai) {
        return {
            status: 503,
            body: {
                error: '尚未設定 GEMINI_API_KEY。',
                code: 'MISSING_API_KEY',
            },
        };
    }
    try {
        const result = await fetchNearbyLandmarksWithGps(ai, latitude, longitude);
        return {
            status: 200,
            body: result,
        };
    }
    catch (err) {
        const { status, message } = parseGeminiErrorInfo(err);
        console.warn(`[/api/nearby-landmarks] Failed (status=${status ?? 'unknown'}): ${message}`);
        return {
            status: 502,
            body: {
                areaLabel: '目前 GPS 定位位置',
                landmarks: [],
                error: message,
            },
        };
    }
}
export async function handleRecommendRequest(rawBody) {
    const validation = validateRecommendInput((rawBody && typeof rawBody === 'object' ? rawBody : {}));
    if (!validation.valid || !validation.sanitized) {
        return {
            status: 400,
            body: { error: validation.error ?? '請求參數格式不正確。' },
        };
    }
    const ai = createGeminiClient();
    if (!ai) {
        return {
            status: 503,
            body: {
                error: '尚未設定 GEMINI_API_KEY，請於環境變數或 Settings > Secrets 面板確認金鑰後再試。',
                code: 'MISSING_API_KEY',
            },
        };
    }
    const sanitized = validation.sanitized;
    try {
        const result = await generateRecommendationsWithRetry(ai, buildRecommendationPrompt(sanitized), sanitized.location, sanitized.count);
        if (!result.hasMatch || result.recommendations.length === 0) {
            return {
                status: 200,
                body: {
                    recommendations: [],
                    noMatch: true,
                    noMatchMessage: result.noMatchReason ??
                        `在「${sanitized.location}」方圓 500～1000 公尺內找不到符合目前條件的店家，請重新輸入位置或調整篩選條件。`,
                    locationLabel: sanitized.location,
                    generatedAt: new Date().toISOString(),
                },
            };
        }
        return {
            status: 200,
            body: {
                recommendations: result.recommendations,
                noMatch: false,
                locationLabel: sanitized.location,
                generatedAt: new Date().toISOString(),
            },
        };
    }
    catch (err) {
        const { status, message } = parseGeminiErrorInfo(err);
        console.error(`[/api/recommend] Gemini request failed (status=${status ?? 'unknown'}): ${message}`);
        if (status === 401 ||
            status === 403 ||
            message.includes('API_KEY_INVALID') ||
            message.includes('API key not valid') ||
            message.includes('PERMISSION_DENIED')) {
            return {
                status: 403,
                body: {
                    error: 'Gemini API 金鑰無效或權限不足，請確認 GEMINI_API_KEY 設定。',
                    code: 'INVALID_API_KEY',
                },
            };
        }
        if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
            return {
                status: 429,
                body: {
                    error: '目前 AI 請求次數達到上限，請稍候幾秒後再試。',
                    code: 'RATE_LIMIT',
                },
            };
        }
        if (status === 503 || message.includes('UNAVAILABLE')) {
            return {
                status: 503,
                body: {
                    error: 'AI 推薦服務目前較為忙碌，請稍候幾秒後再點擊「再試一次」。',
                    code: 'SERVICE_UNAVAILABLE',
                },
            };
        }
        if (status === 404 || message.includes('NOT_FOUND')) {
            return {
                status: 502,
                body: {
                    error: 'AI 推薦模型暫時無法使用，請稍後再試。',
                    code: 'MODEL_NOT_FOUND',
                },
            };
        }
        return {
            status: status && status >= 400 && status < 600 ? status : 500,
            body: {
                error: '生成推薦餐點時發生暫時性錯誤，請稍後再試。',
                code: 'GENERATION_FAILED',
            },
        };
    }
}
export function parseServerlessBody(req) {
    try {
        const raw = req.body;
        if (typeof raw === 'string') {
            const trimmed = raw.trim();
            return { ok: true, data: trimmed ? JSON.parse(trimmed) : {} };
        }
        return { ok: true, data: raw ?? {} };
    }
    catch {
        return { ok: false };
    }
}
