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
}

export interface NegotiationContext {
  conversationStatus: ConversationStatus;
  product: ProductPricingInfo | null;
  lastOfferedPrice: number | null;
  customerMessage: string;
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
      /(?:my name|name is|i'm|i am)\s+\w+/i,
      /(?:phone|number|call|reach|contact)\s*(?:is|:)?\s*[\d\-+() ]{7,}/i,
      /(?:email|mail)\s*(?:is|:)?\s*\S+@\S+/i,
      /(?:located|location|address|city|live|from)\s+/i,
    ];
    return detailPatterns.some(p => p.test(message));
  }

  /**
   * Core decision engine. Evaluates the customer's message
   * against product pricing rules and conversation state.
   */
  static evaluate(context: NegotiationContext): NegotiationDecision {
    const { conversationStatus, product, customerMessage } = context;

    // --- No product context yet: treat as inquiry ---
    if (!product) {
      if (this.isProductInquiry(customerMessage)) {
        return {
          decisionType: NegotiationDecisionType.PROVIDE_INFO,
          allowed: true,
          escalationRequired: false,
          explanationForAI:
            'The customer is inquiring about products. List available products and ask which one they are interested in.',
          statusTransition: ConversationStatus.NEW_INQUIRY,
        };
      }
      return {
        decisionType: NegotiationDecisionType.ASK_CLARIFICATION,
        allowed: true,
        escalationRequired: false,
        explanationForAI:
          'No product selected yet. Ask the customer which product they are interested in.',
        statusTransition: ConversationStatus.NEW_INQUIRY,
      };
    }

    // --- Customer providing details after deal is agreed ---
    if (
      conversationStatus === ConversationStatus.AWAITING_CUSTOMER_DETAILS &&
      this.isProvidingDetails(customerMessage)
    ) {
      return {
        decisionType: NegotiationDecisionType.CAPTURE_DETAILS,
        allowed: true,
        escalationRequired: false,
        explanationForAI:
          'Customer is providing their details. Extract name, phone, and any other info and confirm the details back.',
        statusTransition: ConversationStatus.DEAL_AGREED,
        productInfo: {
          name: product.name,
          description: product.description,
          listedPrice: product.listedPrice,
          floorPrice: product.floorPrice,
        },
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
          explanationForAI: `The customer offered $${offeredPrice}, which is at or above the listed price of $${listedPrice}. Accept the offer enthusiastically and ask for their contact details to finalize the deal.`,
          statusTransition: ConversationStatus.AWAITING_CUSTOMER_DETAILS,
          productInfo: {
            name: product.name,
            description: product.description,
            listedPrice,
            floorPrice,
          },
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
            explanationForAI: `The customer offered $${offeredPrice}, which is close to our listed price of $${listedPrice}. Accept the offer graciously and ask them for contact details to finalize.`,
            statusTransition: ConversationStatus.AWAITING_CUSTOMER_DETAILS,
            productInfo: {
              name: product.name,
              description: product.description,
              listedPrice,
              floorPrice,
            },
          };
        }

        // Counter offer: meet them halfway between their offer and listed price
        const counterOffer = Math.round((offeredPrice + listedPrice) / 2);

        return {
          decisionType: NegotiationDecisionType.COUNTER_OFFER,
          allowed: true,
          counterOffer,
          escalationRequired: false,
          explanationForAI: `The customer offered $${offeredPrice} for "${product.name}" (listed at $${listedPrice}, floor $${floorPrice}). Counter-offer at $${counterOffer}. Explain the value of the product and negotiate politely.`,
          statusTransition: ConversationStatus.NEGOTIATION_IN_PROGRESS,
          productInfo: {
            name: product.name,
            description: product.description,
            listedPrice,
            floorPrice,
          },
        };
      }

      // Customer offering below floor price → REJECT and ESCALATE
      return {
        decisionType: NegotiationDecisionType.ESCALATE,
        allowed: false,
        escalationRequired: true,
        explanationForAI: `The customer offered $${offeredPrice}, which is below our minimum price of $${floorPrice} for "${product.name}". Politely decline the offer, explain that the price doesn't meet our minimum, and suggest they consider a price closer to $${floorPrice}. The owner will be notified.`,
        statusTransition: ConversationStatus.ESCALATED,
        productInfo: {
          name: product.name,
          description: product.description,
          listedPrice,
          floorPrice,
        },
      };
    }

    // --- No price mentioned: product discussion ---
    if (this.isProductInquiry(customerMessage)) {
      return {
        decisionType: NegotiationDecisionType.PROVIDE_INFO,
        allowed: true,
        escalationRequired: false,
        explanationForAI: `The customer is asking about "${product.name}". Share product details: ${product.description}. Listed price is $${product.listedPrice}. Answer their questions professionally.`,
        statusTransition: ConversationStatus.PRODUCT_DISCUSSION,
        productInfo: {
          name: product.name,
          description: product.description,
          listedPrice: product.listedPrice,
          floorPrice: product.floorPrice,
        },
      };
    }

    // --- Awaiting details stage, but no details detected ---
    if (conversationStatus === ConversationStatus.AWAITING_CUSTOMER_DETAILS) {
      return {
        decisionType: NegotiationDecisionType.CAPTURE_DETAILS,
        allowed: true,
        escalationRequired: false,
        explanationForAI:
          'We are waiting for customer details to finalize the deal. Politely ask again for their name, phone number, and preferred contact method.',
        statusTransition: ConversationStatus.AWAITING_CUSTOMER_DETAILS,
      };
    }

    // --- Default: ask for clarification ---
    return {
      decisionType: NegotiationDecisionType.ASK_CLARIFICATION,
      allowed: true,
      escalationRequired: false,
      explanationForAI: `Respond to the customer's message about "${product.name}" naturally. If they seem interested, guide them toward making an offer. Current listed price is $${product.listedPrice}.`,
      statusTransition: conversationStatus as ConversationStatus,
      productInfo: product ? {
        name: product.name,
        description: product.description,
        listedPrice: product.listedPrice,
        floorPrice: product.floorPrice,
      } : undefined,
    };
  }
}
