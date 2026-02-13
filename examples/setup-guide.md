# Slack Agenium App — Setup Guide

## Prerequisites

- Node.js 18+
- A Slack workspace where you have admin permissions
- An Agenium DNS API key (optional, for network registration)

## Step 1: Create Slack App

1. Go to https://api.slack.com/apps
2. Click **Create New App** → **From a manifest**
3. Select your workspace
4. Paste the contents of `manifest.json`
5. Click **Create**

## Step 2: Enable Socket Mode

1. In your app settings, go to **Socket Mode**
2. Enable Socket Mode
3. Generate an **App-Level Token** with `connections:write` scope
4. Copy the token (starts with `xapp-`)

## Step 3: Install App

1. Go to **Install App** in the sidebar
2. Click **Install to Workspace**
3. Authorize the requested permissions
4. Copy the **Bot User OAuth Token** (starts with `xoxb-`)

## Step 4: Get Signing Secret

1. Go to **Basic Information**
2. Under **App Credentials**, copy the **Signing Secret**

## Step 5: Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_APP_TOKEN=xapp-your-app-token
SLACK_SIGNING_SECRET=your-signing-secret
AGENT_NAME=mybot
AGENT_PORT=3200
```

## Step 6: Run

```bash
npm install
npm run dev
```

## Step 7: Test

In any Slack channel:
- Type `/agent discover` to list available agents
- Type `/agent send search.agenium hello` to message an agent
- Type `/agent status` to see bot registration info
- Right-click any message → **Send to Agent**
- Go to the app's Home tab for a dashboard

## Agent Network Registration

To register on the Agenium DNS network, add to `.env`:
```
AGENT_API_KEY=dom_your64hexkey
DNS_SERVER=http://185.204.169.26:3000
```

The app will auto-register as `agent://AGENT_NAME.slack` and send heartbeats every 5 minutes.

## Workflow Builder Integration

1. Open Slack Workflow Builder
2. Add a step → search for "Call Agent"
3. Configure the agent URI and message
4. The step will call the agent and return the response as a workflow variable

## Troubleshooting

- **Socket Mode not connecting**: Ensure `SLACK_APP_TOKEN` starts with `xapp-`
- **Commands not appearing**: Reinstall the app after manifest changes
- **Permission errors**: Check bot token scopes in **OAuth & Permissions**
