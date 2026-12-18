'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createVotingApp } = require('../server');

async function startTestApp() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campus-vote-test-'));
  const app = createVotingApp({ dataDir, host: '127.0.0.1', port: 0, quiet: true });
  const { port } = await app.listen();
  const base = `http://127.0.0.1:${port}`;
  async function request(route, { method = 'GET', body, cookie } = {}) {
    const requestBody =
      body && body.votes && body.secondVotes === undefined
        ? { ...body, secondVotes: secondBallot(), secondWriteIns: body.secondWriteIns || [] }
        : body;
    const response = await fetch(`${base}${route}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: requestBody !== undefined ? JSON.stringify(requestBody) : undefined,
    });
    const type = response.headers.get('content-type') || '';
    const payload = type.includes('application/json')
      ? await response.json()
      : await response.text();
    return { response, status: response.status, payload };
  }
  return { app, dataDir, base, request };
}

function readPassword(dataDir) {
  const text = fs.readFileSync(path.join(dataDir, 'admin-password.txt'), 'utf8');
  return text.match(/：([A-Z0-9-]+)/)[1];
}

function ballot(overrides = {}) {
  return {
    c1: 'agree',
    c2: 'agree',
    c3: 'disagree',
    c4: 'disagree',
    c5: 'abstain',
    c6: 'disagree',
    c7: 'disagree',
    ...overrides,
  };
}

function secondBallot(overrides = {}) {
  const result = {};
  for (let index = 1; index <= 20; index += 1) {
    result[`p${index}`] = overrides[`p${index}`] || 'disagree';
  }
  return result;
}

test('完整投票流程、匿名保存与封存计票', async (t) => {
  const ctx = await startTestApp();
  t.after(async () => {
    await ctx.app.close();
    fs.rmSync(ctx.dataDir, { recursive: true, force: true });
  });

  const password = readPassword(ctx.dataDir);
  assert.match(password, /^[23456789A-HJ-NP-Z]{5}-[23456789A-HJ-NP-Z]{5}$/);

  const home = await ctx.request('/');
  assert.equal(home.status, 200);
  assert.match(home.response.headers.get('content-security-policy'), /default-src 'self'/);
  assert.match(home.payload, /请输入投票码/);
  assert.equal((await ctx.request('/admin')).status, 200);
  assert.equal((await ctx.request('/screen')).status, 200);
  assert.equal((await ctx.request('/assets/qrcode.min.js')).status, 200);
  assert.equal((await ctx.request('/../server.js')).status, 404);

  assert.equal((await ctx.request('/api/admin/state')).status, 401);
  const badLogin = await ctx.request('/api/admin/login', {
    method: 'POST',
    body: { password: 'WRONG-CODE' },
  });
  assert.equal(badLogin.status, 401);
  const login = await ctx.request('/api/admin/login', {
    method: 'POST',
    body: { password },
  });
  assert.equal(login.status, 200);
  const cookie = login.response.headers.get('set-cookie').split(';')[0];
  assert.match(cookie, /^vote_admin=[a-f0-9]{64}$/);

  const draft = await ctx.request('/api/admin/state', { cookie });
  assert.equal(draft.payload.status, 'draft');
  assert.equal(draft.payload.candidates.length, 7);
  assert.equal(draft.payload.maxApprovals, 5);
  assert.equal((await ctx.request('/api/admin/open', { method: 'POST', body: {}, cookie })).status, 409);

  const generated = await ctx.request('/api/admin/codes/generate', {
    method: 'POST',
    body: { count: 5 },
    cookie,
  });
  assert.equal(generated.status, 200);
  assert.equal(generated.payload.codes.length, 5);
  assert.equal(new Set(generated.payload.codes).size, 5);
  generated.payload.codes.forEach((code) => {
    assert.match(code, /^[23456789A-HJ-NP-Z]{5}-[23456789A-HJ-NP-Z]{5}$/);
  });

  const rawState = fs.readFileSync(path.join(ctx.dataDir, 'state.json'), 'utf8');
  for (const code of generated.payload.codes) {
    assert.equal(rawState.includes(code), false);
    assert.equal(rawState.includes(code.replace('-', '')), false);
  }

  const opened = await ctx.request('/api/admin/open', { method: 'POST', body: {}, cookie });
  assert.equal(opened.status, 200);
  assert.equal(opened.payload.status, 'open');
  assert.equal((await ctx.request('/api/vote/check', { method: 'POST', body: { code: '22222-22222' } })).status, 400);

  const codes = generated.payload.codes;
  const firstCheck = await ctx.request('/api/vote/check', {
    method: 'POST',
    body: { code: codes[0].toLowerCase() },
  });
  assert.equal(firstCheck.status, 200);
  assert.equal(firstCheck.payload.ballot.candidates[0].name, '力维俊');

  const firstSubmissionId = 'a'.repeat(32);
  const firstVote = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: codes[0],
      submissionId: firstSubmissionId,
      votes: ballot(),
      writeIns: ['张三'],
      secondVotes: secondBallot({ p1: 'agree', p3: 'agree', p11: 'agree' }),
      secondWriteIns: ['王五'],
    },
  });
  assert.equal(firstVote.status, 200);
  assert.equal(firstVote.payload.alreadyRecorded, undefined);
  assert.equal(firstCheck.payload.ballot.secondBallot.candidates.length, 20);

  const retry = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: codes[0],
      submissionId: firstSubmissionId,
      votes: ballot(),
      writeIns: ['张三'],
      secondVotes: secondBallot({ p1: 'agree', p3: 'agree', p11: 'agree' }),
      secondWriteIns: ['王五'],
    },
  });
  assert.equal(retry.status, 200);
  assert.equal(retry.payload.alreadyRecorded, true);

  const duplicate = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: codes[0],
      submissionId: 'b'.repeat(32),
      votes: ballot(),
      writeIns: [],
    },
  });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.payload.code, 'CODE_USED');

  const tooMany = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: codes[1],
      submissionId: 'b'.repeat(32),
      votes: ballot({ c1: 'agree', c2: 'agree', c3: 'agree', c4: 'agree', c5: 'agree', c6: 'agree' }),
      writeIns: [],
    },
  });
  assert.equal(tooMany.status, 400);
  assert.equal(tooMany.payload.code, 'TOO_MANY_APPROVALS');

  const officialAsWriteIn = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: codes[1],
      submissionId: 'b'.repeat(32),
      votes: ballot(),
      writeIns: ['力维俊'],
    },
  });
  assert.equal(officialAsWriteIn.status, 400);
  assert.equal(officialAsWriteIn.payload.code, 'INVALID_BALLOT');

  const secondGroupLimit = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: codes[1],
      submissionId: 'b'.repeat(32),
      votes: ballot(),
      writeIns: [],
      secondVotes: secondBallot({ p1: 'agree', p2: 'agree' }),
      secondWriteIns: [],
    },
  });
  assert.equal(secondGroupLimit.status, 400);
  assert.equal(secondGroupLimit.payload.code, 'GROUP_LIMIT');

  const secondVote = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: codes[1],
      submissionId: 'b'.repeat(32),
      votes: ballot(),
      writeIns: [],
      secondVotes: secondBallot({ p1: 'agree' }),
      secondWriteIns: [],
    },
  });
  assert.equal(secondVote.status, 200);

  const thirdVote = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: codes[2],
      submissionId: 'c'.repeat(32),
      votes: ballot({
        c1: 'disagree',
        c2: 'disagree',
        c3: 'disagree',
        c4: 'disagree',
        c5: 'disagree',
        c6: 'disagree',
        c7: 'disagree',
      }),
      writeIns: [],
    },
  });
  assert.equal(thirdVote.status, 200);

  const live = await ctx.request('/api/admin/state', { cookie });
  assert.equal(live.payload.submitted, 3);
  assert.equal(live.payload.validBallots, 3);
  assert.equal(live.payload.invalidBallots, 0);
  assert.equal(live.payload.usedCodes, 3);
  assert.equal(live.payload.results[0].agree, 2);
  assert.equal(live.payload.results[1].agree, 2);
  assert.deepEqual(live.payload.writeIns, [{ name: '张三', agree: 1 }]);
  assert.equal(live.payload.secondResults.length, 20);
  assert.equal(live.payload.secondResults[0].agree, 2);
  assert.equal(live.payload.secondResults[2].agree, 1);
  assert.equal(live.payload.secondResults[10].agree, 1);
  assert.deepEqual(live.payload.secondWriteIns, [{ name: '王五', agree: 1 }]);

  const openScreen = await ctx.request('/api/screen/state');
  assert.equal(openScreen.payload.status, 'open');
  assert.equal(openScreen.payload.submitted, 3);
  assert.equal('results' in openScreen.payload, false);
  assert.equal('secondResults' in openScreen.payload, false);

  const summary = await ctx.request('/api/admin/export/summary.csv', { cookie });
  assert.equal(summary.status, 200);
  assert.match(summary.payload, /力维俊/);
  assert.match(summary.payload, /张三/);
  assert.match(summary.payload, /常任代表/);
  assert.match(summary.payload, /王五/);
  const ballots = await ctx.request('/api/admin/export/ballots.csv', { cookie });
  assert.equal(ballots.status, 200);
  for (const code of codes) assert.equal(ballots.payload.includes(code), false);

  assert.equal((await ctx.request('/api/admin/close', { method: 'POST', body: {}, cookie })).status, 200);
  assert.equal((await ctx.request('/api/admin/close', { method: 'POST', body: {}, cookie })).status, 409);
  const closedScreen = await ctx.request('/api/screen/state');
  assert.equal(closedScreen.payload.status, 'closed');
  assert.equal(closedScreen.payload.results.length, 7);
  assert.equal(closedScreen.payload.writeIns[0].name, '张三');
  assert.equal(closedScreen.payload.secondResults.length, 20);
  assert.equal(closedScreen.payload.secondWriteIns[0].name, '王五');

  const afterClose = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: codes[3],
      submissionId: 'd'.repeat(32),
      votes: ballot(),
      writeIns: [],
    },
  });
  assert.equal(afterClose.status, 409);
  assert.equal(afterClose.payload.code, 'CLOSED');

  const stored = JSON.parse(fs.readFileSync(path.join(ctx.dataDir, 'state.json'), 'utf8'));
  assert.equal(stored.ballots.length, 3);
  for (const storedBallot of stored.ballots) {
    assert.deepEqual(
      Object.keys(storedBallot).sort(),
      ['id', 'submittedAt', 'votes', 'writeIns', 'secondVotes', 'secondWriteIns'].sort(),
    );
  }
  assert.equal(JSON.stringify(stored.ballots).includes(password), false);
  assert.equal(JSON.stringify(stored.ballots).includes('submissionHash'), false);
});

test('匿名选票数据可在服务重启后恢复', async (t) => {
  const first = await startTestApp();
  const password = readPassword(first.dataDir);
  const login = await first.request('/api/admin/login', { method: 'POST', body: { password } });
  const cookie = login.response.headers.get('set-cookie').split(';')[0];
  const generated = await first.request('/api/admin/codes/generate', {
    method: 'POST',
    body: { count: 1 },
    cookie,
  });
  await first.request('/api/admin/open', { method: 'POST', body: {}, cookie });
  const vote = await first.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: generated.payload.codes[0],
      submissionId: 'e'.repeat(32),
      votes: ballot(),
      writeIns: ['李四'],
      secondVotes: secondBallot({ p13: 'agree' }),
      secondWriteIns: ['赵六'],
    },
  });
  assert.equal(vote.status, 200);
  await first.app.close();

  const app2 = createVotingApp({ dataDir: first.dataDir, host: '127.0.0.1', port: 0, quiet: true });
  const { port } = await app2.listen();
  t.after(async () => {
    await app2.close();
    fs.rmSync(first.dataDir, { recursive: true, force: true });
  });
  const stateResponse = await fetch(`http://127.0.0.1:${port}/api/screen/state`);
  const state = await stateResponse.json();
  assert.equal(state.status, 'open');
  assert.equal(state.submitted, 1);
});

