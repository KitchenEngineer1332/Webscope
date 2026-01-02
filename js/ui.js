/* =========================================================
   WebScope — UI Layer
   Responsibility:
   - Read data from WebScopePrivacy & WebScopePerformance
   - Update DOM
   - Render visual indicators
   No data collection here.
   ========================================================= */

"use strict";

(function () {
  const {
    qs,
    formatMs,
    truncate
  } = window.WebScopeUtils;

  /* -----------------------------
     Privacy UI
  ------------------------------ */
  function renderPrivacy() {
    const data = window.WebScopePrivacy;
    if (!data) return;

    qs("#ua").textContent = truncate(data.userAgent, 80);
    qs("#platform").textContent = data.platform;
    qs("#language").textContent = data.language;
    qs("#timezone").textContent = data.timezone;
    qs("#screen").textContent = data.screen;
    qs("#gpu").textContent = data.gpu;

    // Risk indicator
    const riskFill = qs("#risk-fill");
    const riskValue = qs("#risk-value");

    if (riskFill && data.risk) {
      riskFill.style.width = `${data.risk.percent}%`;
      riskFill.classList.add(data.risk.level);
    }

    if (riskValue && data.risk) {
      riskValue.textContent = `${data.risk.label} (${data.entropyBits} bits)`;
    }
  }

  /* -----------------------------
     Performance UI
  ------------------------------ */
  function renderPerformance() {
    const data = window.WebScopePerformance;
    if (!data) return;

    qs("#dns").textContent = formatMs(data.dns);
    qs("#tcp").textContent = formatMs(data.tcp);
    qs("#ttfb").textContent = formatMs(data.ttfb);
    qs("#dom").textContent = formatMs(data.domContentLoaded);
    qs("#load").textContent = formatMs(data.load);

    renderWaterfall(data.resources);
  }

  window.addEventListener("webscope:performance-ready", () => {
    renderPerformance();
  });


  /* -----------------------------
     Waterfall Renderer
  ------------------------------ */
  function renderWaterfall(resources = []) {
    const container = qs("#waterfall");
    if (!container || !resources.length) return;

    container.innerHTML = "";

    const maxDuration = Math.max(
      ...resources.map(r => r.duration)
    );

    resources.forEach(resource => {
      const row = document.createElement("div");
      row.className = "resource";

      const label = document.createElement("div");
      label.className = "resource-label";
      label.textContent = truncate(resource.name, 60);

      const bar = document.createElement("div");
      bar.className = "resource-bar";

      const width =
        maxDuration > 0
          ? (resource.duration / maxDuration) * 100
          : 0;

      // Trigger transition after paint
      requestAnimationFrame(() => {
        bar.style.width = `${width}%`;
      });

      row.appendChild(label);
      row.appendChild(bar);
      container.appendChild(row);
    });
  }

  /* -----------------------------
     Init
  ------------------------------ */
  function init() {
    renderPrivacy();
    renderPerformance();
  }

  // DOM ready guard
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

(function setupURLTesting() {
  const form = document.getElementById("url-form");
  const input = document.getElementById("test-url");
  const frame = document.getElementById("test-frame");

  if (!form || !frame) return;

  form.addEventListener("submit", e => {
    e.preventDefault();

    const url = input.value.trim();
    if (!url) return;

    // Reset old metrics
    window.WebScopePerformance = null;

    frame.src = url;

    frame.onload = () => {
      try {
        const nav = frame.contentWindow.performance
          .getEntriesByType("navigation")[0];

        if (!nav) return;

        window.WebScopePerformance = {
          dns: nav.domainLookupEnd - nav.domainLookupStart,
          tcp: nav.connectEnd - nav.connectStart,
          ttfb: nav.responseStart - nav.requestStart,
          domContentLoaded:
            nav.domContentLoadedEventEnd - nav.startTime,
          load: nav.loadEventEnd - nav.startTime,
          resources: []
        };

        window.dispatchEvent(
          new Event("webscope:performance-ready")
        );
      } catch {
        // Cross-origin restriction — expected
        alert("Performance data blocked by browser for this site.");
      }
    };
  });
})();
(function setupExport() {
  const btn = document.getElementById("export-json");
  if (!btn) return;

  btn.addEventListener("click", () => {
    const report = {
      generatedAt: new Date().toISOString(),
      privacy: window.WebScopePrivacy || null,
      performance: window.WebScopePerformance || null
    };

    const blob = new Blob(
      [JSON.stringify(report, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "webscope-report.json";
    a.click();

    URL.revokeObjectURL(url);
  });
})();
