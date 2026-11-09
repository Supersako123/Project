import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { handleGeminiApiError } from '../gemini/handle-gemini-api-error.js';

export const EMBEDDING_MODEL = 'gemini-embedding-001';
export const EMBEDDING_DIMENSIONS = 768;

@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);
  private readonly client: GoogleGenAI;

  constructor(configService: ConfigService) {
    this.client = new GoogleGenAI({
      apiKey: configService.getOrThrow<string>('GEMINI_API_KEY'),
      httpOptions: { timeout: 20000, retryOptions: { attempts: 1 } },
    });
  }

  async embedDocuments(
    texts: string[],
    logContext?: string,
  ): Promise<number[][]> {
    return this.embed(texts, 'RETRIEVAL_DOCUMENT', logContext);
  }

  async embedSentences(
    texts: string[],
    logContext?: string,
  ): Promise<number[][]> {
    return this.embed(texts, 'SEMANTIC_SIMILARITY', logContext);
  }

  async embedQuery(question: string): Promise<number[]> {
    const [vector] = await this.embed([question], 'RETRIEVAL_QUERY');
    return vector;
  }

  private async embed(
    texts: string[],
    taskType: 'RETRIEVAL_DOCUMENT' | 'SEMANTIC_SIMILARITY' | 'RETRIEVAL_QUERY',
    logContext = 'Chat query',
  ): Promise<number[][]> {
    const vectors: number[][] = [];
    const totalBatches = Math.ceil(texts.length / 20);
    // Sequential batches limit request bursts.
    for (let start = 0; start < texts.length; start += 20) {
      const batch = texts.slice(start, start + 20);
      const batchNumber = Math.floor(start / 20) + 1;
      const batchStartedAt = Date.now();
      this.logger.log(
        `${logContext}: ${taskType} batch ${batchNumber}/${totalBatches} starting (${batch.length} segments).`,
      );
      const response = await this.client.models
        .embedContent({
          model: EMBEDDING_MODEL,
          contents: batch,
          config: {
            taskType,
            outputDimensionality: EMBEDDING_DIMENSIONS,
          },
        })
        .catch((error: unknown) => {
          this.logger.warn(
            `${logContext}: ${taskType} batch ${batchNumber}/${totalBatches} failed after ${((Date.now() - batchStartedAt) / 1000).toFixed(1)}s.`,
          );
          return handleGeminiApiError(error);
        });
      if (response.embeddings?.length !== batch.length) {
        throw new Error('Gemini returned an unexpected number of embeddings.');
      }
      for (const embedding of response.embeddings) {
        const values = embedding.values;
        if (
          !values ||
          values.length !== EMBEDDING_DIMENSIONS ||
          !values.every(Number.isFinite)
        ) {
          throw new Error('Gemini returned an invalid embedding.');
        }
        const magnitude = Math.hypot(...values);
        if (magnitude === 0)
          throw new Error('Gemini returned an empty embedding.');
        // Reduced-dimension gemini-embedding-001 vectors need normalization.
        vectors.push(values.map((value) => value / magnitude));
      }
      this.logger.log(
        `${logContext}: ${taskType} batch ${batchNumber}/${totalBatches} complete in ${((Date.now() - batchStartedAt) / 1000).toFixed(1)}s (${vectors.length}/${texts.length} segments embedded).`,
      );
    }
    return vectors;
  }
}