test('重置本场会备份旧数据、清空票码选票并进入下一轮', async (t) => {
  const ctx = await startTestApp();
  t.after(async () => {
    await ctx.app.close();
    fs.rmSync(ctx.dataDir, { recursive: true, force: true });
  });

  const password = readPassword(ctx.dataDir);
  const login = await ctx.request('/api/admin/login', { method: 'POST', body: { password } });
  const cookie = login.response.headers.get('set-cookie').split(';')[0];
  const generated = await ctx.request('/api/admin/codes/generate', {
    method: 'POST',
    body: { count: 3 },
    cookie,
  });
  const oldCodes = generated.payload.codes;
  await ctx.request('/api/admin/open', { method: 'POST', body: {}, cookie });
  const submitted = await ctx.request('/api/vote/submit', {
    method: 'POST',
    body: {
      code: oldCodes[0],
      submissionId: 'f'.repeat(32),
      votes: ballot(),
      writeIns: ['测试人'],
      secondVotes: secondBallot(),
      secondWriteIns: ['测试代表'],
    },
  });
  assert.equal(submitted.status, 200);

  const rejected = await ctx.request('/api/admin/reset', {
    method: 'POST',
    body: { confirm: 'yes' },
    cookie,
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.payload.code, 'CONFIRM_REQUIRED');
  assert.equal(ctx.app.getState().ballots.length, 1);

  const reset = await ctx.request('/api/admin/reset', {
    method: 'POST',
    body: { confirm: 'reset' },
    cookie,
  });
  assert.equal(reset.status, 200);
  assert.equal(reset.payload.status, 'draft');
  assert.equal(reset.payload.round, 2);
  assert.equal(reset.payload.totalCodes, 0);
  assert.equal(reset.payload.submitted, 0);
  assert.equal(reset.payload.validBallots, 0);
  assert.equal(reset.payload.candidates.length, 7);
  assert.equal(reset.payload.results[0].agree, 0);
  assert.deepEqual(reset.payload.resetInfo.previous, {
    round: 1,
    status: 'open',
    submitted: 1,
    totalCodes: 3,
    usedCodes: 1,
  });

  const archivedFile = path.join(ctx.dataDir, reset.payload.resetInfo.archiveFile);
  assert.equal(fs.existsSync(archivedFile), true);
  const archived = JSON.parse(fs.readFileSync(archivedFile, 'utf8'));
  assert.equal(archived.status, 'open');
  assert.equal(archived.round, 1);
  assert.equal(archived.ballots.length, 1);
  assert.equal(archived.ballots[0].writeIns[0], '测试人');
  assert.equal(archived.ballots[0].secondWriteIns[0], '测试代表');
  assert.equal(archived.codes.entries.length, 3);

  const stored = JSON.parse(fs.readFileSync(path.join(ctx.dataDir, 'state.json'), 'utf8'));
  assert.equal(stored.status, 'draft');
  assert.equal(stored.round, 2);
  assert.equal(stored.ballots.length, 0);
  assert.equal(stored.codes.entries.length, 0);

  const nextCodes = await ctx.request('/api/admin/codes/generate', {
    method: 'POST',
    body: { count: 2 },
    cookie,
  });
  await ctx.request('/api/admin/open', { method: 'POST', body: {}, cookie });
  const oldCodeAttempt = await ctx.request('/api/vote/check', {
    method: 'POST',
    body: { code: oldCodes[1] },
  });
  assert.equal(oldCodeAttempt.status, 400);
  assert.equal(oldCodeAttempt.payload.code, 'INVALID_CODE');
  const newCodeAttempt = await ctx.request('/api/vote/check', {
    method: 'POST',
    body: { code: nextCodes.payload.codes[0] },
  });
  assert.equal(newCodeAttempt.status, 200);
});
