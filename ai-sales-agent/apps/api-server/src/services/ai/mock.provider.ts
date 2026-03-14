import { AIProvider } from './ai.provider';
import { NegotiationDecision, NegotiationDecisionType } from 'shared-types';

/**
 * Mock AI provider for demo purposes.
 * Generates realistic responses without requiring OpenAI API keys.
 */
export class MockAIProvider implements AIProvider {
  async generateResponse(params: {
    customerMessage: string;
    decision: NegotiationDecision;
    conversationHistory: Array<{ role: string; content: string }>;
    channel: string;
  }): Promise<string> {
    const { decision } = params;

    switch (decision.decisionType) {
      case NegotiationDecisionType.PROVIDE_INFO:
        return this.generateInfoResponse(decision);
      case NegotiationDecisionType.ACCEPT:
        return this.generateAcceptResponse(decision);
      case NegotiationDecisionType.COUNTER_OFFER:
        return this.generateCounterResponse(decision);
      case NegotiationDecisionType.ESCALATE:
        return this.generateEscalateResponse(decision);
      case NegotiationDecisionType.CAPTURE_DETAILS:
        return this.generateCaptureResponse(decision);
      case NegotiationDecisionType.ASK_CLARIFICATION:
        return this.generateClarificationResponse(decision);
      default:
        return 'Thank you for your message! How can I help you today?';
    }
  }

  private generateInfoResponse(decision: NegotiationDecision): string {
    if (decision.productInfo) {
      const { name, description, listedPrice } = decision.productInfo;
      return `Great choice! Let me tell you about the **${name}**.\n\n${description}\n\n💰 **Price: $${listedPrice.toLocaleString()}**\n\nThis is a fantastic product and very popular with our customers. Would you like to make an offer or do you have any questions about it?`;
    }
    return `Welcome! 👋 We have some great products available. What are you looking for today? I'd be happy to help you find exactly what you need.`;
  }

  private generateAcceptResponse(decision: NegotiationDecision): string {
    const productName = decision.productInfo?.name || 'the product';
    return `Wonderful! 🎉 That's a great deal on the **${productName}**! I'm happy to accept your offer.\n\nTo finalize everything, I'll need a few details from you:\n\n📋 **Please provide:**\n1. Your full name\n2. Phone number\n3. Preferred contact method (call, text, or email)\n4. Your location (city/area)\n\nOnce I have your details, our team will reach out to complete the purchase!`;
  }

  private generateCounterResponse(decision: NegotiationDecision): string {
    const productName = decision.productInfo?.name || 'the product';
    const counterOffer = decision.counterOffer;
    return `I appreciate your offer on the **${productName}**! 🤝\n\nI understand you're looking for a good deal, and I want to work with you on this. However, considering the quality and value of this product, I can offer you a special price of **$${counterOffer?.toLocaleString()}**.\n\nThis is a really competitive price for what you're getting. What do you think? Shall we go ahead at this price?`;
  }

  private generateEscalateResponse(decision: NegotiationDecision): string {
    const productName = decision.productInfo?.name || 'the product';
    const floorPrice = decision.productInfo?.floorPrice;
    return `Thank you for your interest in the **${productName}**. 🙏\n\nUnfortunately, I'm unable to go that low on the price. Our minimum for this product is around **$${floorPrice?.toLocaleString()}**, and even that's a great deal considering the quality.\n\nI've flagged your interest to our team, and they may be able to work out something special for you. In the meantime, would you like to consider a price closer to that range?`;
  }

  private generateCaptureResponse(_decision: NegotiationDecision): string {
    return `Thank you! 📝\n\nTo complete the process, could you please share:\n\n1. **Full Name**\n2. **Phone Number**\n3. **Preferred Contact Method** (call, text, WhatsApp, email)\n4. **Location** (city/area, optional)\n\nOur team will reach out to you shortly to finalize everything!`;
  }

  private generateClarificationResponse(decision: NegotiationDecision): string {
    if (decision.productInfo) {
      return `Thanks for reaching out! 😊 I'm here to help you with the **${decision.productInfo.name}** (listed at $${decision.productInfo.listedPrice.toLocaleString()}).\n\nWould you like to:\n• Learn more about the product details?\n• Make an offer?\n• Ask any specific questions?\n\nFeel free to let me know how I can assist you!`;
    }
    return `Hi there! 👋 Welcome to our store!\n\nI'm your AI sales assistant and I'm here to help. We have a great selection of products available. What are you looking for today?`;
  }
}
