declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initializedId: string | null = null;

export function getConfiguredGaId(): string {
  return (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim() || '';
}

export function initAnalytics(overrideMeasurementId?: string): void {
  const id = (overrideMeasurementId || getConfiguredGaId()).trim();
  if (!id || !/^G-[A-Z0-9]{4,16}$/i.test(id)) return;
  if (initializedId === id) return;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  initializedId = id;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', id, {
    send_page_view: true,
    anonymize_ip: true,
  });

  const existing = document.querySelector(`script[data-ga-id="${id}"]`);
  if (!existing) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    script.setAttribute('data-ga-id', id);
    document.head.appendChild(script);
  }
}

export type AnalyticsEventName =
  | 'page_view'
  | 'project_view'
  | 'contact_click'
  | 'whatsapp_click'
  | 'email_click'
  | 'showreel_play'
  | 'showreel_pause'
  | 'showreel_complete'
  | 'contact_form_submit';

export function trackEvent(
  eventName: AnalyticsEventName,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag('event', eventName, params ?? {});
}
