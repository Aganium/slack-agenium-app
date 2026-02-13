import { App } from '@slack/bolt';

/** Slack Lists — agents manage structured data */
export function registerLists(app: App) {
  app.action('list_manage', async ({ ack }) => {
    await ack();
  });
}

// In-memory list store (use Slack's native Lists API when available)
const lists = new Map<string, {
  id: string;
  name: string;
  channelId: string;
  columns: string[];
  rows: Array<Record<string, string>>;
  createdAt: string;
}>();

let listCounter = 0;

export async function createList(client: any, opts: {
  name: string;
  channelId: string;
  columns: string[];
}) {
  const id = `list_${++listCounter}`;
  lists.set(id, {
    id,
    name: opts.name,
    channelId: opts.channelId,
    columns: opts.columns,
    rows: [],
    createdAt: new Date().toISOString(),
  });

  // Post list creation message
  await client.chat.postMessage({
    channel: opts.channelId,
    text: `📋 List "${opts.name}" created`,
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: `📋 ${opts.name}` } },
      { type: 'section', text: { type: 'mrkdwn', text: `Columns: ${opts.columns.map(c => `\`${c}\``).join(', ')}` } },
      { type: 'context', elements: [{ type: 'mrkdwn', text: `_List ID: ${id}_` }] },
    ],
  });
  return { id, name: opts.name };
}

export function addRow(listId: string, data: Record<string, string>) {
  const list = lists.get(listId);
  if (!list) throw new Error('List not found');
  list.rows.push(data);
  return { listId, rowIndex: list.rows.length - 1 };
}

export function getList(listId: string) {
  return lists.get(listId) ?? null;
}

export function queryList(listId: string, filter?: { column: string; value: string }) {
  const list = lists.get(listId);
  if (!list) return null;
  if (!filter) return list.rows;
  return list.rows.filter(r => r[filter.column]?.includes(filter.value));
}

export function deleteList(listId: string) {
  return lists.delete(listId);
}
