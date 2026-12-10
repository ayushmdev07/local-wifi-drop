import os from 'os';
import crypto from 'crypto';

const IGNORED_ADAPTER_KEYWORDS = [
  'virtual',
  'vmware',
  'vbox',
  'hyper-v',
  'wsl',
  'loopback',
  'docker',
  'tailscale',
];

/**
 * Finds the best local IPv4 address for LAN pairing.
 * Prioritizes Wi-Fi adapters on Windows, then falls back to any valid physical LAN interface.
 */
export function getLocalIPv4Address() {
  const networkInterfaces = os.networkInterfaces();
  const candidates = [];

  for (const [adapterName, addresses] of Object.entries(networkInterfaces)) {
    if (!addresses) continue;

    const lowerName = adapterName.toLowerCase();
    const isIgnoredAdapter = IGNORED_ADAPTER_KEYWORDS.some((keyword) =>
      lowerName.includes(keyword)
    );

    if (isIgnoredAdapter) continue;

    for (const details of addresses) {
      if (details.family === 'IPv4' && !details.internal) {
        const isWifi = lowerName.includes('wi-fi') || lowerName.includes('wlan');
        candidates.push({
          adapterName,
          address: details.address,
          priority: isWifi ? 1 : 2,
        });
      }
    }
  }

  if (candidates.length === 0) {
    return '127.0.0.1';
  }

  candidates.sort((first, second) => first.priority - second.priority);
  return candidates[0].address;
}

/**
 * Generates a short, uppercase session token (e.g., "A9F2K1") for LAN pairing.
 */
export function generateSessionToken(length = 6) {
  return crypto
    .randomBytes(Math.ceil(length / 2))
    .toString('hex')
    .slice(0, length)
    .toUpperCase();
}