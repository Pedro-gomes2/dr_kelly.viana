/**
 * Performance monitoring e otimizações
 */

// Web Vitals monitoring
export interface WebVitals {
  fcp: number; // First Contentful Paint
  lcp: number; // Largest Contentful Paint
  cls: number; // Cumulative Layout Shift
  fid: number; // First Input Delay
  ttfb: number; // Time to First Byte
}

// Performance thresholds (em ms)
export const PERFORMANCE_THRESHOLDS = {
  fcp: 1800, // FCP < 1.8s (bom)
  lcp: 2500, // LCP < 2.5s (bom)
  cls: 0.1, // CLS < 0.1 (bom)
  fid: 100, // FID < 100ms (bom)
  ttfb: 600, // TTFB < 600ms (bom)
};

/**
 * Coletar Web Vitals usando Performance Observer API
 */
export function monitorWebVitals(callback: (vitals: Partial<WebVitals>) => void) {
  const vitals: Partial<WebVitals> = {};

  // First Contentful Paint
  if ('PerformanceObserver' in window) {
    try {
      const paintObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (entry.name === 'first-contentful-paint') {
            vitals.fcp = entry.startTime;
            callback(vitals);
          }
        });
      });
      paintObserver.observe({ entryTypes: ['paint'] });
    } catch (e) {
      console.debug('Paint Observer não suportado');
    }

    // Largest Contentful Paint
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        vitals.lcp = lastEntry.startTime;
        callback(vitals);
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
    } catch (e) {
      console.debug('LCP Observer não suportado');
    }

    // Cumulative Layout Shift
    try {
      const clsObserver = new PerformanceObserver((list) => {
        let cls = 0;
        list.getEntries().forEach((entry) => {
          if (!(entry as any).hadRecentInput) {
            cls += (entry as any).value;
          }
        });
        vitals.cls = cls;
        callback(vitals);
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });
    } catch (e) {
      console.debug('CLS Observer não suportado');
    }
  }

  // Navigation Timing para TTFB
  if ('PerformanceNavigationTiming' in window) {
    const navTiming = performance.getEntriesByType('navigation')[0] as any;
    if (navTiming) {
      vitals.ttfb = navTiming.responseStart - navTiming.fetchStart;
      callback(vitals);
    }
  }
}

/**
 * Verificar se métricas estão dentro dos limites
 */
export function checkVitalsHealth(vitals: Partial<WebVitals>): {
  status: 'good' | 'needs_improvement' | 'poor';
  issues: string[];
} {
  const issues: string[] = [];

  if (vitals.fcp && vitals.fcp > PERFORMANCE_THRESHOLDS.fcp) {
    issues.push(`FCP ruim (${vitals.fcp.toFixed(0)}ms)`);
  }

  if (vitals.lcp && vitals.lcp > PERFORMANCE_THRESHOLDS.lcp) {
    issues.push(`LCP ruim (${vitals.lcp.toFixed(0)}ms)`);
  }

  if (vitals.cls && vitals.cls > PERFORMANCE_THRESHOLDS.cls) {
    issues.push(`CLS ruim (${vitals.cls.toFixed(3)})`);
  }

  if (vitals.ttfb && vitals.ttfb > PERFORMANCE_THRESHOLDS.ttfb) {
    issues.push(`TTFB ruim (${vitals.ttfb.toFixed(0)}ms)`);
  }

  const status =
    issues.length === 0
      ? 'good'
      : issues.length < 2
        ? 'needs_improvement'
        : 'poor';

  return { status, issues };
}

/**
 * Log performance metrics em produção
 */
export function reportWebVitals(vitals: Partial<WebVitals>) {
  const health = checkVitalsHealth(vitals);

  // Log apenas em produção
  if (process.env.NODE_ENV === 'production') {
    console.log('Web Vitals:', vitals);

    // Enviar para serviço de analytics (ex: Google Analytics, Sentry, etc)
    // sendToAnalytics({
    //   vitals,
    //   health,
    //   timestamp: new Date().toISOString(),
    // });
  }
}

/**
 * Otimizações de imagem
 */
export const imageOptimization = {
  // Usar WebP com fallback
  getSrcSet: (basePath: string) => ({
    webp: `${basePath}.webp`,
    fallback: `${basePath}.png`,
  }),

  // Lazy load images
  lazyLoadConfig: {
    loading: 'lazy' as const,
    decoding: 'async' as const,
  },

  // Responsive images
  getResponsiveImage: (basePath: string, sizes: number[]) => ({
    srcSet: sizes.map((size) => `${basePath}-${size}w.webp ${size}w`).join(', '),
    sizes: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
  }),
};

/**
 * Otimizações de scripting
 */
export const scriptOptimization = {
  // Debounce para eventos frequentes
  debounce: (func: Function, delay: number) => {
    let timeoutId: NodeJS.Timeout;
    return (...args: any[]) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func(...args), delay);
    };
  },

  // Throttle para eventos de scroll/resize
  throttle: (func: Function, delay: number) => {
    let lastCall = 0;
    return (...args: any[]) => {
      const now = Date.now();
      if (now - lastCall >= delay) {
        lastCall = now;
        func(...args);
      }
    };
  },

  // RequestIdleCallback para work não-crítico
  scheduleIdleCallback: (callback: () => void) => {
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(callback);
    } else {
      setTimeout(callback, 0);
    }
  },
};
