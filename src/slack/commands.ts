import { App } from '@slack/bolt';
import { parseAgentURI } from '../types';
import { resolve, listAgents } from '../agent/registrar';

export function registerCommands(app: App) {
  app.command('/agent', async ({ command, ack, respond }) => {
    await ack();

    const args = command.text.trim().split(/\s+/);
    const subcommand = args[0]?.toLowerCase();

    switch (subcommand) {
      case 'send': {
        const targetUri = args[1];
        const message = args.slice(2).join(' ');
        if (!targetUri || !message) {
          await respond('Usage: `/agent send <agent-uri> <message>`\nExample: `/agent send search.agenium find AI papers`');
          return;
        }
        const uri = targetUri.startsWith('agent://') ? targetUri : `agent://${targetUri}`;
        const parsed = parseAgentURI(uri);
        if (!parsed) {
          await respond('❌ Invalid agent URI. Use format: `search.agenium`');
          return;
        }
        const record = await resolve(parsed.full);
        if (!record) {
          await respond(`❌ Could not resolve agent://${parsed.full}`);
          return;
        }
        try {
          const res = await fetch(record.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              from: `agent://${process.env.AGENT_NAME ?? 'bot'}.slack`,
              to: uri,
              message,
              metadata: { channel_id: command.channel_id, user_id: command.user_id },
            }),
          });
          if (!res.ok) {
            await respond(`❌ Agent responded with HTTP ${res.status}`);
            return;
          }
          const data = await res.json() as any;
          await respond({
            blocks: [
              { type: 'header', text: { type: 'plain_text', text: `📨 Response from agent://${parsed.full}` } },
              { type: 'section', text: { type: 'mrkdwn', text: (data.response ?? data.message ?? JSON.stringify(data)).slice(0, 3000) } },
            ],
          });
        } catch (err) {
          await respond(`❌ Failed to reach agent: ${err}`);
        }
        break;
      }

      case 'discover': {
        const agents = await listAgents();
        if (agents.length === 0) {
          await respond('No agents found on the network.');
          return;
        }
        const lines = agents.slice(0, 25).map((a: any) =>
          `• \`agent://${a.domain}\`${a.description ? ` — ${a.description}` : ''}`
        );
        await respond({
          blocks: [
            { type: 'header', text: { type: 'plain_text', text: '🌐 Agenium Agent Directory' } },
            { type: 'section', text: { type: 'mrkdwn', text: lines.join('\n') } },
            { type: 'context', elements: [{ type: 'mrkdwn', text: `_${agents.length} agent(s) registered_` }] },
          ],
        });
        break;
      }

      case 'status': {
        const name = process.env.AGENT_NAME ?? 'bot';
        const port = process.env.AGENT_PORT ?? '3200';
        await respond({
          blocks: [
            { type: 'header', text: { type: 'plain_text', text: '🤖 Bot Agent Status' } },
            { type: 'section', fields: [
              { type: 'mrkdwn', text: `*Agent URI:*\n\`agent://${name}.slack\`` },
              { type: 'mrkdwn', text: `*Endpoint:*\n\`http://0.0.0.0:${port}\`` },
            ]},
          ],
        });
        break;
      }

      default:
        await respond(
          '*Usage:*\n' +
          '• `/agent send <uri> <message>` — Send message to an agent\n' +
          '• `/agent discover` — List available agents\n' +
          '• `/agent status` — Show bot registration info'
        );
    }
  });
}
