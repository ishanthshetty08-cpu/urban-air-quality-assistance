import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AirQualitySnapshot,
  AqiSeverity,
  HourlyAirPoint,
  TimeWindowInsight,
} from './src/types/air.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets.'
    );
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

function classifyUsAqi(aqi: number | null): {
  severity: AqiSeverity;
  label: string;
  summary: string;
} {
  if (aqi == null || Number.isNaN(aqi)) {
    return {
      severity: 'unavailable',
      label: 'Unavailable',
      summary: 'No verified air quality reading was returned for these coordinates.',
    };
  }
  if (aqi <= 50) {
    return {
      severity: 'good',
      label: 'Good',
      summary: 'Air quality is satisfactory with low expected respiratory risk for most people.',
    };
  }
  if (aqi <= 100) {
    return {
      severity: 'moderate',
      label: 'Moderate',
      summary:
        'Acceptable for most people; unusually sensitive individuals should consider shortening prolonged outdoor exertion.',
    };
  }
  if (aqi <= 150) {
    return {
      severity: 'sensitive',
      label: 'Unhealthy for sensitive groups',
      summary:
        'Children, older adults, and people with asthma or heart conditions should reduce prolonged or vigorous outdoor activity.',
    };
  }
  if (aqi <= 200) {
    return {
      severity: 'unhealthy',
      label: 'Unhealthy',
      summary:
        'Everyone may begin to experience health effects. Move exercise indoors, close windows during peak hours, and use HEPA filtration if available.',
    };
  }
  if (aqi <= 300) {
    return {
      severity: 'very-unhealthy',
      label: 'Very unhealthy',
      summary:
        'Health alert: avoid strenuous outdoor activity, wear a well-fitted N95/FFP2 respirator outdoors, and follow local advisories.',
    };
  }
  return {
    severity: 'hazardous',
    label: 'Hazardous',
    summary:
      'Emergency conditions: stay indoors with active air filtration, avoid outdoor exposure, and follow official local health guidance.',
  };
}

