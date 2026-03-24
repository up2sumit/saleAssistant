import { describe, it, expect } from 'vitest';
import { NegotiationService } from '../negotiation.service';
import { NegotiationDecisionType, ConversationStatus } from 'shared-types';

const makeProduct = (overrides: Partial<{
  id: string;
  name: string;
  description: string;
  listedPrice: number;
  floorPrice: number;
  quantity: number;
}> = {}) => ({
  id: 'prod-1',
  name: 'Test Product',
  description: 'A great product',
  listedPrice: 1000,
  floorPrice: 700,
  quantity: 10,
  ...overrides,
});

const baseContext = {
  conversationStatus: ConversationStatus.PRODUCT_DISCUSSION,
  product: makeProduct(),
  lastOfferedPrice: null as number | null,
  customerMessage: '',
};

// ─── 1. extractPrice ────────────────────────────────────────────────────────
describe('NegotiationService.extractPrice', () => {
  it('extracts a dollar-sign prefixed price', () => {
    expect(NegotiationService.extractPrice('I can offer $500')).toBe(500);
  });

  it('extracts a price with the word "dollars"', () => {
    expect(NegotiationService.extractPrice('how about 800 dollars')).toBe(800);
  });

  it('extracts a price with "offer" keyword', () => {
    expect(NegotiationService.extractPrice('my offer is $650')).toBe(650);
  });

  it('returns null when no price is mentioned', () => {
    expect(NegotiationService.extractPrice('hello there, just browsing')).toBeNull();
  });

  it('handles comma-formatted numbers like $1,200', () => {
    expect(NegotiationService.extractPrice('I will pay $1,200')).toBe(1200);
  });
});

// ─── 2. No product context ───────────────────────────────────────────────────
describe('evaluate — no product', () => {
  it('returns PROVIDE_INFO for a product inquiry when no product is set', () => {
    const result = NegotiationService.evaluate({
      ...baseContext,
      product: null,
      customerMessage: 'do you have any products available?',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.PROVIDE_INFO);
    expect(result.statusTransition).toBe(ConversationStatus.NEW_INQUIRY);
  });

  it('returns ASK_CLARIFICATION for generic message with no product', () => {
    const result = NegotiationService.evaluate({
      ...baseContext,
      product: null,
      customerMessage: 'hi there',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.ASK_CLARIFICATION);
  });
});

// ─── 3. Out-of-stock ─────────────────────────────────────────────────────────
describe('evaluate — out of stock', () => {
  it('returns ASK_CLARIFICATION and allowed:false when quantity is 0', () => {
    const result = NegotiationService.evaluate({
      ...baseContext,
      product: makeProduct({ quantity: 0 }),
      customerMessage: 'I want to buy this',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.ASK_CLARIFICATION);
    expect(result.allowed).toBe(false);
  });
});

// ─── 4. Price acceptance ─────────────────────────────────────────────────────
describe('evaluate — accept offer', () => {
  it('accepts an offer at or above listed price', () => {
    const result = NegotiationService.evaluate({
      ...baseContext,
      customerMessage: 'I will pay $1000',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.ACCEPT);
    expect(result.allowed).toBe(true);
    expect(result.offeredPrice).toBe(1000);
    expect(result.statusTransition).toBe(ConversationStatus.AWAITING_CUSTOMER_DETAILS);
  });

  it('accepts an offer within 10% of listed price (≥ 90%)', () => {
    // $920 is 92% of $1000 — should accept (≥ 90% threshold)
    const result = NegotiationService.evaluate({
      ...baseContext,
      customerMessage: 'how about $920?',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.ACCEPT);
    expect(result.allowed).toBe(true);
  });
});

// ─── 5. Counter-offer ────────────────────────────────────────────────────────
describe('evaluate — counter-offer', () => {
  it('counters an offer above floor but below 90% of listed price', () => {
    // $750 > floor ($700) but < $900 (90% of $1000)
    const result = NegotiationService.evaluate({
      ...baseContext,
      customerMessage: 'I can do $750',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.COUNTER_OFFER);
    expect(result.counterOffer).toBeDefined();
    expect(result.counterOffer!).toBeGreaterThan(750);   // never lower than offered
    expect(result.counterOffer!).toBeLessThanOrEqual(1000); // never above listed
  });

  it('counter-offer is never below the customer\'s offered price', () => {
    const result = NegotiationService.evaluate({
      ...baseContext,
      customerMessage: 'I offer $850',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.COUNTER_OFFER);
    expect(result.counterOffer!).toBeGreaterThanOrEqual(850);
  });
});

// ─── 6. Escalation ───────────────────────────────────────────────────────────
describe('evaluate — escalation (below floor price)', () => {
  it('escalates when the offered price is below floor price', () => {
    // $500 < floor ($700)
    const result = NegotiationService.evaluate({
      ...baseContext,
      customerMessage: 'I will pay $500',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.ESCALATE);
    expect(result.escalationRequired).toBe(true);
    expect(result.allowed).toBe(false);
    expect(result.offeredPrice).toBe(500);
    expect(result.statusTransition).toBe(ConversationStatus.ESCALATED);
  });

  it('NEVER accepts a price below floor price', () => {
    const result = NegotiationService.evaluate({
      ...baseContext,
      customerMessage: 'my budget is $699',
    });
    // $699 < floorPrice ($700) — must NOT be ACCEPT
    expect(result.decisionType).not.toBe(NegotiationDecisionType.ACCEPT);
    expect(result.allowed).toBe(false);
  });
});

// ─── 7. Agreement ────────────────────────────────────────────────────────────
describe('evaluate — customer agreement', () => {
  it('accepts when customer says "yes" and lastOfferedPrice >= floorPrice', () => {
    const result = NegotiationService.evaluate({
      ...baseContext,
      lastOfferedPrice: 900,
      customerMessage: 'yes',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.ACCEPT);
    expect(result.needCustomerDetails).toBe(true);
    expect(result.statusTransition).toBe(ConversationStatus.AWAITING_CUSTOMER_DETAILS);
  });

  it('does NOT accept agreement when lastOfferedPrice is below floorPrice', () => {
    const result = NegotiationService.evaluate({
      ...baseContext,
      lastOfferedPrice: 600, // below floor of 700
      customerMessage: 'okay deal',
    });
    expect(result.decisionType).not.toBe(NegotiationDecisionType.ACCEPT);
  });
});

// ─── 8. Best-price inquiry ───────────────────────────────────────────────────
describe('evaluate — best price inquiry', () => {
  it('returns a counter-offer for "what is the lowest price"', () => {
    const result = NegotiationService.evaluate({
      ...baseContext,
      customerMessage: 'what is the lowest price you can do?',
    });
    expect(result.decisionType).toBe(NegotiationDecisionType.COUNTER_OFFER);
    expect(result.counterOffer).toBeDefined();
    // Best offer should be max(floorPrice, 90% of listed) = max(700, 900) = 900
    expect(result.counterOffer!).toBeGreaterThanOrEqual(700);
    expect(result.counterOffer!).toBeLessThanOrEqual(1000);
  });
});
