import { App } from '@slack/bolt';

export function registerShortcuts(app: App) {
  // Message shortcut: "Send to Agent"
  app.shortcut('send_to_agent', async ({ shortcut, ack, client }) => {
    await ack();

    if (shortcut.type !== 'message_action') return;

    const messageText = (shortcut as any).message?.text ?? '';

    await client.views.open({
      trigger_id: shortcut.trigger_id,
      view: {
        type: 'modal',
        callback_id: 'send_to_agent_modal',
        private_metadata: JSON.stringify({
          channel_id: (shortcut as any).channel?.id,
          message_ts: (shortcut as any).message?.ts,
          message_text: messageText.slice(0, 500),
        }),
        title: { type: 'plain_text', text: 'Send to Agent' },
        submit: { type: 'plain_text', text: 'Send' },
        close: { type: 'plain_text', text: 'Cancel' },
        blocks: [
          {
            type: 'section',
            text: { type: 'mrkdwn', text: `*Message:*\n>${messageText.slice(0, 200)}` },
          },
          {
            type: 'input',
            block_id: 'agent_uri_block',
            label: { type: 'plain_text', text: 'Agent URI' },
            element: {
              type: 'plain_text_input',
              action_id: 'agent_uri',
              placeholder: { type: 'plain_text', text: 'e.g. search.agenium' },
            },
          },
          {
            type: 'input',
            block_id: 'additional_context_block',
            optional: true,
            label: { type: 'plain_text', text: 'Additional Context' },
            element: {
              type: 'plain_text_input',
              action_id: 'additional_context',
              multiline: true,
              placeholder: { type: 'plain_text', text: 'Any extra instructions for the agent...' },
            },
          },
        ],
      },
    });
  });
}
