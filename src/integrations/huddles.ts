import { App } from '@slack/bolt';

/** Huddle/call integration — notify when agents need attention */
export function registerHuddles(app: App) {
  // Huddle status tracking (via conversations.info)
  app.action('huddle_notify', async ({ ack }) => {
    await ack();
  });
}

/** Check if a huddle is active in a channel */
export async function getHuddleStatus(client: any, channelId: string) {
  try {
    const info = await client.conversations.info({ channel: channelId });
    const properties = (info.channel as any)?.properties;
    return {
      channelId,
      huddleActive: properties?.huddle_state === 1,
    };
  } catch (err) {
    return { channelId, huddleActive: false, error: String(err) };
  }
}

/** Send a notification to a channel about agent needing attention */
export async function notifyHuddle(client: any, channelId: string, agentUri: string, reason: string) {
  try {
    await client.chat.postMessage({
      channel: channelId,
      text: `🔔 Agent needs attention`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `🔔 *Agent Notification*\n\`agent://${agentUri}\` needs attention:\n>${reason}`,
          },
        },
        {
          type: 'actions',
          elements: [
            {
              type: 'button',
              text: { type: 'plain_text', text: '👀 Acknowledge' },
              action_id: `huddle_ack_${Date.now()}`,
              style: 'primary',
            },
          ],
        },
      ],
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}
