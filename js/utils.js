/* =========================================================
   WebScope — Utilities
   Responsibility:
   - Generic helpers
   - Formatting
   - Hashing
   - Math utilities
   No browser data collection here.
   ========================================================= */

"use strict";

/* -----------------------------
   DOM Helpers
------------------------------ */
function qs(selector, scope = document) {
  return scope.querySelector(selector);
}

function qsa(selector, scope = document) {
  return Array.from(scope.querySelectorAll(selector));
}

/* -----------------------------
   Formatting Helpers
------------------------------ */
function formatMs(ms) {
  if (ms === undefined || ms === null || isNaN(ms)) return "—";
  if (ms < 1000) return `${ms.toFixed(1)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

function truncate(str, length = 48) {
  if (!str) return "—";
  return str.length > length
    ? str.slice(0, length - 1) + "…"
    : str;
}

/* -----------------------------
   Math / Scoring Helpers
------------------------------ */
function clamp(value, min = 0, max = 100) {
  return Math.min(Math.max(value, min), max);
}

function normalize(value, min, max) {
  if (max === min) return 0;
  return (value - min) / (max - min);
}

/* -----------------------------
   Hashing (Fingerprint-safe)
------------------------------ */
async function hashSHA256(input) {
  if (!input) return null;

  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));

  return hashArray
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

/* -----------------------------
   Entropy Estimation
   (Heuristic, not cryptographic)
------------------------------ */
function estimateEntropy(bitsArray = []) {
  /*
    bitsArray example:
    [
      4,  // OS
      5,  // browser
      8,  // screen
      6,  // GPU
      ...
    ]
  */

  const totalBits = bitsArray.reduce((sum, bits) => sum + bits, 0);

  // Clamp to reasonable real-world bounds
  return clamp(totalBits, 0, 60);
}

/* -----------------------------
   Risk Classification
------------------------------ */
function classifyRisk(entropyBits) {
  if (entropyBits < 15) {
    return {
      label: "Low",
      level: "is-success",
      percent: 25
    };
  }

  if (entropyBits < 30) {
    return {
      label: "Medium",
      level: "is-warning",
      percent: 55
    };
  }

  return {
    label: "High",
    level: "is-danger",
    percent: 85
  };
}

/* -----------------------------
   Resource Type Guessing
------------------------------ */
function getResourceType(entry) {
  if (!entry || !entry.name) return "other";

  if (entry.initiatorType) return entry.initiatorType;

  const url = entry.name;

  if (url.endsWith(".js")) return "script";
  if (url.endsWith(".css")) return "style";
  if (url.match(/\.(png|jpg|jpeg|webp|gif|svg)$/)) return "image";
  if (url.match(/\.(woff|woff2|ttf|otf)$/)) return "font";

  return "other";
}

/* -----------------------------
   Safe Global Exposure
------------------------------ */
window.WebScopeUtils = {
  qs,
  qsa,
  formatMs,
  truncate,
  clamp,
  normalize,
  hashSHA256,
  estimateEntropy,
  classifyRisk,
  getResourceType
};
