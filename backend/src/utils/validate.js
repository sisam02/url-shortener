/**
 * utils/validate.js
 * URL validation helpers.
 */

/**
 * Validates that the given string is an absolute HTTP/HTTPS URL.
 * @param {string} url
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateUrl(url) {
  if (!url || typeof url !== 'string') {
    return { valid: false, message: 'URL is required and must be a string.' };
  }

  const trimmed = url.trim();

  if (trimmed.length > 2048) {
    return { valid: false, message: 'URL must be 2048 characters or fewer.' };
  }

  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, message: 'URL must use http or https protocol.' };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, message: 'URLs containing credentials are not allowed.' };
    }
    if (isPrivateHost(parsed.hostname)) {
      return { valid: false, message: 'URLs pointing to private or local addresses are not allowed.' };
    }
    // parsed.href lowercases scheme/host so equivalent URLs dedupe
    return { valid: true, normalized: parsed.href };
  } catch {
    return { valid: false, message: 'Invalid URL format.' };
  }
}

/** Blocks loopback, private, link-local and internal hostnames (SSRF / abuse guard). */
function isPrivateHost(host) {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h.includes(':')) { // IPv6
    return h === '::1' || h === '::' || /^(fc|fd|fe80)/.test(h) || h.startsWith('::ffff:');
  }
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}
