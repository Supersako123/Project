# Internal AI Assistant

An AI assistant that helps employees find answers in company policies, procedures, and other documents without searching through lengthy files.

Using retrieval-augmented generation (RAG), it retrieves relevant passages from a company's document collection and provides concise answers with supporting quotes. Answers are grounded in those documents, giving employees a focused way to access company-specific information that a general-purpose chatbot may not have available.

Documents can be added or removed with admin access, allowing companies to tailor the assistant's knowledge to their specific needs.

## Tools

- **NestJS** handles backend routing, business logic, document ingestion, and AI requests.
- **Supabase** is used strictly for its PostgreSQL database and vector storage, chosen for its straightforward database deployment.
- **Next.js** provides the frontend and company-specific chat pages.
- **Google Gemini** generates embeddings and answers questions using retrieved document passages.

## Future plans

- **Redis** for rate limiting to control usage and protect API quotas.
- **RabbitMQ** to queue PDF ingestion jobs for background processing, so uploads don't need to wait for parsing and embedding to finish in a single HTTP request.
