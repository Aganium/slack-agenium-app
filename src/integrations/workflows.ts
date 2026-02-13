import { App } from '@slack/bolt';
import { resolve } from '../agent/registrar';
import { parseAgentURI } from '../types';

/** Slack Workflow Builder custom steps that call agents */
export function registerWorkflows(app: App) {
  // Workflow step: "Call Agent"
  // Uses the newer Slack workflow steps (functions) API pattern
  app.action('agent_workflow_step', async ({ ack }) => {
    await ack();
  });

  // Handle workflow step execution
  app.event('workflow_step_execute' as any, async ({ event, client }: any) => {
    const { workflow_step } = event;
    const { inputs, workflow_step_execute_id } = workflow_step;

    const agentUri = inputs?.agent_uri?.value;
    const message = inputs?.message?.value;

    if (!agentUri || !message) {
      await client.workflows.stepFailed({
        workflow_step_execute_id,
        error: { message: 'Missing agent_uri or message input' },
      });
      return;
    }

    const parsed = parseAgentURI(agentUri.startsWith('agent://') ? agentUri : `agent://${agentUri}`);
    if (!parsed) {
      await client.workflows.stepFailed({
        workflow_step_execute_id,
        error: { message: 'Invalid agent URI' },
      });
      return;
    }

    const record = await resolve(parsed.full);
    if (!record) {
      await client.workflows.stepFailed({
        workflow_step_execute_id,
        error: { message: `Could not resolve agent://${parsed.full}` },
      });
      return;
    }

    try {
      const res = await fetch(record.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: `agent://${process.env.AGENT_NAME ?? 'bot'}.slack`,
          to: `agent://${parsed.full}`,
          message,
        }),
      });

      const data = await res.json() as any;
      await client.workflows.stepCompleted({
        workflow_step_execute_id,
        outputs: {
          agent_response: data.response ?? data.message ?? JSON.stringify(data),
          agent_uri: parsed.full,
          success: res.ok.toString(),
        },
      });
    } catch (err) {
      await client.workflows.stepFailed({
        workflow_step_execute_id,
        error: { message: `Agent call failed: ${err}` },
      });
    }
  });
}
