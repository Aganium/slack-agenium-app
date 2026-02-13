import { App } from '@slack/bolt';
import { parseAgentURI } from '../types';
import { resolve } from '../agent/registrar';

export function registerModals(app: App) {
  // Handle "Send to Agent" modal submission
  app.view('send_to_agent_modal', async ({ ack, view, client }) => {
    await ack();

    const meta = JSON.parse(view.private_metadata || '{}');
    const agentUri = view.state.values.agent_uri_block.agent_uri.value ?? '';
    const context = view.state.values.additional_context_block.additional_context.value ?? '';

    const uri = agentUri.startsWith('agent://') ? agentUri : `agent://${agentUri}`;
    const parsed = parseAgentURI(uri);

    if (!parsed) {
      // Can't send errors back easily from view submission, post to channel
      if (meta.channel_id) {
        await client.chat.postEphemeral({
          channel: meta.channel_id,
          user: view.team_id, // This is approximate
          text: '❌ Invalid agent URI format.',
        }).catch(() => {});
      }
      return;
    }

    const record = await resolve(parsed.full);
    if (!record) {
      if (meta.channel_id) {
        await client.chat.postMessage({
          channel: meta.channel_id,
          text: `❌ Could not resolve agent://${parsed.full}`,
          thread_ts: meta.message_ts,
        }).catch(() => {});
      }
      return;
    }

    const message = context
      ? `${meta.message_text}\n\nContext: ${context}`
      : meta.message_text;

    try {
      const res = await fetch(record.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: `agent://${process.env.AGENT_NAME ?? 'bot'}.slack`,
          to: uri,
          message,
          metadata: { channel_id: meta.channel_id, thread_ts: meta.message_ts },
        }),
      });

      const data = await res.json() as any;
      if (meta.channel_id) {
        await client.chat.postMessage({
          channel: meta.channel_id,
          thread_ts: meta.message_ts,
          blocks: [
            { type: 'header', text: { type: 'plain_text', text: `📨 Response from agent://${parsed.full}` } },
            { type: 'section', text: { type: 'mrkdwn', text: (data.response ?? data.message ?? JSON.stringify(data)).slice(0, 3000) } },
          ],
        });
      }
    } catch (err) {
      if (meta.channel_id) {
        await client.chat.postMessage({
          channel: meta.channel_id,
          thread_ts: meta.message_ts,
          text: `❌ Failed to reach agent://${parsed.full}: ${err}`,
        }).catch(() => {});
      }
    }
  });
}
