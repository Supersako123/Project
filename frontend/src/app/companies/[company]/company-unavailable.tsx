'use client';

export default function CompanyUnavailable({ retry }: { retry?: () => void }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-20">
      <div role="alert" className="rounded-2xl border border-zinc-200 p-8 dark:border-zinc-800">
        <h1 className="text-2xl font-semibold">This assistant is temporarily unavailable</h1>
        <p className="mt-3 leading-7 text-zinc-600 dark:text-zinc-400">
          We couldn’t load the company information or documents. Please try again in a moment.
        </p>
        <button onClick={() => retry ? retry() : window.location.reload()}
          className="mt-6 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800">
          Try again
        </button>
      </div>
    </main>
  );
}
