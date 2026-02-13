import { App } from '@slack/bolt';

/** Channel management integration */
export function registerChannels(app: App) {
  app.action('channel_manage', async ({ ack }) => {
    await ack();
  });
}

export async function createChannel(client: any, opts: {
  name: string;
  isPrivate?: boolean;
  description?: string;
}) {
  const result = await client.conversations.create({
    name: opts.name.toLowerCase().replace(/[^a-z0-9-_]/g, '-'),
    is_private: opts.isPrivate ?? false,
  });
  if (opts.description && result.channel?.id) {
    await client.conversations.setTopic({
      channel: result.channel.id,
      topic: opts.description,
    });
  }
  return { id: result.channel?.id, name: result.channel?.name };
}

export async function archiveChannel(client: any, channelId: string) {
  await client.conversations.archive({ channel: channelId });
  return { archived: channelId };
}

export async function unarchiveChannel(client: any, channelId: string) {
  await client.conversations.unarchive({ channel: channelId });
  return { unarchived: channelId };
}

export async function listChannels(client: any, opts?: { types?: string; limit?: number }) {
  const result = await client.conversations.list({
    types: opts?.types ?? 'public_channel,private_channel',
    limit: opts?.limit ?? 100,
  });
  return (result.channels ?? []).map((c: any) => ({
    id: c.id, name: c.name, topic: c.topic?.value,
    purpose: c.purpose?.value, memberCount: c.num_members,
    isArchived: c.is_archived, isPrivate: c.is_private,
  }));
}

export async function inviteToChannel(client: any, channelId: string, userIds: string[]) {
  await client.conversations.invite({
    channel: channelId,
    users: userIds.join(','),
  });
  return { channelId, invited: userIds };
}

export async function setChannelTopic(client: any, channelId: string, topic: string) {
  await client.conversations.setTopic({ channel: channelId, topic });
  return { channelId, topic };
}

export async function setChannelPurpose(client: any, channelId: string, purpose: string) {
  await client.conversations.setPurpose({ channel: channelId, purpose });
  return { channelId, purpose };
}
