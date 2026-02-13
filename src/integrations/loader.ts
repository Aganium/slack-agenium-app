import { App } from '@slack/bolt';
import { registerWorkflows } from './workflows';
import { registerCanvas } from './canvas';
import { registerHuddles } from './huddles';
import { registerLists } from './lists';
import { registerChannels } from './channels';
import { registerFiles } from './files';
import { registerConnect } from './connect';

export interface SlackIntegration {
  name: string;
  capabilities: string[];
  register(app: App): void;
}

const integrationModules = [
  { register: registerWorkflows, name: 'workflows', capabilities: ['workflow-steps', 'workflow-builder'] },
  { register: registerCanvas, name: 'canvas', capabilities: ['canvas-create', 'canvas-edit', 'canvas-share'] },
  { register: registerHuddles, name: 'huddles', capabilities: ['huddle-notify', 'huddle-status'] },
  { register: registerLists, name: 'lists', capabilities: ['list-create', 'list-manage', 'list-query'] },
  { register: registerChannels, name: 'channels', capabilities: ['channel-create', 'channel-manage', 'channel-archive'] },
  { register: registerFiles, name: 'files', capabilities: ['file-upload', 'file-share', 'file-list'] },
  { register: registerConnect, name: 'connect', capabilities: ['slack-connect', 'cross-org-messaging'] },
];

export function loadIntegrations(app: App): string[] {
  const caps: string[] = [];
  for (const mod of integrationModules) {
    try {
      mod.register(app);
      caps.push(...mod.capabilities);
      console.log(`[integration] Loaded: ${mod.name}`);
    } catch (err) {
      console.error(`[integration] Failed to load ${mod.name}:`, err);
    }
  }
  return caps;
}
