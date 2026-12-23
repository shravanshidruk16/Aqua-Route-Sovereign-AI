export type GatewayPolicy = { sensitivity: string; localOnly: boolean; blockedProviders: string[] };

export function cloudPolicyAllows(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  return (p.sensitivity === 'PUBLIC' || p.sensitivity === 'INTERNAL') &&
    p.localOnly === false && Array.isArray(p.blockedProviders) &&
    p.blockedProviders.every(x => typeof x === 'string') &&
    !p.blockedProviders.some(x => x.toLowerCase() === 'groq');
}

export function highestSensitivity(a: string, b: string): string {
  const levels = ['PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'HIGHLY_SENSITIVE'];
  const first = levels.indexOf(a), second = levels.indexOf(b);
  if (first < 0 || second < 0) return 'HIGHLY_SENSITIVE';
  return levels[Math.max(first, second)];
}

export function validateChat(value: unknown, allowed: string[]): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Invalid request';
  const b = value as Record<string, unknown>;
  if (typeof b.model !== 'string' || !allowed.includes(b.model)) return 'Model is not approved';
  if (typeof b.stream !== 'boolean') return 'Stream must be a boolean';
  if (!Array.isArray(b.messages) || b.messages.length < 1 || b.messages.length > 64) return 'Invalid message count';
  let size = 0;
  for (const m of b.messages) {
    if (!m || typeof m !== 'object' || !['user','assistant','system'].includes(m.role) ||
        typeof m.content !== 'string' || !m.content.trim()) return 'Invalid message';
    size += m.content.length;
  }
  if (size > 24000) return 'Messages exceed the size limit';
  return null;
}

// Conservative process-local limiter. A shared gateway or reverse proxy is needed across replicas.
export class RequestLimiter {
  private minute = 0;
  private day = 0;
  private count = 0;
  private daily = 0;
  private clients = new Map<string, number>();
  take(client: string, now: number, perMinute: number, perDay: number): boolean {
    const minute = Math.floor(now / 60000), day = Math.floor(now / 86400000);
    if (minute !== this.minute) { this.minute = minute; this.count = 0; this.clients.clear(); }
    if (day !== this.day) { this.day = day; this.daily = 0; }
    if (this.count >= perMinute || this.daily >= perDay || (this.clients.get(client) || 0) >= perMinute) return false;
    this.count++; this.daily++; this.clients.set(client, (this.clients.get(client) || 0) + 1);
    return true;
  }
}
