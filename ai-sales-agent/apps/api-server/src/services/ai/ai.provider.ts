import { NegotiationDecision } from 'shared-types';

/**
 * AI Provider interface.
 * All AI providers must implement this contract.
 * Business rules are enforced by the negotiation engine BEFORE the AI generates its response.
 */
export interface AIProvider {
  /**
   * Generate a sales response based on the negotiation decision.
   * The AI uses the decision to phrase its response naturally,
   * but cannot override the business logic.
   */
  generateResponse(params: {
    customerMessage: string;
    decision: NegotiationDecision;
    conversationHistory: Array<{ role: string; content: string }>;
    channel: string;
    customerName: string;
    isReturningCustomer: boolean;
    lastOfferedPrice: number | null;
    agreedPrice: number | null;
    collectedDetails: {
      name?: string;
      phone?: string;
      email?: string;
      preferredContactMethod?: string;
    };
  }): Promise<string>;
}
