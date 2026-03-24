import { env } from '../../config/env';
import { logger } from '../../core/logger';

export class FacebookService {
  private static readonly GRAPH_API_URL = 'https://graph.facebook.com/v19.0';

  /**
   * Send a text message to a Facebook user
   */
  static async sendTextMessage(recipientId: string, text: string): Promise<void> {
    if (!env.FB_PAGE_ACCESS_TOKEN) {
      logger.warn('FB_PAGE_ACCESS_TOKEN is not set. Skipping message send.');
      return;
    }

    try {
      logger.info(`Sending FB message to ${recipientId}: "${text.substring(0, 50)}..."`);

      const response = await fetch(`${this.GRAPH_API_URL}/me/messages?access_token=${env.FB_PAGE_ACCESS_TOKEN}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipient: { id: recipientId },
          message: { text },
          messaging_type: 'RESPONSE',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(`FB Graph API Error: ${JSON.stringify(data)}`);
      }

      logger.info('FB message sent successfully', { data });
    } catch (error: unknown) {
      logger.error('Error sending FB message', { error: error instanceof Error ? error.message : String(error) });
    }
  }

  /**
   * Send a generic template (e.g., for products)
   */
  static async sendProductTemplate(recipientId: string, product: Record<string, unknown>): Promise<void> {
    if (!env.FB_PAGE_ACCESS_TOKEN) return;

    try {
      const imageUrl = product.images?.[0] || 'https://via.placeholder.com/600x315?text=Product';
      
      const response = await fetch(`${this.GRAPH_API_URL}/me/messages?access_token=${env.FB_PAGE_ACCESS_TOKEN}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipient: { id: recipientId },
          message: {
            attachment: {
              type: 'template',
              payload: {
                template_type: 'generic',
                elements: [
                  {
                    title: product.name,
                    subtitle: `$${product.listedPrice} - ${product.category}`,
                    image_url: imageUrl,
                    buttons: [
                      {
                        type: 'postback',
                        title: 'Buy Now',
                        payload: `BUY_PRODUCT_${product.id}`,
                      }
                    ],
                  },
                ],
              },
            },
          },
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(`FB Graph API Template Error: ${JSON.stringify(data)}`);
      }
    } catch (error: unknown) {
      logger.error('Error sending FB template', { error: error instanceof Error ? error.message : String(error) });
    }
  }
}
