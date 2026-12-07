import { initLegalPage } from './legal-main.js';
import { PAYMENT } from './payment/config.js';
import { completedDishes, isUnlocked, verifyEntitlement } from './payment/entitlement.js';

initLegalPage();

const progressEl = document.querySelector('#unlockProgress');
const statusEl = document.querySelector('#unlockStatus');
const checkoutButton = document.querySelector('#unlockCheckout');
const refreshButton = document.querySelector('#unlockRefresh');
const params = new URLSearchParams(window.location.search);
const checkoutId = params.get('checkout_id') || params.get('checkoutId') || params.get('session_id') || '';

function setStatus(message, kind = '') {
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.className = `legal-status${kind ? ` is-${kind}` : ''}`;
}

function refreshProgress() {
  if (!progressEl) return;
  const done = completedDishes();
  if (isUnlocked()) {
    progressEl.textContent = 'Full Menu Unlock is active in this browser. All 200 dishes are available.';
  } else {
    progressEl.textContent = `Free trial: ${done} / ${PAYMENT.freeDishLimit} dishes completed. ${Math.max(0, PAYMENT.freeDishLimit - done)} free dishes remaining.`;
  }
}

function configureCheckout() {
  if (!checkoutButton) return;
  if (PAYMENT.checkoutUrl) {
    checkoutButton.disabled = false;
    checkoutButton.textContent = `Pay $${PAYMENT.priceUsd.toFixed(2)} with Creem`;
    checkoutButton.addEventListener('click', () => {
      window.location.href = PAYMENT.checkoutUrl;
    });
  } else {
    checkoutButton.disabled = true;
    checkoutButton.textContent = 'Payment link pending';
  }
}

async function checkStatus() {
  if (isUnlocked()) {
    setStatus('Unlocked. Return to the game and continue cooking.', 'good');
    return;
  }
  if (params.get('status') === 'cancel') {
    setStatus('Payment was cancelled. You can try again whenever you are ready.', 'warn');
    return;
  }
  if (params.get('status') === 'success' || checkoutId) {
    if (!PAYMENT.entitlementEndpoint) {
      setStatus('Payment received? Unlock verification is waiting for the Creem callback endpoint. Contact support with your receipt if this does not update.', 'warn');
      return;
    }
    setStatus('Verifying your payment with Creem…');
    const result = await verifyEntitlement(checkoutId);
    if (result.unlocked) {
      setStatus('Payment verified. All 200 dishes are now unlocked.', 'good');
      refreshProgress();
    } else {
      setStatus('We could not verify the unlock yet. Please refresh or contact support with your Creem receipt.', 'warn');
    }
    return;
  }
  if (completedDishes() >= PAYMENT.freeDishLimit) {
    setStatus('Free trial complete. Secure checkout is ready to connect; the Creem payment link is pending configuration.', 'warn');
  } else {
    setStatus(`Complete ${PAYMENT.freeDishLimit} free dishes, then unlock all 200 with one payment.`);
  }
}

refreshProgress();
configureCheckout();
checkStatus();
refreshButton?.addEventListener('click', () => {
  refreshProgress();
  checkStatus();
});
