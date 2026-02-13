import { App } from '@slack/bolt';

export function registerEvents(app: App) {
  // Handle app mentions — forward to agent if configured
  app.event('app_mention', async ({ event, say }) => {
    const text = event.text.replace(/<@[^>]+>/g, '').trim();
    if (!text) {
      await say({ text: 'Hi! Use `/agent send <uri> <message>` to talk to an agent.', thread_ts: event.ts });
      return;
    }
    // Echo for now; in production, forward to a configured default agent
    await say({
      text: `Received: "${text}"\nUse \`/agent send <agent-uri> ${text}\` to forward to a specific agent.`,
      thread_ts: event.ts,
    });
  });

  // Log channel events
  app.event('channel_created', async ({ event }) => {
    console.log(`[events] Channel created: ${(event as any).channel?.name ?? event}`);
  });

  app.event('channel_archive', async ({ event }) => {
    console.log(`[events] Channel archived: ${(event as any).channel}`);
  });

  app.event('channel_unarchive', async ({ event }) => {
    console.log(`[events] Channel unarchived: ${(event as any).channel}`);
  });

  app.event('member_joined_channel', async ({ event }) => {
    console.log(`[events] User ${event.user} joined channel ${event.channel}`);
  });

  app.event('member_left_channel', async ({ event }) => {
    console.log(`[events] User ${event.user} left channel ${event.channel}`);
  });

  // Reaction tracking
  app.event('reaction_added', async ({ event }) => {
    console.log(`[events] Reaction added: ${event.reaction} by ${event.user}`);
  });

  app.event('reaction_removed', async ({ event }) => {
    console.log(`[events] Reaction removed: ${event.reaction} by ${event.user}`);
  });

  // DM messages
  app.event('message', async ({ event, say }) => {
    const msg = event as any;
    if (msg.channel_type !== 'im' || msg.bot_id || msg.subtype) return;
    await say({
      text: `I received your message. Use \`/agent send <uri> <message>\` to talk to a specific agent, or \`/agent discover\` to see available agents.`,
      thread_ts: msg.ts,
    });
  });
}
