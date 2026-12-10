export function metadata(event: string, fields: Record<string, unknown>): void {
  const safe = Object.fromEntries(Object.entries(fields).filter(([, value]) =>
    typeof value !== 'string' || !/(api[_ -]?key|authorization|bearer|secret|password)/i.test(value)
  ));
  console.log(JSON.stringify({ event, ...safe }));
}
