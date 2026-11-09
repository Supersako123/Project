'use client';

import { useRef, useState, type FormEvent } from 'react';

export type CompanyDocument = { filename: string; content: string };
export type Suggestion = { id: string; prompt: string };

type Answer = { answer: string };

export default function ChatForm({
  company,
  displayName,
  documents,
  suggestions = [],
}: {
  company: string;
  displayName: string;
  documents: CompanyDocument[];
  suggestions?: Suggestion[];
}) {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState<Answer | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const questionRef = useRef<HTMLTextAreaElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim() || pending) return;
    setPending(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch(`/api/companies/${encodeURIComponent(company)}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim() }),
        signal: AbortSignal.timeout(220000),
      });
      if (!response.ok) {
        const failure = await response.json().catch(() => null);
        throw new Error(typeof failure?.message === 'string' ? failure.message : 'Unable to answer right now. Please try again.');
      }
      const payload: unknown = await response.json();
      if (typeof payload !== 'object' || payload === null || !('answer' in payload) || typeof payload.answer !== 'string' || !payload.answer.trim()) {
        throw new Error('The assistant returned an empty or invalid answer. Please try again.');
      }
      setResult({ answer: payload.answer });
    } catch (error) {
      const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
      setError(timedOut ? 'The assistant took too long to respond. Please try again.' : error instanceof Error ? error.message : 'Could not reach the assistant. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return <main className="mx-auto w-full max-w-3xl px-6 py-12 sm:py-20">
    <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">Company knowledge assistant</p>
    <h1 className="mt-3 text-4xl font-semibold tracking-tight">{displayName}</h1>
    <p className="mt-4 text-base leading-7 text-zinc-600 dark:text-zinc-400">Ask a question and explore answers from this company’s available documents.</p>
    <p className="mt-2 text-sm text-zinc-500">Independent demo using public documents. Not affiliated with the company.</p>

    <form onSubmit={submit} className="mt-10 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
      {suggestions.length > 0 && (
        <fieldset className="mb-6" disabled={pending}>
          <legend className="text-sm font-medium">Try a question</legend>
          <p className="mt-1 text-xs text-zinc-500">Choose a suggestion, then edit or ask it below.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.id}
                type="button"
                aria-controls="question"
                aria-pressed={question === suggestion.prompt}
                onClick={() => {
                  setQuestion(suggestion.prompt);
                  setError('');
                  questionRef.current?.focus();
                }}
                className="max-w-full whitespace-normal break-words rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-left text-sm text-teal-900 transition-colors hover:border-teal-500 hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-teal-600 aria-pressed:bg-teal-100 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-100 dark:hover:bg-teal-900"
              >
                {suggestion.prompt}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <label htmlFor="question" className="block text-sm font-medium">Your question</label>
      <textarea ref={questionRef} id="question" value={question} onChange={(event) => setQuestion(event.target.value)}
        required maxLength={2000} rows={4} disabled={pending}
        placeholder="What would you like to know?"
        className="mt-3 w-full resize-y rounded-lg border border-zinc-300 bg-transparent p-3 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-zinc-700" />
      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="text-xs text-zinc-500">Each question is answered independently.</p>
        <button type="submit" disabled={pending || !question.trim()} className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">
          {pending ? 'Finding an answer…' : 'Ask question'}
        </button>
      </div>
    </form>
    {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    <div aria-live="polite" aria-busy={pending}>
      {pending && <div role="status" className="mt-8 flex gap-4 rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-50">
        <span
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 animate-spin rounded-full border-2 border-amber-300 border-t-amber-700 dark:border-amber-700 dark:border-t-amber-200"
        />
        <div>
          <p className="text-sm font-medium">Generating an answer…</p>
          <p className="mt-2 text-sm leading-6 text-amber-900/80 dark:text-amber-100/80">
            This demo uses Gemini’s free API tier, so responses may take longer than they would in a production application.
          </p>
        </div>
      </div>}
      {result && <section className="mt-8">
        <h2 className="text-lg font-semibold">Answer</h2>
        <p className="mt-3 whitespace-pre-wrap leading-7">{result.answer}</p>
      </section>}
    </div>

    <section className="mt-10 border-t border-zinc-200 pt-8 dark:border-zinc-800">
      <h2 className="text-lg font-semibold">Available documents</h2>
      <p className="mt-2 text-sm leading-6 text-zinc-500">
        PDFs currently loaded for this company assistant.
      </p>
      {documents.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500">No documents have been added yet.</p>
      ) : (
        <div className="mt-4 space-y-2">
          {documents.map((document) => (
            <details
              key={document.filename}
              className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <summary className="cursor-pointer text-sm font-medium">
                {document.filename}
              </summary>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {document.content}
              </p>
            </details>
          ))}
        </div>
      )}
    </section>
  </main>;
}
