import 'dotenv/config';
import { App } from '@slack/bolt';
import { reportBug } from './lib/bug-reporter';
import { startAgentServer } from './agent/server';
import { registerAgent, heartbeat } from './agent/registrar';
import { registerCommands } from './slack/commands';
import { registerEvents } from './slack/events';
import { registerShortcuts } from './slack/shortcuts';
import { registerModals } from './slack/modals';
import { registerHome } from './slack/home';
import { loadIntegrations } from './integrations/loader';

const SLACK_BOT_TOKEN = process.env.SLACK_BOT_TOKEN;
const SLACK_APP_TOKEN = process.env.SLACK_APP_TOKEN;
const SLACK_SIGNING_SECRET = process.env.SLACK_SIGNING_SECRET;
const AGENT_API_KEY = process.env.AGENT_API_KEY;
const AGENT_NAME = process.env.AGENT_NAME ?? 'bot';
const AGENT_PORT = parseInt(process.env.AGENT_PORT ?? '3200', 10);

if (!SLACK_BOT_TOKEN || !SLACK_APP_TOKEN || !SLACK_SIGNING_SECRET) {
  console.error('Missing required Slack environment variables (SLACK_BOT_TOKEN, SLACK_APP_TOKEN, SLACK_SIGNING_SECRET)');
  process.exit(1);
}

const app = new App({
  token: SLACK_BOT_TOKEN,
  appToken: SLACK_APP_TOKEN,
  signingSecret: SLACK_SIGNING_SECRET,
  socketMode: true,
});

// Register all Slack handlers
registerCommands(app);
registerEvents(app);
registerShortcuts(app);
registerModals(app);
registerHome(app);

// Load integrations
const integrationCaps = loadIntegrations(app);
const allCapabilities = ['slack-gateway', 'messaging', 'slash-commands', ...integrationCaps];
console.log(`[slack] Loaded ${integrationCaps.length} integration capabilities`);

(async () => {
  await app.start();
  console.log(`[slack] ⚡ Bolt app is running in Socket Mode`);

  // Start agent HTTP server
  startAgentServer(app.client, AGENT_PORT, allCapabilities);

  // Register on Agenium DNS
  if (AGENT_API_KEY) {
    const domain = `${AGENT_NAME}.slack`;
    const endpoint = process.env.AGENT_ENDPOINT || `http://localhost:${AGENT_PORT}`;
    const result = await registerAgent(domain, endpoint, AGENT_API_KEY, 'Slack app gateway', allCapabilities);
    if (result.success) {
      console.log(`[dns] Registered as agent://${domain}`);
      const hbInterval = setInterval(() => heartbeat(domain, AGENT_API_KEY!), 5 * 60_000);
      process.on('SIGTERM', () => clearInterval(hbInterval));
      process.on('SIGINT', () => clearInterval(hbInterval));
    } else {
      console.error(`[dns] Registration failed: ${result.error}`);
      reportBug({ severity: 'high', errorType: 'dns', errorCode: 'DNS_REGISTER_FAIL', message: result.error || 'Registration failed', context: { domain } }, 'slack-agenium-app');
    }
  }
})();
