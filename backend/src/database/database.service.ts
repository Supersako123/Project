import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';

export type DocumentMatch = { filename: string; content: string };
export type Company = { id: string; slug: string; displayName: string };
export type Suggestion = { id: string; prompt: string };

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly pool: Pool;

  constructor(configService: ConfigService) {
    this.pool = new Pool({
      connectionString: configService.getOrThrow<string>('DATABASE_URL'),
      max: 2,
      connectionTimeoutMillis: 10000,
    });
  }

  async createDocument(
    companyId: string,
    filename: string,
    chunks: string[],
    embeddings: number[][],
  ): Promise<string | undefined> {
    if (chunks.length === 0 || chunks.length !== embeddings.length) {
      throw new Error('Each document chunk must have one embedding.');
    }
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query<{ id: string }>(
        `INSERT INTO documents (company_id, filename)
         VALUES ($1, $2)
         ON CONFLICT (company_id, filename)
         DO NOTHING
         RETURNING id`,
        [companyId, filename],
      );
      const documentId = result.rows[0]?.id;
      if (!documentId) {
        await client.query('ROLLBACK');
        return undefined;
      }
      for (let index = 0; index < chunks.length; index++) {
        await client.query(
          `INSERT INTO document_chunks (document_id, chunk_index, content, embedding)
           VALUES ($1, $2, $3, $4::extensions.vector)`,
          [documentId, index, chunks[index], JSON.stringify(embeddings[index])],
        );
      }
      await client.query('COMMIT');
      return documentId;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  async listDocuments(
    companyId: string,
  ): Promise<{ filename: string; content: string }[]> {
    const result = await this.pool.query<{ filename: string; content: string }>(
      `SELECT d.filename,
              string_agg(c.content, E'\\n\\n' ORDER BY c.chunk_index) AS content
       FROM documents d
       JOIN document_chunks c ON c.document_id = d.id
       WHERE d.company_id = $1
       GROUP BY d.id, d.filename
       ORDER BY d.filename`,
      [companyId],
    );
    return result.rows;
  }

  async findRelevantChunks(
    companyId: string,
    embedding: number[],
  ): Promise<DocumentMatch[]> {
    const result = await this.pool.query<DocumentMatch>(
      `SELECT d.filename, c.content
       FROM document_chunks c JOIN documents d ON d.id = c.document_id
       WHERE d.company_id = $1
       ORDER BY c.embedding OPERATOR(extensions.<=>) $2::extensions.vector
       LIMIT 5`,
      [companyId, JSON.stringify(embedding)],
    );
    return result.rows;
  }

  async findCompanyBySlug(slug: string): Promise<Company | undefined> {
    const result = await this.pool.query<Company>(
      'SELECT id, slug, display_name AS "displayName" FROM companies WHERE slug = $1',
      [slug],
    );
    return result.rows[0];
  }

  async findSuggestions(companyId: string): Promise<Suggestion[]> {
    const result = await this.pool.query<Suggestion>(
      'SELECT id, prompt FROM suggestions WHERE company_id = $1 ORDER BY created_at DESC, id DESC LIMIT 3',
      [companyId],
    );
    return result.rows;
  }

  async createCompany(
    slug: string,
    displayName: string,
  ): Promise<Company | undefined> {
    const result = await this.pool.query<Company>(
      `INSERT INTO companies (slug, display_name) VALUES ($1, $2)
       ON CONFLICT (slug) DO NOTHING
       RETURNING id, slug, display_name AS "displayName"`,
      [slug, displayName],
    );
    return result.rows[0];
  }
}
