#!/usr/bin/env node
/**
 * Seed an isolated DSH demo profile for the workspace-studio README demo.
 *
 *   DSH_HOME=/tmp/dsws-demo-home node scripts/demo/seed.mjs
 *
 * Everything is synthetic. Run this only against a throwaway DSH_HOME.
 */
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { zstdCompressSync } from 'node:zlib';

const home = process.env.DSH_HOME || '/tmp/dsws-demo-home';
const profile = process.env.DSH_PROFILE || 'demo';
const pluginDir = join(home, 'profiles', profile, 'plugin-data', 'dsh-workspace-studio');
const projects = `${realpathSync('/tmp')}/dsws-demo-projects`;

const workspaces = [
  ['11111111-1111-4111-8111-111111111111', 'acme-web', 'Apps'],
  ['22222222-2222-4222-8222-222222222222', 'acme-mobile', 'Apps'],
  ['33333333-3333-4333-8333-333333333333', 'design-system', 'Apps'],
  ['44444444-4444-4444-8444-444444444444', 'acme-api', 'Platform'],
  ['55555555-5555-4555-8555-555555555555', 'billing-service', 'Platform'],
  ['66666666-6666-4666-8666-666666666666', 'infra', 'Platform'],
  ['77777777-7777-4777-8777-777777777777', 'analytics', 'Growth'],
  ['88888888-8888-4888-8888-888888888888', 'docs-site', 'Growth'],
];

const sessionSpecs = [
  ['acme-web', 'Ship the pricing page', 'Add the pricing page and wire the CTA.', 'I started with the hero and the plan cards.'],
  ['acme-web', 'Ship the pricing page (2)', 'Tighten the pricing copy for launch.', 'I shortened the headline and the three plan blurbs.'],
  ['acme-web', 'Ship the pricing page (3)', 'QA the pricing page on mobile.', 'The cards stack cleanly; I fixed the CTA spacing.'],
  ['acme-web', 'Fix the checkout redirect', 'Why does checkout bounce back to the cart?', 'The return URL lost its query string; patched the redirect.'],
  ['acme-mobile', 'iPad layout pass', 'Make the tablet layout use the extra width.', 'I moved the detail pane beside the list at 900px.'],
  ['acme-mobile', 'Push notification copy', 'Rewrite the notification copy to be calmer.', 'New copy is shorter and names the workspace.'],
  ['design-system', 'Token audit', 'Find hard-coded colors in the new components.', 'I replaced 14 hex values with semantic tokens.'],
  ['design-system', 'Dark mode contrast', 'Check the sidebar contrast in dark mode.', 'The muted label failed AA; I raised it to 4.6:1.'],
  ['acme-api', 'Rate limit headers', 'Expose remaining quota in the response headers.', 'Added the headers and documented the reset field.'],
  ['acme-api', 'Retry idempotency', 'Make POST retries safe.', 'The idempotency key is now required and checked.'],
  ['billing-service', 'Invoice PDF alignment', 'Fix the invoice total alignment.', 'Right-aligned the totals and added the tax row.'],
  ['billing-service', 'Proration edge case', 'A mid-cycle upgrade double-charges.', 'The proration now credits the unused portion.'],
  ['infra', 'Staging deploy', 'Ship the new staging build.', 'Build 241 is live on staging; smoke tests pass.'],
  ['analytics', 'Weekly funnel report', 'Summarize the funnel for this week.', 'Activation is up 4 points; checkout is flat.'],
  ['docs-site', 'Rewrite the quickstart', 'Make the quickstart work from a clean profile.', 'I cut it to three commands and verified each one.'],
];

const sessionId = (index) => `session-00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`;
const at = Date.now() - 1000 * 60 * 60 * 6;

function sessionLog(id, cwd, title, userText, assistantText, index) {
  const base = at + index * 1000;
  const events = [
    { type: 'session', version: 4, id, createdAt: base, cwd, isSeeded: false, delegationDepth: 0, agentPreset: 'standard' },
    { type: 'permission/preset', seq: 0, time: base + 1, data: { preset: 'workspace-write' } },
    { type: 'sandbox/mode', seq: 1, time: base + 2, data: { mode: 'workspace-write' } },
    { type: 'approval/policy', seq: 2, time: base + 3, data: { policy: 'ask' } },
    { type: 'session/title', seq: 3, time: base + 4, data: { title, messageSeqs: [5] } },
    { type: 'turn/start', seq: 4, time: base + 5, data: { turn: 1 } },
    {
      type: 'user/message', seq: 5, time: base + 6,
      data: { content: [{ type: 'text', text: userText }], source: { kind: 'user' }, role: 'user', id: `user-${id}` },
    },
    {
      type: 'assistant/message', seq: 6, time: base + 7,
      data: {
        turn: 1, step: 1,
        message: {
          role: 'assistant',
          content: [{ type: 'text', text: assistantText }],
          source: { kind: 'model', provider: 'demo', model: 'demo' },
          id: `assistant-${id}`,
        },
      },
    },
    { type: 'turn/end', seq: 7, time: base + 8, data: { turn: 1 } },
  ];
  return events.map((event) => JSON.stringify(event)).join('\n') + '\n';
}

