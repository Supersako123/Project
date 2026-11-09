import {
  GatewayTimeoutException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApiError } from '@google/genai';

const logger = new Logger('Gemini');

// Converts recognized Gemini failures into HTTP exceptions.
export function handleGeminiApiError(error: unknown): never {
  if (
    (error instanceof ApiError && error.status === 504) ||
    (error instanceof Error &&
      (error.name === 'AbortError' || error.name === 'TimeoutError'))
  ) {
    logger.warn('Gemini did not complete a request within the time limit.');
    throw new GatewayTimeoutException(
      'Google Gemini took too long to respond. Please try again.',
      { errorCode: 'GEMINI_TIMEOUT', cause: error },
    );
  }
  if (
    error instanceof ApiError &&
    error.status === 503 &&
    /high demand|overloaded/i.test(error.message)
  ) {
    logger.warn(
      'Gemini could not complete a request because the model is experiencing high demand.',
    );
    throw new ServiceUnavailableException(
      'Google Gemini is experiencing high demand and could not complete your request. Please try again in a moment.',
      { errorCode: 'GEMINI_HIGH_DEMAND', cause: error },
    );
  }

  throw error;
}
