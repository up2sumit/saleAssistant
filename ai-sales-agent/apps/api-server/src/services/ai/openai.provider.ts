import { AIProvider } from './ai.provider';
import { NegotiationDecision, NegotiationDecisionType } from 'shared-types';
import { env } from '../../config/env';

/**
 * OpenAI AI provider.
 * V3.1 - SKILLED NEGOTIATOR + CONTEXT ISOLATION
 */
export class OpenAIProvider implements AIProvider {
  private static readonly OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

  async generateResponse(params: {
    customerMessage: string;
    decision: NegotiationDecision;
    conversationHistory: Array<{ role: string; content: string }>;
    channel: string;
  }): Promise<string> {
    if (!env.OPENAI_API_KEY) return "Brain connection error.";

    const { decision, conversationHistory, channel, customerMessage } = params;
    
    // Extract offered price
    const offeredPriceMatch = customerMessage.match(/\$?(\d+(?:\.\d{2})?)/);
    const offeredPrice = offeredPriceMatch ? offeredPriceMatch[1] : 'that amount';

    console.log(`🤖 [V3.1] AI STAGE: ${decision.decisionType} | CUSTOMER: "${customerMessage}"`);

    // 1. ESCALATE FALLBACK (HARDCODED BUSINESS RULE)
    if (decision.decisionType === NegotiationDecisionType.ESCALATE) {
        return `Hello! I'm Gaurav. That's a very competitive offer for this quality. I wish I could help you with that right now, but I'll need to check with my manager for approval on this specific price of $${offeredPrice}. I've sent a request for an exception and I'll get back to you soon. 😊`;
    }

    // 2. HUMAN MODE FALLBACK (HARDCODED BUSINESS RULE)
    const isBasicInquiry = /available|still have|who are you|hi|hello|hey|where are you/i.test(customerMessage);
    const hasPriceKeywords = /price|cost|how much|value|valuation/i.test(customerMessage);

    if (decision.decisionType === NegotiationDecisionType.PROVIDE_INFO && isBasicInquiry && !hasPriceKeywords) {
        return `Hi there! I'm Gaurav. Yes, it's definitely available! I actually have it right here. It's an excellent item and I'm sure you'll love the quality. Would you like to see more details? 🤝`;
    }

    // 3. AI GENERATION
    const systemPrompt = this.constructSystemPrompt(decision, channel);

    try {
      const response = await fetch(OpenAIProvider.OPENAI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || 'gpt-4-turbo',
          messages: [
            { role: 'system', content: systemPrompt },
            ...conversationHistory.slice(-10),
          ],
          temperature: 0.7,
        }),
      });

      const data = await response.json() as any;
      if (!response.ok) throw new Error(`OpenAI Error: ${JSON.stringify(data)}`);
      return data.choices[0]?.message?.content || '';
    } catch (error: any) {
      console.error('AI Error:', error.message);
      return "I'm having a bit of trouble responding right now.";
    }
  }

  private constructSystemPrompt(decision: NegotiationDecision, channel: string): string {
    const productName = decision.productInfo?.name || 'the product';
    const listedPrice = decision.productInfo?.listedPrice;
    
    return `### IDENTITY: YOU ARE GAURAV
- You are a HIGLY SKILLED, savvy, and professional human salesperson.
- Use "I" and natural language. Friendly but business-minded.
- NEVER mention "floor price" or internal limits.

### PRODUCT: ${productName}
- OFFICIAL VALUATION: VALUED AT **$${listedPrice}**.
- STAGE: ${decision.decisionType}

### CRITICAL NEGOTIATION RULES:
1. **NO CONTEXT BLEED**: If the customer hasn't mentioned a price in their LATEST message, IGNORE any previous price disputes/discounts in the history. Focus ONLY on their current question.
2. **SKILLED NEGOTIATOR**: Anchor the value. If you counter-offer, don't just "meet in the middle". Make it feel like a deal they've earned.
3. **STRICT PRICE FORMAT**: Always say "VALUED AT **$${listedPrice}**" when referring to our price.
4. **NO HALLUCINATIONS**: Never mention prices like $300 or other arbitrary numbers unless the customer explicitly offered them in the history.

---

### STRATEGY FOR ${decision.decisionType}:
${decision.decisionType === NegotiationDecisionType.PROVIDE_INFO ? `
- INFORMATION mode. Be helpful store assistant.
- Mention: "It's VALUED AT **$${listedPrice}** because of its quality...".
- NO talk about discounts or manager approvals.
` : ''}

${decision.decisionType === NegotiationDecisionType.COUNTER_OFFER ? `
- NEGOTIATION mode.
- OFFER: **$${decision.counterOffer}**.
- Strategy: This is a special price I've secured for such a high-quality ${productName}.
` : ''}

${decision.decisionType === NegotiationDecisionType.ACCEPT ? `
- CLOSING mode.
- ACCEPT the offer enthusiastically. Ask for Name, Phone, and Delivery Address.
` : ''}
`;
  }
}
