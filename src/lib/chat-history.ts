// Conversation helpers for re-asking an answer.

/**
 * The conversation up to and including the newest question, so the answer after
 * it can be regenerated. Null when there is no question to re-ask.
 */
export function withoutLastAnswer<T extends { role: string }>(messages: T[]): T[] | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i]!.role === "user") return messages.slice(0, i + 1);
  }
  return null;
}
