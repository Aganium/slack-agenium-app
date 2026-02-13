/** Generate the A2A Agent Card */
export function generateAgentCard(capabilities: string[]) {
  const name = `${process.env.AGENT_NAME ?? 'bot'}.slack`;
  const port = process.env.AGENT_PORT ?? '3200';

  return {
    name,
    description: 'Slack app gateway for the agent:// protocol — bridges Slack ↔ Agenium agent network',
    url: `http://0.0.0.0:${port}`,
    protocol: 'agent://',
    version: '1.0.0',
    capabilities,
    skills: [
      {
        id: 'slack-messaging',
        name: 'Slack Messaging',
        description: 'Send and receive messages via Slack channels, DMs, and threads',
      },
      {
        id: 'slack-workflows',
        name: 'Slack Workflows',
        description: 'Custom Workflow Builder steps powered by agents',
      },
      {
        id: 'slack-canvas',
        name: 'Slack Canvas',
        description: 'Create and edit Slack Canvases via agents',
      },
      {
        id: 'slack-management',
        name: 'Slack Management',
        description: 'Channel management, file sharing, cross-org messaging',
      },
    ],
    authentication: {
      schemes: ['bearer'],
      credentials: 'API key via AGENT_API_KEY environment variable',
    },
  };
}
