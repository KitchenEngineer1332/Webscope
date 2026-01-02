/* =========================================================
   WebScope — Performance Module
   Responsibility:
   - Collect navigation timing metrics
   - Collect resource timing entries
   - Normalize data for UI layer
   No DOM updates here.
   ========================================================= */

"use strict";

(function () {
  const { getResourceType } = window.WebScopeUtils;

  /* -----------------------------
     Navigation Timing
  ------------------------------ */
  function getNavigationMetrics() {
    const navEntries = performance.getEntriesByType("navigation");
    if (!navEntries || !navEntries.length) {
      return null;
    }

    const nav = navEntries[0];

    const dns = nav.domainLookupEnd - nav.domainLookupStart;
    const tcp = nav.connectEnd - nav.connectStart;
    const ttfb = nav.responseStart - nav.requestStart;
    const domContentLoaded =
      nav.domContentLoadedEventEnd - nav.startTime;
    const load = nav.loadEventEnd - nav.startTime;

    return {
      dns: dns >= 0 ? dns : null,
      tcp: tcp >= 0 ? tcp : null,
      ttfb: ttfb >= 0 ? ttfb : null,
      domContentLoaded:
        domContentLoaded >= 0 ? domContentLoaded : null,
      load: load >= 0 ? load : null
    };
  }

  /* -----------------------------
     Resource Timing
  ------------------------------ */
  function getResourceMetrics() {
    const entries = performance.getEntriesByType("resource");
    if (!entries || !entries.length) return [];

    return entries
      .filter(entry => entry.duration && entry.duration > 0)
      .map(entry => ({
        name: entry.name,
        type: getResourceType(entry),
        duration: entry.duration
      }))
      .sort((a, b) => b.duration - a.duration)
      .slice(0, 30); // limit for UI sanity
  }

  /* -----------------------------
     Collect All Performance Data
  ------------------------------ */
  function collectPerformanceData() {
    const navigation = getNavigationMetrics() || {};
    const resources = getResourceMetrics();

    return {
      dns: navigation.dns ?? null,
      tcp: navigation.tcp ?? null,
      ttfb: navigation.ttfb ?? null,
      domContentLoaded: navigation.domContentLoaded ?? null,
      load: navigation.load ?? null,
      resources
    };
  }

  /* -----------------------------
     Defer Until Page Fully Loaded
     (ensures loadEventEnd is valid)
  ------------------------------ */
  function init() {
    window.WebScopePerformance = collectPerformanceData();
    window.dispatchEvent(new Event("webscope:performance-ready"));
  }

  if (document.readyState === "complete") {
    init();
  } else {
    window.addEventListener("load", init, { once: true });
  }
})();
