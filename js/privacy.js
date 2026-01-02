/* =========================================================
   WebScope — Privacy Fingerprinting Module
   Responsibility:
   - Collect browser fingerprint signals
   - Estimate entropy (heuristic)
   - Expose data to UI layer
   No DOM updates here.
   ========================================================= */

"use strict";

(async function () {
  const {
    hashSHA256,
    estimateEntropy,
    classifyRisk
  } = window.WebScopeUtils;

  /* -----------------------------
     Signal Collection
  ------------------------------ */

  function getUserAgent() {
    return navigator.userAgent || "Unknown";
  }

  function getPlatform() {
    return navigator.platform || "Unknown";
  }

  function getLanguage() {
    return navigator.language || "Unknown";
  }

  function getTimezone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return "Unknown";
    }
  }

  function getScreenInfo() {
    return `${screen.width}×${screen.height} @${window.devicePixelRatio || 1}x`;
  }

  function getGPUInfo() {
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");

      if (!gl) return "Unavailable";

      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      if (!debugInfo) return "Masked";

      const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      return renderer || "Unknown";
    } catch {
      return "Unavailable";
    }
  }

  async function getCanvasFingerprint() {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 200;
      canvas.height = 50;

      const ctx = canvas.getContext("2d");
      ctx.textBaseline = "top";
      ctx.font = "16px Arial";
      ctx.fillStyle = "#f60";
      ctx.fillRect(0, 0, 200, 50);
      ctx.fillStyle = "#069";
      ctx.fillText("WebScope fingerprint", 2, 2);
      ctx.strokeStyle = "#fff";
      ctx.strokeRect(1, 1, 198, 48);

      const data = canvas.toDataURL();
      return await hashSHA256(data);
    } catch {
      return null;
    }
  }

  /* -----------------------------
     Entropy Estimation (Heuristic)
  ------------------------------ */
  function calculateEntropy({
    ua,
    platform,
    language,
    timezone,
    screen,
    gpu,
    canvasHash
  }) {
    const bits = [];

    if (ua) bits.push(6);
    if (platform) bits.push(4);
    if (language) bits.push(3);
    if (timezone) bits.push(4);
    if (screen) bits.push(6);
    if (gpu && gpu !== "Masked") bits.push(8);
    if (canvasHash) bits.push(10);

    return estimateEntropy(bits);
  }

  /* -----------------------------
     Collect All Privacy Data
  ------------------------------ */
  const privacyData = {
    userAgent: getUserAgent(),
    platform: getPlatform(),
    language: getLanguage(),
    timezone: getTimezone(),
    screen: getScreenInfo(),
    gpu: getGPUInfo(),
    canvasHash: await getCanvasFingerprint()
  };

  privacyData.entropyBits = calculateEntropy(privacyData);
  privacyData.risk = classifyRisk(privacyData.entropyBits);

  /* -----------------------------
     Expose to Global Namespace
  ------------------------------ */
  window.WebScopePrivacy = privacyData;
})();
