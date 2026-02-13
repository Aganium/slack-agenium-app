import { describe, it, expect, vi } from 'vitest';
import { parseAgentURI } from '../src/types';

describe('parseAgentURI', () => {
  it('parses valid agent URIs', () => {
    const result = parseAgentURI('agent://search.agenium');
    expect(result).toEqual({ name: 'search', domain: 'agenium', full: 'search.agenium' });
  });

  it('returns null for invalid URIs', () => {
    expect(parseAgentURI('not-a-uri')).toBeNull();
    expect(parseAgentURI('http://example.com')).toBeNull();
    expect(parseAgentURI('agent://')).toBeNull();
  });

  it('handles complex domain names', () => {
    const result = parseAgentURI('agent://mybot.discord');
    expect(result).toEqual({ name: 'mybot', domain: 'discord', full: 'mybot.discord' });
  });
});

describe('Slack command parsing', () => {
  it('parses /agent send subcommand', () => {
    const text = 'send search.agenium find AI papers';
    const args = text.trim().split(/\s+/);
    expect(args[0]).toBe('send');
    expect(args[1]).toBe('search.agenium');
    expect(args.slice(2).join(' ')).toBe('find AI papers');
  });

  it('parses /agent discover', () => {
    const args = 'discover'.trim().split(/\s+/);
    expect(args[0]).toBe('discover');
  });

  it('handles empty input', () => {
    const args = ''.trim().split(/\s+/);
    expect(args[0]).toBe('');
  });
});
