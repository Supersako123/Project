const MAX_CHUNK_CHARACTERS = 2400;
const MIN_TOPIC_CHUNK_CHARACTERS = 400;
// Starting heuristic, not a calibrated probability of a topic change.
const TOPIC_SIMILARITY_THRESHOLD = 0.75;

export function splitSentences(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  const sentences: string[] = [];
  const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });

  for (const { segment } of segmenter.segment(normalized)) {
    let remaining = segment.trim();
    // Oversized sentences are split before embedding.
    while (remaining.length > MAX_CHUNK_CHARACTERS) {
      const lastSpace = remaining.lastIndexOf(' ', MAX_CHUNK_CHARACTERS);
      const end = lastSpace > 0 ? lastSpace : MAX_CHUNK_CHARACTERS;
      sentences.push(remaining.slice(0, end));
      remaining = remaining.slice(end).trim();
    }
    if (remaining) sentences.push(remaining);
  }
  return sentences;
}

export function chunkText(
  sentences: string[],
  embeddings: number[][],
): string[] {
  if (sentences.length < 2) return sentences;
  if (sentences.length !== embeddings.length) {
    throw new Error(
      'Each sentence must have one embedding for semantic chunking.',
    );
  }
  const chunks: string[] = [];
  let current = sentences[0];
  for (let index = 1; index < sentences.length; index++) {
    // EmbeddingsService normalizes vectors, so their dot product is cosine similarity.
    const similarity = embeddings[index - 1].reduce(
      (sum, value, dimension) => sum + value * embeddings[index][dimension],
      0,
    );
    const topicChanged =
      similarity < TOPIC_SIMILARITY_THRESHOLD &&
      current.length >= MIN_TOPIC_CHUNK_CHARACTERS;
    const tooLarge =
      current.length + 1 + sentences[index].length > MAX_CHUNK_CHARACTERS;
    if (topicChanged || tooLarge) {
      chunks.push(current);
      current = sentences[index];
    } else {
      current += ` ${sentences[index]}`;
    }
  }
  chunks.push(current);
  return chunks;
}
