import './legal.css';
import { PAYMENT } from './payment/config.js';

export function initLegalPage() {
  for (const el of document.querySelectorAll('[data-contact-email]')) {
    el.textContent = PAYMENT.supportEmail;
    if (el.tagName === 'A') el.href = `mailto:${PAYMENT.supportEmail}`;
  }
  for (const el of document.querySelectorAll('[data-price-usd]')) el.textContent = `$${PAYMENT.priceUsd.toFixed(2)}`;
  for (const el of document.querySelectorAll('[data-free-limit]')) el.textContent = String(PAYMENT.freeDishLimit);
  for (const el of document.querySelectorAll('[data-year]')) el.textContent = String(new Date().getFullYear());
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLegalPage);
  else initLegalPage();
}
