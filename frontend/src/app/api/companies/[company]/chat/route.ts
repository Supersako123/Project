const backendBase = (process.env.BACKEND_URL || 'http://127.0.0.1:3000').replace(
  /\/$/,
  '',
);

export async function POST(
  request: Request,
  { params }: { params: Promise<{ company: string }> },
) {
  const { company } = await params;
  try {
  const response = await fetch(
    `${backendBase}/companies/${encodeURIComponent(company)}/chat`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await request.text(),
      signal: AbortSignal.timeout(210000),
      cache: 'no-store',
    },
  );
  return new Response(await response.text(), {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'application/json',
    },
  });
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return Response.json({
      message: timedOut
        ? 'The assistant took too long to respond. Please try again.'
        : 'Unable to reach the assistant. Please try again in a moment.',
    }, { status: timedOut ? 504 : 502 });
  }
}
