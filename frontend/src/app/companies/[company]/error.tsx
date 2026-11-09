'use client';

import CompanyUnavailable from './company-unavailable';

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return <CompanyUnavailable retry={retry} />;
}
