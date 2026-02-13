import { App } from '@slack/bolt';
import { listAgents } from '../agent/registrar';

export function registerHome(app: App) {
  app.event('app_home_opened', async ({ event, client }) => {
    if (event.tab !== 'home') return;

    const agents = await listAgents();
    const agentName = process.env.AGENT_NAME ?? 'bot';

    const agentBlocks = agents.slice(0, 15).map((a: any) => ({
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*\`agent://${a.domain}\`*${a.description ? `\n${a.description}` : ''}${a.capabilities?.length ? `\n_Capabilities: ${a.capabilities.slice(0, 5).join(', ')}_` : ''}`,
      },
      accessory: {
        type: 'button',
        text: { type: 'plain_text', text: 'Send Message' },
        action_id: `home_send_${a.domain}`,
        value: a.domain,
      },
    }));

    await client.views.publish({
      user_id: event.user,
      view: {
        type: 'home',
        blocks: [
          {
            type: 'header',
            text: { type: 'plain_text', text: '🤖 Agenium Agent Gateway' },
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `Connected as *agent://${agentName}.slack*\nThis app bridges your Slack workspace to the Agenium agent network.`,
            },
          },
          { type: 'divider' },
          {
            type: 'header',
            text: { type: 'plain_text', text: '📡 Quick Actions' },
          },
          {
            type: 'actions',
            elements: [
              {
                type: 'button',
                text: { type: 'plain_text', text: '🔍 Discover Agents' },
                action_id: 'home_discover',
                style: 'primary',
              },
              {
                type: 'button',
                text: { type: 'plain_text', text: '📊 View Status' },
                action_id: 'home_status',
              },
            ],
          },
          { type: 'divider' },
          {
            type: 'header',
            text: { type: 'plain_text', text: `🌐 Available Agents (${agents.length})` },
          },
          ...agentBlocks,
          ...(agents.length === 0 ? [{
            type: 'section' as const,
            text: { type: 'mrkdwn' as const, text: '_No agents currently registered on the network._' },
          }] : []),
          { type: 'divider' },
          {
            type: 'context',
            elements: [
              { type: 'mrkdwn', text: '💡 Use `/agent send <uri> <message>` in any channel, or right-click a message → "Send to Agent"' },
            ],
          },
        ],
      },
    });
  });

  // Handle home page button actions
  app.action('home_discover', async ({ ack, respond }) => {
    await ack();
  });

  app.action('home_status', async ({ ack }) => {
    await ack();
  });

  // Handle dynamic send buttons
  app.action(/^home_send_/, async ({ ack, action, client, body }) => {
    await ack();
    const domain = (action as any).value;

    await client.views.open({
      trigger_id: (body as any).trigger_id,
      view: {
        type: 'modal',
        callback_id: 'home_send_modal',
        private_metadata: domain,
        title: { type: 'plain_text', text: 'Send to Agent' },
        submit: { type: 'plain_text', text: 'Send' },
        close: { type: 'plain_text', text: 'Cancel' },
        blocks: [
          {
            type: 'section',
            text: { type: 'mrkdwn', text: `*Sending to:* \`agent://${domain}\`` },
          },
          {
            type: 'input',
            block_id: 'message_block',
            label: { type: 'plain_text', text: 'Message' },
            element: {
              type: 'plain_text_input',
              action_id: 'message_input',
              multiline: true,
              placeholder: { type: 'plain_text', text: 'Type your message...' },
            },
          },
          {
            type: 'input',
            block_id: 'channel_block',
            label: { type: 'plain_text', text: 'Response Channel' },
            element: {
              type: 'conversations_select',
              action_id: 'channel_select',
              default_to_current_conversation: true,
            },
          },
        ],
      },
    });
  });
}
