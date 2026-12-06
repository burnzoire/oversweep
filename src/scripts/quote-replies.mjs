export const quoteKey = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

export function quoteTable(quotes) {
  const table = new Map();
  const add = (cue, response) => {
    const key = quoteKey(cue);
    if (table.has(key) && table.get(key) !== response) throw new Error(`Two quote replies for "${cue}"`);
    table.set(key, response);
  };
  for (const { line, reply, answer, cues = [], finish } of quotes) {
    const response = reply?.line ?? answer;
    if (!response) throw new Error(`Quote "${line}" has no reply or answer`);
    for (const cue of [line, ...cues]) add(cue, response);
    if (finish) add(finish.cue, finish.rest);
  }
  return Object.fromEntries(table);
}

// Only a whole message is matched, so a question that merely mentions a line is still searched.
export function quoteReply(table, message) {
  const key = quoteKey(message);
  return Object.hasOwn(table, key) ? table[key] : undefined;
}

let loading;
export async function loadQuoteReply(message, url) {
  loading ??= fetch(url, { signal: AbortSignal.timeout(5000) }).then((response) => {
    if (!response.ok) throw new Error("Quotes unavailable");
    return response.json();
  }).catch(() => {
    loading = undefined;
    return {};
  });
  return quoteReply(await loading, message);
}
