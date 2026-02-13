import { App } from '@slack/bolt';

/** File sharing/management integration */
export function registerFiles(app: App) {
  app.action('file_manage', async ({ ack }) => {
    await ack();
  });
}

export async function uploadFile(client: any, opts: {
  channelId: string;
  content?: string;
  filename: string;
  title?: string;
  filetype?: string;
  threadTs?: string;
}) {
  const result = await client.files.uploadV2({
    channel_id: opts.channelId,
    content: opts.content,
    filename: opts.filename,
    title: opts.title ?? opts.filename,
    filetype: opts.filetype,
    thread_ts: opts.threadTs,
  });
  return { ok: result.ok, file_id: result.file?.id };
}

export async function listFiles(client: any, opts?: {
  channelId?: string;
  userId?: string;
  types?: string;
  count?: number;
}) {
  const result = await client.files.list({
    channel: opts?.channelId,
    user: opts?.userId,
    types: opts?.types ?? 'all',
    count: opts?.count ?? 20,
  });
  return (result.files ?? []).map((f: any) => ({
    id: f.id, name: f.name, title: f.title,
    filetype: f.filetype, size: f.size,
    url: f.url_private, created: f.created,
  }));
}

export async function shareFile(client: any, fileId: string, channelId: string) {
  // Use chat.postMessage with file block
  await client.chat.postMessage({
    channel: channelId,
    text: 'Shared file',
    blocks: [
      { type: 'file', external_id: fileId, source: 'remote' },
    ],
  });
  return { shared: fileId, channel: channelId };
}

export async function deleteFile(client: any, fileId: string) {
  await client.files.delete({ file: fileId });
  return { deleted: fileId };
}
