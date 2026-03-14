import { AIProvider } from './ai.provider';
import { MockAIProvider } from './mock.provider';
import { env } from '../../config/env';

let aiProviderInstance: AIProvider | null = null;

/**
 * AI Service factory.
 * Returns the appropriate AI provider based on env config.
 * Defaults to mock for demo safety.
 */
export function getAIProvider(): AIProvider {
  if (aiProviderInstance) return aiProviderInstance;

  switch (env.AI_PROVIDER) {
    case 'openai':
      // OpenAI provider can be imported here when available
      // For now, fall back to mock with a warning
      console.warn('OpenAI provider not yet implemented. Falling back to mock.');
      aiProviderInstance = new MockAIProvider();
      break;
    case 'mock':
    default:
      aiProviderInstance = new MockAIProvider();
      break;
  }

  return aiProviderInstance;
}