const sessions = sessionSpecs.map(([workspaceTitle, title, userText, assistantText], index) => {
  const workspace = workspaces.find(([, name]) => name === workspaceTitle);
  if (!workspace) throw new Error(`unknown workspace ${workspaceTitle}`);
  return {
    id: sessionId(index),
    workspaceId: workspace[0],
    workspaceTitle,
    title,
    userText,
    assistantText,
    cwd: join(projects, workspaceTitle),
  };
});

for (const [, title] of workspaces) mkdirSync(join(projects, title), { recursive: true });
for (const session of sessions) {
  const dir = `--${session.cwd.replace(/^\//, '').replaceAll('/', '-').replaceAll(' ', '~0020')}--`;
  const sessionDir = join(home, 'sessions', dir, session.id);
  mkdirSync(sessionDir, { recursive: true });
  writeFileSync(join(sessionDir, 'session.v4.jsonl.zstd'), zstdCompressSync(Buffer.from(
    sessionLog(session.id, session.cwd, session.title, session.userText, session.assistantText, sessions.indexOf(session)),
  )));
  writeFileSync(join(sessionDir, 'session.lock'), '');
}

const workspaceRows = {};
for (const [id, title] of workspaces) {
  workspaceRows[id] = {
    path: join(projects, title),
    title,
    sessionIds: sessions.filter((session) => session.workspaceId === id).map((session) => session.id),
    createdAt: new Date(at).toISOString(),
    updatedAt: new Date(at).toISOString(),
  };
}
mkdirSync(join(home, 'storages'), { recursive: true });
writeFileSync(join(home, 'storages', 'workspace.json'), `${JSON.stringify({
  unit: { name: 'workspace', version: 2 },
  global: {
    initialized: true,
    defaultWorkspaceId: workspaces[0][0],
    workspaceIds: workspaces.map(([id]) => id),
    archivedSessionIds: [],
    pinnedSessionIds: [],
  },
  tables: { workspaces: workspaceRows },
}, null, 2)}\n`);

const section = (id, name, icon, color, members) => ({
  id,
  name,
  icon,
  color,
  ids: members.map(([workspaceId]) => workspaceId),
});
const plan = {
  version: 1,
  sections: [
    section('apps', 'Apps', '🚀', '#4d6bfe', workspaces.slice(0, 3)),
    section('platform', 'Platform', '⚙️', '#2f9e6e', workspaces.slice(3, 6)),
    section('growth', 'Growth', '📈', '#c98a1b', workspaces.slice(6, 8)),
  ],
  collapsed: [],
  rules: [
    { id: 'rule-mobile', pattern: 'acme-mobile', sectionId: 'apps' },
    { id: 'rule-billing', pattern: 'billing', sectionId: 'platform' },
  ],
};
mkdirSync(pluginDir, { recursive: true });
writeFileSync(join(pluginDir, 'sections.json'), `${JSON.stringify(plan, null, 2)}\n`);

const flat = { version: 1, sections: [], collapsed: [], rules: [] };
const logEntry = {
  id: 'run-demo-1',
  at: new Date(at + 60_000).toISOString(),
  trigger: 'manual',
  status: 'applied',
  summary: 'Grouped 8 workspaces into Apps, Platform and Growth.',
  changes: [
    { kind: 'section-added', sectionId: 'apps', name: 'Apps' },
    { kind: 'section-added', sectionId: 'platform', name: 'Platform' },
    { kind: 'section-added', sectionId: 'growth', name: 'Growth' },
  ],
  provider: 'deepseek-account',
  model: 'deepseek-flash',
  durationMs: 2800,
  tokens: { inputTokens: 1460, outputTokens: 420 },
  before: flat,
  after: plan,
  undoneAt: null,
};
writeFileSync(join(pluginDir, 'organizer-log.json'), `${JSON.stringify({ version: 1, entries: [logEntry] }, null, 2)}\n`);
writeFileSync(join(pluginDir, 'organizer.json'), `${JSON.stringify({
  version: 1,
  enabled: false,
  intervalMinutes: 360,
  protectPinned: true,
  installedAt: new Date(at).toISOString(),
  lastRunAt: logEntry.at,
  lastStatus: 'applied',
  lastSummary: logEntry.summary,
  lastError: '',
  lastModel: 'deepseek-account/deepseek-flash',
  lastSignature: null,
}, null, 2)}\n`);

const branches = {};
for (const session of sessions) {
  const match = /^(.*) \((\d+)\)$/.exec(session.title);
  if (!match) continue;
  const parent = sessions.find((candidate) => candidate.workspaceId === session.workspaceId && candidate.title === match[1]);
  if (parent) branches[session.id] = parent.id;
}
writeFileSync(join(pluginDir, 'branches.json'), `${JSON.stringify(branches, null, 2)}\n`);

const manifest = {
  home,
  profile,
  workspaces: workspaces.map(([id, title]) => ({ id, title, path: join(projects, title) })),
  sessions: sessions.map(({ id, workspaceTitle, title }) => ({ id, workspaceTitle, title })),
  branches,
  plan,
  organizerLog: logEntry.id,
};
mkdirSync('/tmp/dsws-demo-shots', { recursive: true });
writeFileSync('/tmp/dsws-demo-fixture.json', `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify(manifest, null, 2));
