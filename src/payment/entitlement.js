import { getFingerprint, loadPlayer } from '../player/profile.js';
import { PAYMENT } from './config.js';

const UNLOCK_PREFIX = 'xunwei-unlock-v1:';

function unlockKey() {
  return `${UNLOCK_PREFIX}${getFingerprint()}`;
}

export function isUnlocked() {
  try {
    return localStorage.getItem(unlockKey()) === '1';
  } catch {
    return false;
  }
}

export function completedDishes() {
  return loadPlayer().records.length;
}

export function needsUnlock() {
  return !isUnlocked() && completedDishes() >= PAYMENT.freeDishLimit;
}

export function freeDishesRemaining() {
  return Math.max(0, PAYMENT.freeDishLimit - completedDishes());
}

export function grantUnlock() {
  try {
    localStorage.setItem(unlockKey(), '1');
  } catch {
    // localStorage unavailable; caller still shows the payment state.
  }
  window.dispatchEvent(new CustomEvent('xunwei:unlock-update'));
}

export function unlockPageUrl(status = '') {
  const url = new URL(PAYMENT.successPath, window.location.href);
  if (status) url.searchParams.set('status', status);
  return url.toString();
}

/**
 * 支付回调未接入前的安全占位：
 * 前端不信任 ?paid=1；必须由后端向 Creem 校验 checkout_id 后再发放解锁。
 */
export async function verifyEntitlement(checkoutId) {
  if (!PAYMENT.entitlementEndpoint || !checkoutId) return { unlocked: false, pending: true };
  try {
    const response = await fetch(PAYMENT.entitlementEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        checkoutId,
        fingerprint: getFingerprint(),
        product: PAYMENT.productName,
      }),
    });
    if (!response.ok) return { unlocked: false, pending: true };
    const data = await response.json();
    if (data?.unlocked === true) {
      grantUnlock();
      return { unlocked: true, pending: false };
    }
    return { unlocked: false, pending: true };
  } catch {
    return { unlocked: false, pending: true };
  }
}
