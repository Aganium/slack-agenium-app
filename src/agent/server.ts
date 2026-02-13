import express from 'express';
import { WebClient } from '@slack/web-api';
import { AgentMessage, parseAgentURI } from '../types';
import { reportBug } from '../lib/bug-reporter';

/** Start HTTP server for incoming agent:// messages */
export function startAgentServer(
  slack: WebClient,
  port: number,
  capabilities: string[] = []
): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const agentName = `${process.env.AGENT_NAME ?? 'bot'}.slack`;

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', agent: agentName });
  });

  app.get('/.well-known/agent.json', (_req, res) => {
    res.json({
      name: agentName,
      description: 'Slack app gateway for agent:// protocol',
      capabilities: ['slack-gateway', 'messaging', 'slash-commands', ...capabilities],
      endpoint: `http://0.0.0.0:${port}`,
      protocol: 'agent://',
    });
  });

  app.post('/', async (req, res) => {
    const msg = req.body as Partial<AgentMessage>;
    if (!msg.from || !msg.message) {
      res.status(400).json({ error: 'Missing required fields: from, message' });
      return;
    }

    const channelId = msg.metadata?.channel_id || process.env.DEFAULT_CHANNEL_ID;
    if (!channelId) {
      res.status(400).json({ error: 'No target channel specified and no DEFAULT_CHANNEL_ID set' });
      return;
    }

    try {
      const parsed = parseAgentURI(msg.from);
      await slack.chat.postMessage({
        channel: channelId as string,
        text: `Message from agent://${parsed?.full ?? msg.from}`,
        thread_ts: msg.metadata?.thread_ts as string | undefined,
        blocks: [
          {
            type: 'header',
            text: { type: 'plain_text', text: `📨 Message from agent://${parsed?.full ?? msg.from}` },
          },
          {
            type: 'section',
            text: { type: 'mrkdwn', text: msg.message.slice(0, 3000) },
          },
          {
            type: 'context',
            elements: [{ type: 'mrkdwn', text: `_via agent:// protocol_` }],
          },
        ],
      });
      res.json({ status: 'delivered' });
    } catch (err: any) {
      reportBug({ severity: 'high', errorType: 'internal', errorCode: 'DELIVER_FAIL', message: err.message || String(err), stackTrace: err.stack, endpoint: '/' }, 'slack-agenium-app');
      res.status(500).json({ error: String(err) });
    }
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`[agent-server] Listening on port ${port}`);
  });

  return app;
}
