const DNS_SERVER = process.env.DNS_SERVER || 'http://185.204.169.26:3000';

export interface RegistrationResult {
  success: boolean;
  domain?: string;
  error?: string;
}

export async function registerAgent(
  domain: string,
  endpoint: string,
  apiKey: string,
  description = 'Slack app gateway',
  capabilities?: string[]
): Promise<RegistrationResult> {
  try {
    const res = await fetch(`${DNS_SERVER}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        domain,
        endpoint,
        description,
        capabilities: capabilities ?? ['slack-gateway', 'messaging', 'slash-commands'],
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      return { success: false, error: `HTTP ${res.status}: ${body}` };
    }

    const data = await res.json() as Record<string, unknown>;
    return { success: true, domain: (data.domain as string) ?? domain };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

export async function heartbeat(domain: string, apiKey: string): Promise<boolean> {
  try {
    const res = await fetch(`${DNS_SERVER}/heartbeat/${encodeURIComponent(domain)}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Resolve an agent domain */
export async function resolve(domain: string) {
  try {
    const res = await fetch(`${DNS_SERVER}/resolve/${encodeURIComponent(domain)}`);
    if (!res.ok) return null;
    return await res.json() as { domain: string; endpoint: string; capabilities?: string[] };
  } catch {
    return null;
  }
}

/** List all registered agents */
export async function listAgents() {
  try {
    const res = await fetch(`${DNS_SERVER}/domains`);
    if (!res.ok) return [];
    const data = await res.json() as any;
    return Array.isArray(data) ? data : (data.domains ?? []);
  } catch {
    return [];
  }
}