function formatHourLabel(isoTime: string): string {
  const match = isoTime.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoTime;
  const h = Number(match[1]);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12} ${suffix}`;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: raw };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected. Please verify your API key in the Settings > Secrets panel.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API quota limit reached. Please wait a moment and try again, or check your key quota in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unable to generate guidance right now. Please try again.',
  };
}

async function generateWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('fetch');
    if (retries > 0 && isTransient) {
      await new Promise((r) => setTimeout(r, 700));
      return generateWithRetry(fn, retries - 1);
    }
    throw err;
  }
}

function parseModelJson<T extends Record<string, any>>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error('Model returned an empty response. Please try again.');
  }
  return JSON.parse(cleaned) as T;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 12000, retries = 1): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 400));
      return fetchJsonWithTimeout(url, timeoutMs, retries - 1);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

const app = express();
app.use(express.json({ limit: '256kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'smart-air-guardian',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/geocode', async (req, res) => {
  const q = sanitizeText(req.query.q, 80);
  if (q.length < 2) {
    res.json({ results: [] });
    return;
  }

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      q
    )}&count=6&language=en&format=json`;
    const data = await fetchJsonWithTimeout(url);
    const results = Array.isArray(data?.results)
      ? data.results.map((item: any) => ({
          name: String(item.name || ''),
          region: item.admin1 ? String(item.admin1) : '',
          country: item.country ? String(item.country) : '',
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
        }))
      : [];
    res.json({ results });
  } catch (err) {
    res.status(502).json({
      results: [],
      error: 'Unable to reach location search provider right now.',
      detail: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

app.get('/api/air-quality', async (req, res) => {
  const lat = Number(req.query.latitude);
  const lon = Number(req.query.longitude);

  if (
    Number.isNaN(lat) ||
    Number.isNaN(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    res.status(400).json({
      status: 'unavailable',
      error: 'Valid latitude (-90 to 90) and longitude (-180 to 180) are required.',
    });
    return;
  }

  try {
    const params = new URLSearchParams({
      latitude: lat.toFixed(4),
      longitude: lon.toFixed(4),
      current:
        'us_aqi,european_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,carbon_monoxide,dust,uv_index',
      hourly: 'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone',
      forecast_days: '2',
      timezone: 'auto',
    });

    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
    const raw = await fetchJsonWithTimeout(url);

    const current = raw?.current ?? {};
    const usAqi = typeof current.us_aqi === 'number' ? Math.round(current.us_aqi) : null;
    const cls = classifyUsAqi(usAqi);

    const hourlyRaw = raw?.hourly ?? {};
    const times: string[] = Array.isArray(hourlyRaw.time) ? hourlyRaw.time : [];
    const currentIso: string = typeof current.time === 'string' ? current.time : '';
    const currentHourPrefix = currentIso.slice(0, 13);

    let startIndex = times.findIndex((t) => t.startsWith(currentHourPrefix));
    if (startIndex < 0) startIndex = 0;

    const hourly: HourlyAirPoint[] = times
      .slice(startIndex, startIndex + 24)
      .map((timeStr, idx) => {
        const i = startIndex + idx;
        return {
          time: timeStr,
          hourLabel: formatHourLabel(timeStr),
          usAqi:
            typeof hourlyRaw.us_aqi?.[i] === 'number' ? Math.round(hourlyRaw.us_aqi[i]) : null,
          pm25:
            typeof hourlyRaw.pm2_5?.[i] === 'number'
              ? Number(hourlyRaw.pm2_5[i].toFixed(1))
              : null,
          pm10:
            typeof hourlyRaw.pm10?.[i] === 'number'
              ? Number(hourlyRaw.pm10[i].toFixed(1))
              : null,
          no2:
            typeof hourlyRaw.nitrogen_dioxide?.[i] === 'number'
              ? Number(hourlyRaw.nitrogen_dioxide[i].toFixed(1))
              : null,
          ozone:
            typeof hourlyRaw.ozone?.[i] === 'number'
              ? Number(hourlyRaw.ozone[i].toFixed(1))
              : null,
        };
      });

    let bestOutdoorWindow: TimeWindowInsight | null = null;
    let peakPollutionWindow: TimeWindowInsight | null = null;

    if (hourly.length >= 2) {
      let minAvg = Infinity;
      let maxAvg = -Infinity;

      for (let i = 0; i < hourly.length - 1; i++) {
        const a = hourly[i];
        const b = hourly[i + 1];
        if (a.usAqi == null || b.usAqi == null) continue;
        const avgAqi = Math.round((a.usAqi + b.usAqi) / 2);
        const avgPm25 =
          a.pm25 != null && b.pm25 != null ? Number(((a.pm25 + b.pm25) / 2).toFixed(1)) : a.pm25;

        const hourNum = Number(a.time.slice(11, 13));
        const isDaytime = hourNum >= 6 && hourNum <= 20;

        if (isDaytime && avgAqi < minAvg) {
          minAvg = avgAqi;
          bestOutdoorWindow = {
            startLabel: a.hourLabel,
            endLabel: hourly[Math.min(i + 2, hourly.length - 1)].hourLabel,
            avgAqi,
            avgPm25,
          };
        }
        if (avgAqi > maxAvg) {
          maxAvg = avgAqi;
          peakPollutionWindow = {
            startLabel: a.hourLabel,
            endLabel: hourly[Math.min(i + 2, hourly.length - 1)].hourLabel,
            avgAqi,
            avgPm25,
          };
        }
      }

      if (!bestOutdoorWindow) {
        const valid = hourly.filter((h) => h.usAqi != null);
        if (valid.length > 0) {
          const lowest = valid.reduce((prev, curr) =>
            (curr.usAqi ?? 999) < (prev.usAqi ?? 999) ? curr : prev
          );
          bestOutdoorWindow = {
            startLabel: lowest.hourLabel,
            endLabel: lowest.hourLabel,
            avgAqi: lowest.usAqi ?? 0,
            avgPm25: lowest.pm25,
          };
        }
      }
    }

    const snapshot: AirQualitySnapshot = {
      status: 'ok',
      source: 'Open-Meteo Air Quality Model',
      sourceNote:
        'Modelled atmospheric estimate (CAMS / Open-Meteo). Not an official CPCB or local government ground station reading.',
      latitude: lat,
      longitude: lon,
      timezone: String(raw?.timezone || 'UTC'),
      timestamp: typeof current.time === 'string' ? current.time : null,
      usAqi,
      europeanAqi:
        typeof current.european_aqi === 'number' ? Math.round(current.european_aqi) : null,
      pm25: typeof current.pm2_5 === 'number' ? Number(current.pm2_5.toFixed(1)) : null,
      pm10: typeof current.pm10 === 'number' ? Number(current.pm10.toFixed(1)) : null,
      no2:
        typeof current.nitrogen_dioxide === 'number'
          ? Number(current.nitrogen_dioxide.toFixed(1))
          : null,
      ozone: typeof current.ozone === 'number' ? Number(current.ozone.toFixed(1)) : null,
      co:
        typeof current.carbon_monoxide === 'number'
          ? Math.round(current.carbon_monoxide)
          : null,
      dust: typeof current.dust === 'number' ? Number(current.dust.toFixed(1)) : null,
      uvIndex: typeof current.uv_index === 'number' ? Number(current.uv_index.toFixed(1)) : null,
      severity: cls.severity,
      categoryLabel: cls.label,
      healthSummary: cls.summary,
      hourly,
      bestOutdoorWindow,
      peakPollutionWindow,
    };

    res.json(snapshot);
  } catch (err) {
    const fallback: AirQualitySnapshot = {
      status: 'unavailable',
      source: 'Open-Meteo Air Quality Model',
      sourceNote: 'Live air quality data could not be retrieved. No placeholder values are shown.',
      latitude: lat,
      longitude: lon,
      timezone: 'UTC',
      timestamp: null,
      usAqi: null,
      europeanAqi: null,
      pm25: null,
      pm10: null,
      no2: null,
      ozone: null,
      co: null,
      dust: null,
      uvIndex: null,
      severity: 'unavailable',
      categoryLabel: 'Unavailable',
      healthSummary:
        'Could not connect to the air-quality provider. Check your connection or try refreshing.',
      hourly: [],
      bestOutdoorWindow: null,
      peakPollutionWindow: null,
      error: err instanceof Error ? err.message : 'Upstream request failed',
    };
    res.status(502).json(fallback);
  }
});

const RESPONSIBLE_AI_SYSTEM_PROMPT = `You are Smart Air Guardian, a practical, evidence-grounded clean-air advisor helping families and communities navigate severe winter smog and urban air pollution.

Core rules you MUST follow:
1. Ground every recommendation strictly in the provided air-quality snapshot (US AQI, PM2.5, PM10, NO2, O3, 24-hour cleanest and peak windows) and household profile. Never fabricate live readings. If air data is unavailable, say so clearly and give precautionary guidance.
2. Clearly distinguish PERSONAL EXPOSURE REDUCTION (e.g., sealing gaps during peak smog, running a HEPA/Corsi-Rosenthal purifier, wet mopping, timing outdoor play during lower PM2.5 hours, using a well-fitted N95/FFP2 respirator) from CITYWIDE / COMMUNITY EMISSION REDUCTION (e.g., carpooling, metro/bus transit, avoiding open burning, reducing idling). Never claim that one household's commute swap immediately lowers citywide AQI today.
3. Respect the household's budget and home setup: offer zero-cost and low-cost hacks alongside equipment advice when relevant.
4. Keep language warm, concise, plain, and immediately actionable (1 short sentence per field, under 22 words each) for fast reading on mobile and laptop.
5. This is general environmental guidance, NOT medical diagnosis or emergency clinical advice. Always direct users with severe symptoms (wheezing, chest tightness, shortness of breath) to seek medical care and follow official CPCB / local air advisories.`;

app.post('/api/plan', async (req, res) => {
  try {
    const location = sanitizeText(req.body?.location, 120) || 'Selected location';
    const profile = req.body?.profile ?? {};
    const air = req.body?.airQuality ?? {};

    const householdType = sanitizeText(profile.householdType, 80) || 'Family with children';
    const commuteMode = sanitizeText(profile.commuteMode, 80) || 'Two-wheeler / car';
    const homeSetup = sanitizeText(profile.homeSetup, 120) || 'Apartment without air purifier';
    const budgetFocus = sanitizeText(profile.budgetFocus, 80) || 'Practical / budget-conscious';
    const sensitivities = Array.isArray(profile.sensitivities)
      ? profile.sensitivities.map((s: unknown) => sanitizeText(s, 60)).filter(Boolean)
      : [];

    const airSummary =
      air?.status === 'ok'
        ? JSON.stringify({
            source: air.source,
            timestamp: air.timestamp,
            usAqi: air.usAqi,
            category: air.categoryLabel,
            pm25_ugm3: air.pm25,
            pm10_ugm3: air.pm10,
            no2_ugm3: air.no2,
            ozone_ugm3: air.ozone,
            bestOutdoorWindow: air.bestOutdoorWindow,
            peakPollutionWindow: air.peakPollutionWindow,
          })
        : 'Air quality snapshot is currently unavailable. Explicitly mention this uncertainty.';

    const prompt = `Build a tailored today's Clean-Air Daily Plan for this household.
Location: ${location}
Household: ${householdType}
Main commute: ${commuteMode}
Home setup: ${homeSetup}
Sensitivities: ${sensitivities.length > 0 ? sensitivities.join(', ') : 'None specified'}
Budget preference: ${budgetFocus}
Air quality data: ${airSummary}

Create 4 practical time blocks (Morning, Midday, Evening, Night) referencing the cleanest and peak windows if available, 3 concrete indoor priorities suited to their home setup and budget, 1 realistic lower-emission commute suggestion, and a transparent note separating personal exposure protection from ambient emissions.`;

    const ai = getGeminiClient();
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: RESPONSIBLE_AI_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              alertHeadline: {
                type: Type.STRING,
                description: 'Short, clear 5-10 word headline summarizing today’s air posture.',
              },
              alertGuidance: {
                type: Type.STRING,
                description: '2 concise sentences explaining health-protective focus today.',
              },
              outdoorVerdict: {
                type: Type.STRING,
                description: '1 clear sentence stating the safest outdoor timing and mask/exertion advice.',
              },
              routineBlocks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    window: { type: Type.STRING, description: 'Morning, Midday, Evening, or Night' },
                    timeRange: { type: Type.STRING, description: 'Specific clock range e.g. 6:00 AM – 9:30 AM' },
                    riskLevel: { type: Type.STRING, description: 'Low, Moderate, Elevated, or High exposure' },
                    action: { type: Type.STRING, description: 'Concrete household action for this window' },
                    whyItHelps: { type: Type.STRING, description: 'Short explanation of direct exposure or emission benefit' },
                  },
                  required: ['window', 'timeRange', 'riskLevel', 'action', 'whyItHelps'],
                },
              },
              indoorPriorities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 tailored indoor air quality steps matching home setup and budget.',
              },
              commuteRecommendation: {
                type: Type.STRING,
                description: 'Specific lower-emission and lower-exposure commute advice for their commute mode.',
              },
              impactDistinction: {
                type: Type.STRING,
                description:
                  '2 sentences explicitly explaining what protects personal lung exposure today vs. what reduces collective community emissions over time.',
              },
              transparencyNote: {
                type: Type.STRING,
                description:
                  '1-2 sentences citing the data source/model uncertainty and reminding this is general environmental guidance, not medical advice.',
              },
            },
            required: [
              'alertHeadline',
              'alertGuidance',
              'outdoorVerdict',
              'routineBlocks',
              'indoorPriorities',
              'commuteRecommendation',
              'impactDistinction',
              'transparencyNote',
            ],
          },
        },
      })
    );

    const parsed = parseModelJson<Record<string, any>>(response.text);
    res.json({
      alertHeadline: String(parsed.alertHeadline || 'Today’s Clean-Air Guidance'),
      alertGuidance: String(parsed.alertGuidance || ''),
      outdoorVerdict: String(parsed.outdoorVerdict || ''),
      routineBlocks: Array.isArray(parsed.routineBlocks) ? parsed.routineBlocks : [],
      indoorPriorities: Array.isArray(parsed.indoorPriorities) ? parsed.indoorPriorities : [],
      commuteRecommendation: String(parsed.commuteRecommendation || ''),
      impactDistinction: String(parsed.impactDistinction || ''),
      transparencyNote: String(parsed.transparencyNote || ''),
      generatedAt: new Date().toISOString(),
    });
  } catch (err) {
    const mapped = extractErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/assistant', async (req, res) => {
  try {
    const question = sanitizeText(req.body?.question, 800);
    if (!question) {
      res.status(400).json({ error: 'Please enter a question for Smart Air Guardian.' });
      return;
    }

    const location = sanitizeText(req.body?.location, 120) || 'Selected location';
    const profile = req.body?.profile ?? {};
    const air = req.body?.airQuality ?? {};
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-4) : [];

    const airContext =
      air?.status === 'ok'
        ? `US AQI: ${air.usAqi ?? 'N/A'} (${air.categoryLabel}), PM2.5: ${air.pm25 ?? 'N/A'} µg/m³, PM10: ${air.pm10 ?? 'N/A'} µg/m³, NO2: ${air.no2 ?? 'N/A'} µg/m³, Ozone: ${air.ozone ?? 'N/A'} µg/m³, Best outdoor window: ${air.bestOutdoorWindow ? `${air.bestOutdoorWindow.startLabel}–${air.bestOutdoorWindow.endLabel} (avg AQI ${air.bestOutdoorWindow.avgAqi})` : 'N/A'}, Peak smog window: ${air.peakPollutionWindow ? `${air.peakPollutionWindow.startLabel}–${air.peakPollutionWindow.endLabel} (avg AQI ${air.peakPollutionWindow.avgAqi})` : 'N/A'}, Source: ${air.source}, Provider timestamp: ${air.timestamp ?? 'N/A'}.`
        : 'Live air quality data is currently unavailable.';

    const priorContext =
      history.length > 0
        ? `\nRecent conversation context:\n${history
            .map(
              (h: any) =>
                `- User asked: "${sanitizeText(h.question, 160)}" -> Headline: "${sanitizeText(
                  h.headline,
                  120
                )}"`
            )
            .join('\n')}`
        : '';

    const prompt = `Location: ${location}
