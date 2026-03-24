import {
  NegotiationDecision,
  NegotiationDecisionType,
  ConversationStatus,
} from 'shared-types';

export interface ProductPricingInfo {
  id: string;
  name: string;
  description: string;
  listedPrice: number;
  floorPrice: number;
  quantity: number;
}

export interface NegotiationContext {
  conversationStatus: ConversationStatus;
  product: ProductPricingInfo | null;
  lastOfferedPrice: number | null;
  customerMessage: string;
  collectedDetails?: {
    name?: string;
    phone?: string;
  };
}

/**
 * Backend-enforced negotiation rule engine.
 * All pricing decisions are made here — the AI only drafts the message.
 * This prevents prompt injection from overriding business rules.
 */
export class NegotiationService {
  /**
   * Extract a price mention from the customer message.
   * Uses multiple patterns to catch common price formats.
   */
  static extractPrice(message: string): number | null {
    // Patterns: $500, 500$, 500 dollars, 500, Rs 500, ₹500, etc.
    const patterns = [
      /\$\s*([\d,]+(?:\.\d{1,2})?)/,
      /([\d,]+(?:\.\d{1,2})?)\s*\$/,
      /([\d,]+(?:\.\d{1,2})?)\s*(?:dollars?|usd|bucks)/i,
      /(?:offer|pay|bid|give|price|budget|afford|spend)\s*(?:of|is|:)?\s*\$?([\d,]+(?:\.\d{1,2})?)/i,
      /(?:how about|what about|can you do|will you take|i'll do|deal at)\s*\$?([\d,]+(?:\.\d{1,2})?)/i,
      /\b([\d,]+(?:\.\d{1,2})?)\b(?=\s*(?:for|each|per|total|deal|ok|okay|works|good|fine|done|\?|!|\.))/i,
    ];

    for (const pattern of patterns) {
      const match = message.match(pattern);
      if (match) {
        const price = parseFloat(match[1].replace(/,/g, ''));
        if (price > 0 && price < 1000000) return price;
      }
    }

    return null;
  }

  /**
   * Detect if the customer is specifically asking for the "lowest" or "best" price.
   */
  static isBestPriceInquiry(message: string): boolean {
    const bestPricePatterns = [
      /(?:lowest|least|best|minimum|floor|last|final)\s+(?:price|offer|amount|workable|deal)/i,
      /how\s+(?:low|cheap|much\s+off|discount)/i,
    ];
    return bestPricePatterns.some(p => p.test(message));
  }

  /**
   * Detect if the customer is asking about a product (inquiry).
   */
  static isProductInquiry(message: string): boolean {
    const inquiryPatterns = [
      /(?:tell me|know|info|information|details|about|interested|looking|want|need|have|available|stock|price|cost|how much)/i,
      /(?:any|do you|is there|show me|what|which)\s+.*(?:product|item|available|sell|offer)/i,
    ];
    return inquiryPatterns.some(p => p.test(message));
  }

  /**
   * Detect if the customer is providing personal details.
   */
  static isProvidingDetails(message: string): boolean {
    const detailPatterns = [
      // Name patterns (e.g., "My name is Sumit", "I'm Sumit", or just "Sumit" in a short message)
      /(?:my name|name is|i'm|i am)\s+\w+/i,
      /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*$/m, // A standalone capitalized name
      
      // Phone patterns (7+ digits, can have +, -, (), spaces)
      /(?:phone|number|call|reach|contact)\s*(?:is|:)?\s*[\d\-+() ]{7,}/i,
      /(?:\+?[\d\-() ]{7,}\d)/, // Raw phone number looking string
      
      // Email or other details
      /\S+@\S+\.\S+/,
      /(?:located|location|address|city|live|from)\s+/i,
    ];
    return detailPatterns.some(p => p.test(message));
  }

  /**
   * Detect if the customer is agreeing to a previous offer or price.
   */
  static isAgreement(message: string): boolean {
    const agreementPatterns = [
      /^(?:yes|yep|yeah|sure|ok|okay|deal|fine|works for me|i'll take it|agree|done|perfect|cool|good|awesome|accept|confirmed)$/i,
      /\b(?:deal|works|agree|take it|accept|proceed|confirm)\b/i,
      /(?:that|it|price)\s+(?:works|is fine|is good|is okay|is deal)/i,
    ];
    
    // Very short messages like "yes" are strong candidates for agreement if there's a pending offer
    if (message.length < 5 && /^(?:yes|ok|okay|yep|yeah|sure)$/i.test(message.trim())) {
      return true;
    }

    return agreementPatterns.some(p => p.test(message));
  }

  /**
   * Core decision engine. Evaluates the customer's message
   * against product pricing rules and conversation state.
   */
  static evaluate(context: NegotiationContext): NegotiationDecision {
    const { conversationStatus, product, customerMessage, collectedDetails } = context;

    // --- No product context yet: treat as inquiry ---
    if (!product) {
      if (this.isProductInquiry(customerMessage)) {
        return {
          decisionType: NegotiationDecisionType.PROVIDE_INFO,
          allowed: true,
          escalationRequired: false,
          needCustomerDetails: false,
          explanationForAI:
            'The customer is inquiring about products. List available products and ask which one they are interested in.',
          statusTransition: ConversationStatus.NEW_INQUIRY,
        };
      }
      return {
        decisionType: NegotiationDecisionType.ASK_CLARIFICATION,
        allowed: true,
        escalationRequired: false,
        needCustomerDetails: false,
        explanationForAI:
          'No product selected yet. Ask the customer which product they are interested in.',
        statusTransition: ConversationStatus.NEW_INQUIRY,
      };
    }

    const productInfo = {
      name: product.name,
      description: product.description,
      listedPrice: product.listedPrice,
      floorPrice: product.floorPrice,
      quantity: product.quantity,
    };

    // --- Out of Stock Check ---
    if (product.quantity <= 0) {
      return {
        decisionType: NegotiationDecisionType.ASK_CLARIFICATION, // AI should redirect to other products
        allowed: false,
        escalationRequired: false,
        needCustomerDetails: false,
        explanationForAI: `The product "${product.name}" is currently out of stock. Inform the customer and ask if they would be interested in any other items.`,
        statusTransition: ConversationStatus.PRODUCT_DISCUSSION,
        productInfo,
      };
    }

    // --- Agreement Check (e.g., "Yes" to a counter-offer) ---
    const isAgreeing = this.isAgreement(customerMessage);
    if (isAgreeing && context.lastOfferedPrice && context.lastOfferedPrice >= product.floorPrice) {
      return {
        decisionType: NegotiationDecisionType.ACCEPT,
        allowed: true,
        escalationRequired: false,
        needCustomerDetails: true,
        explanationForAI: `The customer has agreed to the price of $${context.lastOfferedPrice}. Accept the agreement directly and ask for their name and phone number to finalize.`,
        statusTransition: ConversationStatus.AWAITING_CUSTOMER_DETAILS,
        productInfo,
        offeredPrice: context.lastOfferedPrice,
      };
    }

    // --- Customer providing details after deal is agreed ---
    const isProvidingSomeDetails = this.isProvidingDetails(customerMessage);
    const hasExistingDetails = !!(collectedDetails?.name && collectedDetails?.phone);

    if (
      conversationStatus === ConversationStatus.AWAITING_CUSTOMER_DETAILS &&
      (isProvidingSomeDetails || hasExistingDetails)
    ) {
      return {
        decisionType: NegotiationDecisionType.CAPTURE_DETAILS,
        allowed: true,
        escalationRequired: false,
        needCustomerDetails: !hasExistingDetails,
        explanationForAI: hasExistingDetails 
          ? 'We have collected the customer details. Confirm the order and thank them.'
          : 'Customer provided details. Extract and verify they are correct.',
        statusTransition: (isProvidingSomeDetails || hasExistingDetails) ? ConversationStatus.DEAL_AGREED : ConversationStatus.AWAITING_CUSTOMER_DETAILS,
        productInfo,
      };
    }

    // --- Price analysis ---
    const offeredPrice = this.extractPrice(customerMessage);

    if (offeredPrice !== null) {
      const { listedPrice, floorPrice } = product;

      // Customer offering at or above listed price → instant accept
      if (offeredPrice >= listedPrice) {
        return {
          decisionType: NegotiationDecisionType.ACCEPT,
          allowed: true,
          escalationRequired: false,
          needCustomerDetails: true,
          explanationForAI: `The customer offered $${offeredPrice}, which is at or above the listed price of $${listedPrice}. Accept the offer enthusiastically and ask for their contact details to finalize the deal.`,
          statusTransition: ConversationStatus.AWAITING_CUSTOMER_DETAILS,
          productInfo,
          offeredPrice,
        };
      }

      // Customer offering at or above floor price → negotiate or accept
      if (offeredPrice >= floorPrice) {
        // If offer is close to listed price (within 10%), accept
        const threshold = listedPrice * 0.9;
        if (offeredPrice >= threshold) {
          return {
            decisionType: NegotiationDecisionType.ACCEPT,
            allowed: true,
            escalationRequired: false,
            needCustomerDetails: true,
            explanationForAI: `The customer offered $${offeredPrice}, which is very close to our official valuation of $${listedPrice}. Accept the offer graciously and ask them for contact details to finalize.`,
            statusTransition: ConversationStatus.AWAITING_CUSTOMER_DETAILS,
            productInfo,
            offeredPrice,
          };
        }

        // COUNTER-OFFER: Be a skilled negotiator. 
        const possibleDraftPrice = Math.round(listedPrice * 0.9); // 10% off
        const midPoint = Math.round((offeredPrice + listedPrice) / 2);
        
        // --- HARDENING: Never counter-offer lower than what the customer already offered! ---
        let counterOffer = Math.max(possibleDraftPrice, midPoint);
        if (counterOffer <= offeredPrice) {
          // If our calculated counter is lower than their offer, either accept their offer 
          // (if above floor) or push slightly higher.
          counterOffer = Math.min(listedPrice, offeredPrice + Math.round((listedPrice - offeredPrice) * 0.2));
        }

        return {
          decisionType: NegotiationDecisionType.COUNTER_OFFER,
          allowed: true,
          counterOffer,
          escalationRequired: false,
          needCustomerDetails: false,
          explanationForAI: `The customer offered $${offeredPrice}. I've calculated a professional counter-offer of $${counterOffer}. Present this as the best workable option. Do not suggest anything lower than $${counterOffer}.`,
          statusTransition: ConversationStatus.NEGOTIATION_IN_PROGRESS,
          productInfo,
          offeredPrice,
        };
      }

      // Customer offering below floor price → REJECT and ESCALATE
      return {
        decisionType: NegotiationDecisionType.ESCALATE,
        allowed: false,
        escalationRequired: true,
        needCustomerDetails: false,
        explanationForAI: `The customer offered $${offeredPrice}, which is below our direct authorization level. Politely hold the line and suggest that you can check with the owner for a special exception, but do not promise anything.`,
        statusTransition: ConversationStatus.ESCALATED,
        productInfo,
        offeredPrice,
      };
    }

    // --- No price mentioned: product inquiry ---
    const isBestPrice = this.isBestPriceInquiry(customerMessage);
    const isGeneralInquiry = this.isProductInquiry(customerMessage);

    if (isBestPrice || isGeneralInquiry) {
      if (isBestPrice) {
        // Provide the best workable counter-offer (90% of listed, or floor)
        let bestOffer = Math.max(product.floorPrice, Math.round(product.listedPrice * 0.9));
        
        // If they already offered something high, don't go lower than that
        if (context.lastOfferedPrice && bestOffer < context.lastOfferedPrice) {
          bestOffer = context.lastOfferedPrice;
        }

        return {
          decisionType: NegotiationDecisionType.COUNTER_OFFER,
          allowed: true,
          counterOffer: bestOffer,
          escalationRequired: false,
          needCustomerDetails: false,
          explanationForAI: `The customer wants our best price. State clearly: "Our best workable price for this is $${bestOffer}." Do not calculate your own numbers.`,
          statusTransition: ConversationStatus.NEGOTIATION_IN_PROGRESS,
          productInfo,
        };
      }

      return {
        decisionType: NegotiationDecisionType.PROVIDE_INFO,
        allowed: true,
        escalationRequired: false,
        needCustomerDetails: false,
        explanationForAI: `Directly state the price of "${product.name}" is $${product.listedPrice}. Keep it to 1-2 sentences max. No sales fluff.`,
        statusTransition: ConversationStatus.PRODUCT_DISCUSSION,
        productInfo,
      };
    }

    // --- Awaiting details stage, but no details detected ---
    if (conversationStatus === ConversationStatus.AWAITING_CUSTOMER_DETAILS) {
      const hasFullDetails = !!(collectedDetails?.name && collectedDetails?.phone);
      return {
        decisionType: NegotiationDecisionType.CAPTURE_DETAILS,
        allowed: true,
        escalationRequired: false,
        needCustomerDetails: !hasFullDetails,
        explanationForAI: hasFullDetails
          ? 'Details are already on file. Confirm the purchase with the customer.'
          : 'We are waiting for customer details to finalize. Politely ask for their name and phone number.',
        statusTransition: hasFullDetails ? ConversationStatus.DEAL_AGREED : ConversationStatus.AWAITING_CUSTOMER_DETAILS,
        productInfo,
      };
    }

    // --- Default: ask for clarification ---
    return {
      decisionType: NegotiationDecisionType.ASK_CLARIFICATION,
      allowed: true,
      escalationRequired: false,
      needCustomerDetails: false,
      explanationForAI: `Continue the conversation about "${product.name}" naturally. Guide them toward making an offer if they seem interested.`,
      statusTransition: conversationStatus as ConversationStatus,
      productInfo,
      offeredPrice: offeredPrice || undefined,
    };
  }
}
