/** Parsed agent:// URI */
export interface AgentURI {
  name: string;
  domain: string;
  full: string;
}

/** DNS record from Agenium DNS */
export interface DNSRecord {
  domain: string;
  endpoint: string;
  owner?: string;
  capabilities?: string[];
  description?: string;
  created_at?: string;
}

/** Message sent between agents */
export interface AgentMessage {
  from: string;
  to: string;
  message: string;
  metadata?: {
    channel_id?: string;
    thread_ts?: string;
    user_id?: string;
    [key: string]: unknown;
  };
}

/** Registration request */
export interface RegistrationRequest {
  domain: string;
  endpoint: string;
  api_key: string;
  capabilities?: string[];
  description?: string;
}

/** Parse an agent:// URI */
export function parseAgentURI(uri: string): AgentURI | null {
  const match = uri.match(/^agent:\/\/([^.]+)\.([^/\s]+)/);
  if (!match) return null;
  return { name: match[1], domain: match[2], full: `${match[1]}.${match[2]}` };
}

/** Slack Block Kit types */
export interface BlockKitMessage {
  blocks: any[];
  text?: string;
  thread_ts?: string;
  channel?: string;
}

/** Integration capability descriptor */
export interface IntegrationCapability {
  name: string;
  description: string;
  methods: string[];
}
