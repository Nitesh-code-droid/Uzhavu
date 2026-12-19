/**
 * Secure OpenWeather proxy server for Uzhavu.
 *
 * Keeps OPENWEATHER_API_KEY strictly on the server side so production client
 * bundles never contain API secrets. Supports OpenWeather One Call API 3.0
 * with automatic fallback to standard 2.5 current + 5-day/3-hour forecast
 * when the API key is on a free 2.5-only plan.
 *
 * Run locally:
 *   OPENWEATHER_API_KEY=xxx node server/weather-proxy.mjs
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { URL } from 'node:url';

function loadDotEnv() {
  for (const filename of ['.env.local', '.env']) {
    const filePath = path.resolve(process.cwd(), filename);
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

loadDotEnv();

const PORT = Number(process.env.WEATHER_PROXY_PORT || 8787);
const CACHE_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10_000;
const cache = new Map();

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(payload));
}

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { ok: response.ok, status: response.status, data: json, rawText: text };
  } finally {
    clearTimeout(timer);
  }
}

async function handleWeather(url, apiKey) {
  const lat = Number(url.searchParams.get('lat'));
  const lon = Number(url.searchParams.get('lon'));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return { status: 400, body: { error: 'Invalid or missing lat/lon coordinates' } };
  }

  const cacheKey = `w:${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return { status: 200, body: cached.payload };
  }

  // Prefer One Call API 3.0
  const oneCallUrl =
    `https://api.openweathermap.org/data/3.0/onecall?lat=${lat}&lon=${lon}` +
    `&units=metric&exclude=minutely&appid=${encodeURIComponent(apiKey)}`;

  const oneCall = await fetchJson(oneCallUrl);
  if (oneCall.ok && oneCall.data) {
    const payload = { mode: 'onecall_3_0', data: oneCall.data };
    cache.set(cacheKey, { ts: Date.now(), payload });
    return { status: 200, body: payload };
  }

  // Fallback to 2.5 current + 5-day/3-hour forecast when One Call 3.0 is unauthorized/not subscribed
  if (oneCall.status === 401 || oneCall.status === 403 || oneCall.status === 404) {
    const currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(apiKey)}`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(apiKey)}`;

    const [currentRes, forecastRes] = await Promise.all([fetchJson(currentUrl), fetchJson(forecastUrl)]);
    if (currentRes.ok && forecastRes.ok && currentRes.data && forecastRes.data) {
      const payload = {
        mode: 'forecast_2_5',
        current: currentRes.data,
        forecast: forecastRes.data,
      };
      cache.set(cacheKey, { ts: Date.now(), payload });
      return { status: 200, body: payload };
    }

    const failStatus = !currentRes.ok ? currentRes.status : forecastRes.status;
    return {
      status: failStatus || 502,
      body: { error: 'OpenWeather 2.5 request failed', upstreamStatus: failStatus },
    };
  }

  return {
    status: oneCall.status || 502,
    body: { error: 'OpenWeather request failed', upstreamStatus: oneCall.status },
  };
}

async function handleGeocode(url, apiKey) {
  const q = url.searchParams.get('q')?.trim();
  const lat = url.searchParams.get('lat');
  const lon = url.searchParams.get('lon');
  const limit = Math.min(10, Math.max(1, Number(url.searchParams.get('limit') || 5)));

  if (q) {
    const directUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=${limit}&appid=${encodeURIComponent(apiKey)}`;
    const res = await fetchJson(directUrl);
    if (!res.ok) {
      return { status: res.status || 502, body: { error: 'Geocoding failed' } };
    }
    return { status: 200, body: { results: Array.isArray(res.data) ? res.data : [] } };
  }

  if (lat !== null && lon !== null) {
    const nLat = Number(lat);
    const nLon = Number(lon);
    if (!Number.isFinite(nLat) || !Number.isFinite(nLon)) {
      return { status: 400, body: { error: 'Invalid lat/lon for reverse geocoding' } };
    }
    const revUrl = `https://api.openweathermap.org/geo/1.0/reverse?lat=${nLat}&lon=${nLon}&limit=1&appid=${encodeURIComponent(apiKey)}`;
    const res = await fetchJson(revUrl);
    if (!res.ok) {
      return { status: res.status || 502, body: { error: 'Reverse geocoding failed' } };
    }
    return { status: 200, body: { results: Array.isArray(res.data) ? res.data : [] } };
  }

  return { status: 400, body: { error: 'Provide q or lat/lon query parameters' } };
}

export function createWeatherProxyServer() {
  return http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
      res.end();
      return;
    }

    if (req.method !== 'GET') {
      sendJson(res, 405, { error: 'Method not allowed' });
      return;
    }

    const parsed = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    const apiKey = process.env.OPENWEATHER_API_KEY;

    try {
      if (parsed.pathname === '/health') {
        sendJson(res, 200, { ok: true, hasApiKey: Boolean(apiKey) });
        return;
      }
      if (!apiKey) {
        sendJson(res, 500, { error: 'Server missing OPENWEATHER_API_KEY' });
        return;
      }
      if (parsed.pathname === '/api/weather') {
        const result = await handleWeather(parsed, apiKey);
        sendJson(res, result.status, result.body);
        return;
      }
      if (parsed.pathname === '/api/geocode') {
        const result = await handleGeocode(parsed, apiKey);
        sendJson(res, result.status, result.body);
        return;
      }
      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      sendJson(res, isAbort ? 504 : 502, {
        error: isAbort ? 'Upstream OpenWeather request timed out' : 'Proxy error',
      });
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createWeatherProxyServer();
  server.listen(PORT, () => {
    console.log(`[uzhavu-weather-proxy] listening on http://0.0.0.0:${PORT}`);
  });
}
