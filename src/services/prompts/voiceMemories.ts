export function selectCallMemoryFacts(recalled: string[], alreadyKnown: string[]): string[] {
  const seen = new Set(alreadyKnown.map(fact => fact.trim().toLowerCase()));
  const facts: string[] = [];
  for (const result of recalled) {
    const fact = result.replace(/\s+/g, ' ').trim().slice(0, 200);
    const key = fact.toLowerCase();
    if (!fact || seen.has(key)) continue;
    seen.add(key);
    facts.push(fact);
    if (facts.length === 6) break;
  }
  return facts;
}
