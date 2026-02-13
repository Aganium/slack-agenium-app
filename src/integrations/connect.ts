import { App } from '@slack/bolt';

/** Slack Connect — cross-organization agent messaging */
export function registerConnect(app: App) {
  app.action('connect_manage', async ({ ack }) => {
    await ack();
  });
}

/** Send a Slack Connect channel invitation */
export async function sendConnectInvite(client: any, opts: {
  channelId: string;
  emails: string[];
  isExternal?: boolean;
}) {
  try {
    const result = await client.conversations.inviteShared({
      channel: opts.channelId,
      emails: opts.emails,
      external_limited: opts.isExternal ?? false,
    });
    return { ok: result.ok, invite_id: result.invite_id };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/** List Slack Connect channels */
export async function listConnectChannels(client: any) {
  try {
    const result = await client.conversations.list({
      types: 'public_channel,private_channel',
      limit: 200,
    });
    const connectChannels = (result.channels ?? []).filter((c: any) => c.is_shared || c.is_ext_shared);
    return connectChannels.map((c: any) => ({
      id: c.id, name: c.name,
      isShared: c.is_shared, isExtShared: c.is_ext_shared,
      pendingShared: c.pending_shared?.length ?? 0,
    }));
  } catch (err) {
    return [];
  }
}

/** Post a cross-org agent message via Slack Connect */
export async function sendCrossOrgMessage(client: any, channelId: string, message: string, agentUri: string) {
  try {
    const result = await client.chat.postMessage({
      channel: channelId,
      text: message,
      blocks: [
        { type: 'header', text: { type: 'plain_text', text: `🌐 Cross-Org Agent Message` } },
        { type: 'section', text: { type: 'mrkdwn', text: message.slice(0, 3000) } },
        { type: 'context', elements: [{ type: 'mrkdwn', text: `_From agent://${agentUri} via Slack Connect_` }] },
      ],
    });
    return { ok: result.ok, ts: result.ts };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}
