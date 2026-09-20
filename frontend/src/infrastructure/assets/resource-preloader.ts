import { TEAM_SEED } from '@volley/shared';

const RESOURCE_TIMEOUT_MS = 3000;

const EVENT_LOGO_URLS = [
  '/logos/events/ctu.png',
  '/logos/events/daugsaulog.png',
] as const;

const FONT_REQUESTS = [
  ['Inter', '400', 'normal'],
  ['Inter', '500', 'normal'],
  ['Inter', '700', 'normal'],
  ['Inter', '800', 'normal'],
  ['Inter', '900', 'normal'],
  ['Oswald', '500', 'normal'],
  ['Oswald', '600', 'normal'],
  ['Oswald', '700', 'normal'],
  ['Oswald', '900', 'normal'],
] as const;

function settleAfter<T>(promise: Promise<T>, timeoutMs = RESOURCE_TIMEOUT_MS): Promise<T | undefined> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(undefined), timeoutMs);
    promise.then((value) => {
      window.clearTimeout(timer);
      resolve(value);
    }).catch(() => {
      window.clearTimeout(timer);
      resolve(undefined);
    });
  });
}

export function waitForMediaReady(media: HTMLMediaElement, timeoutMs = RESOURCE_TIMEOUT_MS): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (media.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return Promise.resolve();
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      media.removeEventListener('canplaythrough', finish);
      media.removeEventListener('loadeddata', finish);
      media.removeEventListener('error', finish);
      media.removeEventListener('abort', finish);
      resolve();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    media.addEventListener('canplaythrough', finish, { once: true });
    media.addEventListener('loadeddata', finish, { once: true });
    media.addEventListener('error', finish, { once: true });
    media.addEventListener('abort', finish, { once: true });
    if (media.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) finish();
  });
}

function preloadImage(url: string): Promise<void> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return Promise.resolve();
  return new Promise((resolve) => {
    const image = new Image();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      resolve();
    };
    const timer = window.setTimeout(finish, RESOURCE_TIMEOUT_MS);
    image.onload = finish;
    image.onerror = finish;
    image.src = url;
    if (image.complete) finish();
  });
}

export function preloadImages(urls: readonly string[]): Promise<void> {
  const uniqueUrls = [...new Set(urls.filter(Boolean))];
  return Promise.allSettled(uniqueUrls.map(preloadImage)).then(() => undefined);
}

function preloadFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return Promise.resolve();
  return Promise.allSettled(FONT_REQUESTS.map(([family, weight, style]) => (
    settleAfter(document.fonts.load(`${style} ${weight} 1em "${family}"`))
  ))).then(() => undefined);
}

export function preloadInitialResources(): Promise<void> {
  const teamLogoUrls = TEAM_SEED.map((team) => team.logo);
  return Promise.allSettled([
    preloadFonts(),
    preloadImages([...EVENT_LOGO_URLS, ...teamLogoUrls]),
  ]).then(() => undefined);
}
