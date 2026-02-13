import { App } from '@slack/bolt';

/** Slack Canvas API integration — agents can create/edit canvases */
export function registerCanvas(app: App) {
  // Note: Canvas API requires specific Slack plan features
  // These helpers wrap the Web API calls

  app.action('canvas_create', async ({ ack }) => {
    await ack();
  });
}

/** Create a new canvas in a channel */
export async function createCanvas(client: any, opts: {
  title: string;
  channelId: string;
  content: Array<{ type: 'markdown' | 'header'; text: string }>;
}) {
  // Slack Canvas API (canvases.create)
  try {
    const result = await client.apiCall('canvases.create', {
      title: opts.title,
      document_content: {
        type: 'markdown',
        markdown: opts.content.map(c => {
          if (c.type === 'header') return `# ${c.text}`;
          return c.text;
        }).join('\n\n'),
      },
    });
    return { canvas_id: result.canvas_id, ok: result.ok };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/** Edit an existing canvas */
export async function editCanvas(client: any, opts: {
  canvasId: string;
  changes: Array<{
    operation: 'insert_at_end' | 'insert_at_start' | 'replace';
    document_content: { type: 'markdown'; markdown: string };
    section_id?: string;
  }>;
}) {
  try {
    const result = await client.apiCall('canvases.edit', {
      canvas_id: opts.canvasId,
      changes: opts.changes,
    });
    return { ok: result.ok };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/** Share a canvas to a channel */
export async function shareCanvas(client: any, canvasId: string, channelId: string) {
  try {
    const result = await client.apiCall('canvases.sections.lookup', {
      canvas_id: canvasId,
    });
    // Post as a message with canvas attachment
    await client.chat.postMessage({
      channel: channelId,
      text: `📝 Canvas shared`,
      metadata: {
        event_type: 'canvas_shared',
        event_payload: { canvas_id: canvasId },
      },
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}
