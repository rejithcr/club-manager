export function parseIssueNumbers(text: string): number[] {
  const numbers = new Set<number>();
  for (const match of text.matchAll(/(?:Closes|Refs)\s+#(\d+)/gi)) numbers.add(Number(match[1]));
  return [...numbers];
}