Household: ${sanitizeText(profile.householdType, 80) || 'Family with children'}
Commute: ${sanitizeText(profile.commuteMode, 80) || 'Two-wheeler / car'}
Home setup: ${sanitizeText(profile.homeSetup, 120) || 'Standard apartment'}
Sensitivities: ${Array.isArray(profile.sensitivities) && profile.sensitivities.length ? profile.sensitivities.join(', ') : 'None'}
Budget focus: ${sanitizeText(profile.budgetFocus, 80) || 'Practical'}
Current air snapshot: ${airContext}${priorContext}

User question: "${question}"

Respond with clear, practical, structured guidance.`;

    const ai = getGeminiClient();
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: RESPONSIBLE_AI_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'Direct, reassuring 6-12 word takeaway headline.',
              },
              summary: {
                type: Type.STRING,
                description: 'Concise 2-3 sentence answer grounded in the air data and family profile.',
              },
              actionSteps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: 'Short action title' },
                    detail: { type: Type.STRING, description: 'Practical how-to guidance in 1-2 sentences' },
                    effort: { type: Type.STRING, description: 'Zero cost, Low cost, or Routine shift' },
                  },
                  required: ['title', 'detail', 'effort'],
                },
                description: '3 to 4 concrete, prioritized actions.',
              },
              impactNote: {
                type: Type.STRING,
                description:
                  'Explain the direct impact of these choices, separating personal exposure reduction from estimated collective emission savings.',
              },
              assumptionsAndLimits: {
                type: Type.STRING,
                description:
                  'Transparent note on data source (modelled estimate vs CPCB station) and assumptions behind any estimates.',
              },
              medicalDisclaimer: {
                type: Type.STRING,
                description: 'One short sentence noting this is general environmental guidance, not medical diagnosis.',
              },
            },
            required: [
              'headline',
              'summary',
              'actionSteps',
              'impactNote',
              'assumptionsAndLimits',
              'medicalDisclaimer',
            ],
          },
        },
      })
    );

    const parsed = parseModelJson<Record<string, any>>(response.text);
    res.json({
      headline: String(parsed.headline || 'Clean-Air Recommendation'),
      summary: String(parsed.summary || ''),
      actionSteps: Array.isArray(parsed.actionSteps) ? parsed.actionSteps : [],
      impactNote: String(parsed.impactNote || ''),
      assumptionsAndLimits: String(parsed.assumptionsAndLimits || ''),
      medicalDisclaimer: String(
        parsed.medicalDisclaimer ||
          'General environmental guidance, not medical advice. Seek medical care for severe symptoms.'
      ),
    });
  } catch (err) {
    const mapped = extractErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/community-kit', async (req, res) => {
  try {
    const location = sanitizeText(req.body?.location, 120) || 'Local neighborhood';
    const theme = sanitizeText(req.body?.theme, 120) || '7-Day Carpool & No-Idling Drive';
    const audience = sanitizeText(req.body?.audience, 80) || 'Apartment community';
    const air = req.body?.airQuality ?? {};

    const prompt = `Create a practical, motivating 7-day community clean-air action kit.
