import { useEffect, useState } from 'react';

const base = (process.env.REACT_APP_API_URL || 'http://localhost:8080/api').replace(/\/$/, '');

export async function api(path, options = {}) {
  const token = localStorage.getItem('eventmate_token');
  const headers = { ...options.headers };
  if (options.body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  let response;
  try {
    response = await fetch(base + path, { ...options, headers });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Cannot reach EventMate. Check your connection and try again.');
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token && token === localStorage.getItem('eventmate_token') && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event('session-expired'));
    }
    const error = new Error(body.detail || body.message || 'Request failed (' + response.status + ')');
    error.status = response.status;
    throw error;
  }
  return body;
}

export const post = (path, values, method = 'POST') => api(path, { method, body: JSON.stringify(values) });

export function useApi(path) {
  const [revision, update] = useState(0);
  const [state, set] = useState({});
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api(path, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) set({ path, data }); })
      .catch(e => { if (!controller.signal.aborted) set({ path, error: e.message }); });
    return () => controller.abort();
  }, [path, revision]);
  return {
    ...(state.path === path ? state : {}),
    retry: () => { set({}); update(i => i + 1); },
  };
}

export function stored(storage, key, fallback = null) {
  try { return JSON.parse(storage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

export const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
// The API sends venue-local wall times without a UTC offset.
export const date = (value, fields = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(value + 'Z').toLocaleDateString('en-GB', { ...fields, timeZone: 'UTC' });
export const time = value => new Date(value + 'Z').toLocaleTimeString('en-US', {
  hour: 'numeric', minute: '2-digit', timeZone: 'UTC',
});
export const eventPath = event =>
  (event.category === 'Movie' ? '/cineplex/' : '/event-booking/') + event.id;
export const cityOf = event => event.venue?.split(',').pop().trim() || '';
export const activeOptions = item => item.options.filter(entry => entry.bookable);
export const fromPrice = item => Math.min(...activeOptions(item).map(entry => entry.option.price));
