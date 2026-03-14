import { AIProvider } from './ai.provider';
import { MockAIProvider } from './mock.provider';
import { OpenAIProvider } from './openai.provider';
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
      console.log('🤖 Initializing OpenAI AI Provider...');
      aiProviderInstance = new OpenAIProvider();
      break;
    case 'mock':
    default:
      aiProviderInstance = new MockAIProvider();
      break;
  }

  return aiProviderInstance;
}