City/Area: ${location}
Challenge focus: ${theme}
Target group: ${audience}
Current air context: ${
      air?.status === 'ok'
        ? `US AQI ${air.usAqi} (${air.categoryLabel}), PM2.5 ${air.pm25} µg/m³ (Open-Meteo modelled estimate)`
        : 'Current air reading unavailable'
    }

Include a crisp challenge title, 5 short daily/phase milestones across the week, a warm ready-to-paste WhatsApp/noticeboard invite message (under 90 words, zero hype), and an honest collective impact note stating assumptions and uncertainty.`;

    const ai = getGeminiClient();
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: RESPONSIBLE_AI_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              challengeTitle: { type: Type.STRING },
              targetGroup: { type: Type.STRING },
              whyNow: { type: Type.STRING },
              dailyMilestones: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.STRING, description: 'e.g. Day 1, Days 2–3, Day 7' },
                    action: { type: Type.STRING },
                  },
                  required: ['day', 'action'],
                },
              },
              shareableMessage: {
                type: Type.STRING,
                description: 'Warm, practical message ready to share with neighbors or school parents.',
              },
              collectiveImpactNote: {
                type: Type.STRING,
                description: 'Honest explanation of collective emissions avoided and assumptions.',
              },
            },
            required: [
              'challengeTitle',
              'targetGroup',
              'whyNow',
              'dailyMilestones',
              'shareableMessage',
              'collectiveImpactNote',
            ],
          },
        },
      })
    );

    const parsed = parseModelJson<Record<string, any>>(response.text);
    res.json({
      challengeTitle: String(parsed.challengeTitle || theme),
      targetGroup: String(parsed.targetGroup || audience),
      whyNow: String(parsed.whyNow || ''),
      dailyMilestones: Array.isArray(parsed.dailyMilestones) ? parsed.dailyMilestones : [],
      shareableMessage: String(parsed.shareableMessage || ''),
      collectiveImpactNote: String(parsed.collectiveImpactNote || ''),
    });
  } catch (err) {
    const mapped = extractErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Air Guardian running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
