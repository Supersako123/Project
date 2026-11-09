import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import ChatForm, { type CompanyDocument, type Suggestion } from './chat-form';
import CompanyUnavailable from './company-unavailable';

const backendBase = (process.env.BACKEND_URL || 'http://127.0.0.1:3000').replace(
  /\/$/,
  '',
);

async function loadDocuments(company: string): Promise<CompanyDocument[] | null> {
    const response = await fetch(
      `${backendBase}/companies/${encodeURIComponent(company)}/documents`,
      { cache: 'no-store' },
    ).catch(() => null);
    if (response?.status === 404) notFound();
    if (!response?.ok) return null;
    const payload: unknown = await response.json().catch(() => null);
    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('documents' in payload) ||
      !Array.isArray(payload.documents)
    ) {
      return null;
    }
    return payload.documents.flatMap((document) =>
      typeof document === 'object' &&
      document !== null &&
      'filename' in document &&
      typeof document.filename === 'string' &&
      'content' in document &&
      typeof document.content === 'string'
        ? [{ filename: document.filename, content: document.content }]
        : [],
    );
}

async function CompanyChat({ params }: { params: Promise<{ company: string }> }) {
  const { company } = await params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(company)) notFound();
  const response = await fetch(`${backendBase}/companies/${encodeURIComponent(company)}`, { cache: 'no-store' }).catch(() => null);
  if (response?.status === 404) notFound();
  if (!response?.ok) return <CompanyUnavailable />;
  const companyRecord: { slug: string; displayName: string; suggestions?: Suggestion[] | null } = await response.json();
  const suggestions = Array.isArray(companyRecord.suggestions) ? companyRecord.suggestions : [];
  const documents = await loadDocuments(company);
  if (documents === null) return <CompanyUnavailable />;
  return <ChatForm key={company} company={companyRecord.slug} displayName={companyRecord.displayName} documents={documents} suggestions={suggestions} />;
}

export default function Page({ params }: { params: Promise<{ company: string }> }) {
  return <Suspense fallback={<p className="p-8">Loading company…</p>}>
    <CompanyChat params={params} />
  </Suspense>;
}
