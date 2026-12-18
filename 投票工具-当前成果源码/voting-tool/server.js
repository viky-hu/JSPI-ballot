'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DEFAULT_DATA_DIR = path.join(ROOT, 'data');
const DEFAULT_PORT = 3000;

const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_LENGTH = 10;
const ALLOWED_CHOICES = new Set(['agree', 'disagree', 'abstain']);
const CHOICE_LABELS = {
  agree: '同意',
  disagree: '不同意',
  abstain: '弃权',
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const DEFAULT_ELECTION = {
  version: 1,
  title: '江苏警官学院第八次学生代表大会',
  subtitle: '学生会主席团及常任代表选举',
  ballotTitle: '学生会主席团成员选票',
  year: 2026,
  maxApprovals: 5,
  expectedVoters: 160,
  candidates: [
    { id: 'c1', name: '力维俊', note: '' },
    { id: 'c2', name: '仲如阳', note: '' },
    { id: 'c3', name: '吴文豪', note: '' },
    { id: 'c4', name: '姚弈飏', note: '' },
    { id: 'c5', name: '高欣瑞', note: '女' },
    { id: 'c6', name: '黄珺琪', note: '女' },
    { id: 'c7', name: '戴睿熙', note: '女' },
  ],
  rules: [
    '候选人7名，应选5名，可另选他人。',
    '对每位候选人选择“同意”“不同意”或“弃权”。',
    '含另选人在内，同意人数不得超过5名。',
    '无记名投票，提交后不可修改。',
  ],
  secondBallot: {
    id: 'permanent',
    title: '学代会常任代表选举',
    ballotTitle: '学代会常任代表选票',
    maxApprovals: 10,
    maxPerGroup: 1,
    groupLabel: '选举单位',
    rules: [
      '常任代表候选人20名，来自10个选举单位，应选10名。',
      '每个选举单位同意不超过1名，可另选他人。',
      '含另选人在内，同意人数不得超过10名。',
      '无记名投票，提交后不可修改。',
    ],
    candidates: [
      { id: 'p1', name: '杨宝懿', group: '公安管理学院' },
      { id: 'p2', name: '蒋议', group: '公安管理学院' },
      { id: 'p3', name: '杨郭涛', group: '治安学院' },
      { id: 'p4', name: '杨皓铭', group: '治安学院' },
      { id: 'p5', name: '王文绪', group: '侦查学院' },
      { id: 'p6', name: '叶殷杰', group: '侦查学院' },
      { id: 'p7', name: '朱乐妍', group: '刑事科学技术学院' },
      { id: 'p8', name: '陈俞舟', group: '刑事科学技术学院' },
      { id: 'p9', name: '陆煖瑶', group: '网络空间安全学院' },
      { id: 'p10', name: '陶俊杰', group: '网络空间安全学院' },
      { id: 'p11', name: '王祉玥', group: '法学院' },
      { id: 'p12', name: '付思晨', group: '法学院' },
      { id: 'p13', name: '汪子涵', group: '国际合作学院' },
      { id: 'p14', name: '郁轩', group: '国际合作学院' },
      { id: 'p15', name: '刘荪昊', group: '国家安全学院' },
      { id: 'p16', name: '陈忻然', group: '国家安全学院' },
      { id: 'p17', name: '丁嘉睿', group: '数智警务技术学院' },
      { id: 'p18', name: '张铭轩', group: '数智警务技术学院' },
      { id: 'p19', name: '张蓝天', group: '交通管理学院' },
      { id: 'p20', name: '夏圣豪', group: '交通管理学院' },
    ],
  },
};

class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

function isoNow() {
  return new Date().toISOString();
}

function createInitialState() {
  return {
    ...structuredClone(DEFAULT_ELECTION),
    status: 'draft',
    round: 1,
    createdAt: isoNow(),
    openedAt: null,
    closedAt: null,
    codes: {
      salt: crypto.randomBytes(16).toString('hex'),
      entries: [],
    },
    ballots: [],
  };
}

function normalizeCode(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function hashValue(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hashCode(code, salt) {
  return hashValue(`${salt}:code:${normalizeCode(code)}`);
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const left = Buffer.from(a, 'hex');
  const right = Buffer.from(b, 'hex');
  return left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
}

function normalizeName(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
}

function randomCode() {
  let result = '';
  for (let index = 0; index < CODE_LENGTH; index += 1) {
    result += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
  }
  return result;
}

function displayCode(code) {
  return `${code.slice(0, 5)}-${code.slice(5)}`;
}

function formatShanghaiTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function csvRow(values) {
  return `${values.map(csvCell).join(',')}\r\n`;
}

function parseCookies(req) {
  const result = {};
  const header = req.headers.cookie;
  if (!header) return result;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) result[key] = decodeURIComponent(value);
  }
  return result;
}

function clientIp(req) {
  return String(req.socket.remoteAddress || 'unknown').replace(/^::ffff:/, '');
}

function createFailureWindow(limit, windowMs) {
  const failures = new Map();
  function recent(key, now) {
    const list = failures.get(key) || [];
    const filtered = list.filter((time) => now - time < windowMs);
    if (filtered.length) failures.set(key, filtered);
    else failures.delete(key);
    return filtered;
  }
  return {
    blocked(key) {
      return recent(key, Date.now()).length >= limit;
    },
    fail(key) {
      const now = Date.now();
      const list = recent(key, now);
      list.push(now);
      failures.set(key, list);
    },
    clear(key) {
      failures.delete(key);
    },
  };
}

function readJsonBody(req, limit = 24 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new AppError(413, 'PAYLOAD_TOO_LARGE', '提交内容过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(new AppError(400, 'INVALID_JSON', '请求格式不正确'));
          return;
        }
        resolve(parsed);
      } catch {
        reject(new AppError(400, 'INVALID_JSON', '请求格式不正确'));
      }
    });
    req.on('error', () => reject(new AppError(400, 'REQUEST_ERROR', '请求读取失败')));
  });
}

function applySecurityHeaders(res) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(name, value);
  }
}

function sendJson(res, status, payload, extraHeaders = {}) {
  applySecurityHeaders(res);
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function sendError(res, error) {
  if (res.headersSent) {
    res.end();
    return;
  }
  if (error instanceof AppError) {
    sendJson(res, error.status, {
      ok: false,
      code: error.code,
      message: error.message,
    });
    return;
  }
  console.error('[服务器错误]', error);
  sendJson(res, 500, {
    ok: false,
    code: 'SERVER_ERROR',
    message: '服务器暂时无法处理，请稍后重试',
  });
}

function createVotingApp(options = {}) {
  const dataDir = options.dataDir || process.env.VOTE_DATA_DIR || DEFAULT_DATA_DIR;
  const host = options.host || process.env.HOST || '0.0.0.0';
  const requestedPort = options.port ?? Number(process.env.PORT || DEFAULT_PORT);
  const quiet = Boolean(options.quiet);
  const stateFile = path.join(dataDir, 'state.json');
  const stateBackupFile = path.join(dataDir, 'state.backup.json');
  const adminFile = path.join(dataDir, 'admin.json');
  const adminPasswordFile = path.join(dataDir, 'admin-password.txt');
  const archivesDir = path.join(dataDir, 'archives');

  fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });

  function writePrivateFile(file, text) {
    fs.writeFileSync(file, text, { encoding: 'utf8', mode: 0o600 });
  }

  function ensureAdmin() {
    if (fs.existsSync(adminFile)) {
      const parsed = JSON.parse(fs.readFileSync(adminFile, 'utf8'));
      if (!parsed.salt || !parsed.hash) throw new Error('管理员凭据文件损坏');
      return parsed;
    }
    let password = '';
    for (let index = 0; index < CODE_LENGTH; index += 1) {
      password += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const record = { salt, hash: hashPassword(password, salt), createdAt: isoNow() };
    writePrivateFile(adminFile, JSON.stringify(record, null, 2));
    writePrivateFile(
      adminPasswordFile,
      `管理员登录密码：${displayCode(password.slice(0, 10))}\r\n请勿将本文件发给无关人员；活动结束后可删除本文件。\r\n`,
    );
    return record;
  }

  let adminRecord = ensureAdmin();

  function saveState(nextState) {
    const temporaryFile = path.join(dataDir, `state.${process.pid}.${Date.now()}.tmp`);
    const text = JSON.stringify(nextState, null, 2);
    const fd = fs.openSync(temporaryFile, 'w', 0o600);
    try {
      fs.writeFileSync(fd, text, 'utf8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    if (fs.existsSync(stateFile)) {
      try {
        fs.copyFileSync(stateFile, stateBackupFile);
      } catch (error) {
        console.error('[备份提示] 无法更新状态备份：', error.message);
      }
    }
    fs.renameSync(temporaryFile, stateFile);
  }

  function loadState() {
    if (!fs.existsSync(stateFile)) {
      const fresh = createInitialState();
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.candidates) || !Array.isArray(parsed.ballots)) {
      throw new Error('投票数据文件格式不正确，请恢复 data/state.backup.json 或重新初始化。');
    }
    if (!Number.isInteger(parsed.round) || parsed.round < 1) parsed.round = 1;
    parsed.rules = structuredClone(DEFAULT_ELECTION.rules);
    parsed.subtitle = DEFAULT_ELECTION.subtitle;
    parsed.secondBallot = structuredClone(DEFAULT_ELECTION.secondBallot);
    return parsed;
  }

  let state = loadState();
  const adminSessions = new Map();
  const adminStreams = new Set();
  const screenStreams = new Set();
  const loginFailures = createFailureWindow(10, 15 * 60 * 1000);
  const codeFailures = createFailureWindow(25, 10 * 60 * 1000);
  const sessionLifetimeMs = 8 * 60 * 60 * 1000;

  function getAdminSession(req) {
    const token = parseCookies(req).vote_admin;
    if (!token) return null;
    const session = adminSessions.get(token);
    if (!session) return null;
    if (session.expiresAt <= Date.now()) {
      adminSessions.delete(token);
      return null;
    }
    return { token, ...session };
  }

  function requireAdmin(req) {
    const session = getAdminSession(req);
    if (!session) throw new AppError(401, 'UNAUTHORIZED', '管理员登录已失效，请重新登录');
    return session;
  }

  function computeTally(sourceState = state) {
    const results = sourceState.candidates.map((candidate) => ({
      id: candidate.id,
      name: candidate.name,
      note: candidate.note,
      agree: 0,
      disagree: 0,
      abstain: 0,
    }));
    const resultById = new Map(results.map((item) => [item.id, item]));
    const writeInMap = new Map();
    let validBallots = 0;
    let invalidBallots = 0;

    for (const ballot of sourceState.ballots) {
      const candidateIds = Object.keys(ballot.votes || {});
      let agrees = 0;
      let structurallyValid = candidateIds.length === sourceState.candidates.length;
      for (const candidate of sourceState.candidates) {
        const choice = ballot.votes?.[candidate.id];
        const target = resultById.get(candidate.id);
        if (!ALLOWED_CHOICES.has(choice) || !target) {
          structurallyValid = false;
          continue;
        }
        target[choice] += 1;
        if (choice === 'agree') agrees += 1;
      }
      const writeIns = Array.isArray(ballot.writeIns) ? ballot.writeIns : [];
      const names = new Set(writeIns.map(normalizeName).filter(Boolean));
      agrees += names.size;
      if (agrees > sourceState.maxApprovals || names.size !== writeIns.length) structurallyValid = false;
      if (structurallyValid) validBallots += 1;
      else invalidBallots += 1;
      for (const name of names) writeInMap.set(name, (writeInMap.get(name) || 0) + 1);
    }

    const submitted = sourceState.ballots.length;
    for (const item of results) {
      item.rate = validBallots ? Number(((item.agree / validBallots) * 100).toFixed(1)) : 0;
    }
    const writeIns = [...writeInMap.entries()]
      .map(([name, agree]) => ({ name, agree }))
      .sort((a, b) => b.agree - a.agree || a.name.localeCompare(b.name, 'zh-CN'));

    return { submitted, validBallots, invalidBallots, results, writeIns };
  }

  function computeSecondTally(sourceState = state) {
    const config = sourceState.secondBallot;
    const results = config.candidates.map((candidate) => ({
      id: candidate.id,
      name: candidate.name,
      group: candidate.group,
      agree: 0,
      disagree: 0,
      abstain: 0,
    }));
    const resultById = new Map(results.map((item) => [item.id, item]));
    const writeInMap = new Map();
    let submitted = 0;
    let validBallots = 0;
    let invalidBallots = 0;

    for (const ballot of sourceState.ballots) {
      if (!ballot.secondVotes || typeof ballot.secondVotes !== 'object') continue;
      submitted += 1;
      const candidateIds = Object.keys(ballot.secondVotes || {});
      let agrees = 0;
      let structurallyValid = candidateIds.length === config.candidates.length;
      const groupAgrees = new Map();
      for (const candidate of config.candidates) {
        const choice = ballot.secondVotes?.[candidate.id];
        const target = resultById.get(candidate.id);
        if (!ALLOWED_CHOICES.has(choice) || !target) {
          structurallyValid = false;
          continue;
        }
        target[choice] += 1;
        if (choice === 'agree') {
          agrees += 1;
          groupAgrees.set(candidate.group, (groupAgrees.get(candidate.group) || 0) + 1);
        }
      }
      for (const count of groupAgrees.values()) {
        if (count > config.maxPerGroup) structurallyValid = false;
      }
      const writeIns = Array.isArray(ballot.secondWriteIns) ? ballot.secondWriteIns : [];
      const names = new Set(writeIns.map(normalizeName).filter(Boolean));
      agrees += names.size;
      if (agrees > config.maxApprovals || names.size !== writeIns.length) structurallyValid = false;
      if (structurallyValid) validBallots += 1;
      else invalidBallots += 1;
      for (const name of names) writeInMap.set(name, (writeInMap.get(name) || 0) + 1);
    }

    for (const item of results) {
      item.rate = validBallots ? Number(((item.agree / validBallots) * 100).toFixed(1)) : 0;
    }
    const writeIns = [...writeInMap.entries()]
      .map(([name, agree]) => ({ name, agree }))
      .sort((a, b) => b.agree - a.agree || a.name.localeCompare(b.name, 'zh-CN'));
    return { submitted, validBallots, invalidBallots, results, writeIns };
  }

  function getPort() {
    const address = server.address();
    return address && typeof address === 'object' ? address.port : requestedPort;
  }

  function getVoteUrls() {
    const configured = String(process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
    if (configured) return [configured];
    const port = getPort();
    const urls = [];
    for (const entries of Object.values(os.networkInterfaces())) {
      for (const entry of entries || []) {
        if (entry.family === 'IPv4' && !entry.internal && !entry.address.startsWith('169.254.')) {
          urls.push(`http://${entry.address}:${port}`);
        }
      }
    }
    return [...new Set(urls)].length ? [...new Set(urls)] : [`http://localhost:${port}`];
  }

  function buildPublicState() {
    return {
      ok: true,
      title: state.title,
      subtitle: state.subtitle,
      ballotTitle: state.ballotTitle,
      secondBallotTitle: state.secondBallot.ballotTitle,
      year: state.year,
      status: state.status,
      round: state.round || 1,
      openedAt: state.openedAt,
      closedAt: state.closedAt,
      submitted: state.ballots.length,
      codeCount: state.codes.entries.length,
      expectedVoters: state.expectedVoters,
      voteUrls: getVoteUrls(),
      serverTime: isoNow(),
    };
  }

  function buildAdminState() {
    const tally = computeTally();
    const secondTally = computeSecondTally();
    const usedCodes = state.codes.entries.filter((entry) => entry.usedAt).length;
    const totalCodes = state.codes.entries.length;
    return {
      ok: true,
      title: state.title,
      subtitle: state.subtitle,
      ballotTitle: state.ballotTitle,
      year: state.year,
      status: state.status,
      round: state.round || 1,
      createdAt: state.createdAt,
      openedAt: state.openedAt,
      closedAt: state.closedAt,
      expectedVoters: state.expectedVoters,
      maxApprovals: state.maxApprovals,
      candidates: state.candidates,
      rules: state.rules,
      totalCodes,
      usedCodes,
      unusedCodes: totalCodes - usedCodes,
      submitted: tally.submitted,
      validBallots: tally.validBallots,
      invalidBallots: tally.invalidBallots,
      turnout: totalCodes ? Number(((state.ballots.length / totalCodes) * 100).toFixed(1)) : 0,
      results: tally.results,
      writeIns: tally.writeIns,
      secondBallot: state.secondBallot,
      secondSubmitted: secondTally.submitted,
      secondValidBallots: secondTally.validBallots,
      secondInvalidBallots: secondTally.invalidBallots,
      secondResults: secondTally.results,
      secondWriteIns: secondTally.writeIns,
      voteUrls: getVoteUrls(),
      updatedAt: isoNow(),
    };
  }

  function buildScreenState() {
    const publicState = buildPublicState();
    if (state.status !== 'closed') return publicState;
    const tally = computeTally();
    const secondTally = computeSecondTally();
    return {
      ...publicState,
      validBallots: tally.validBallots,
      invalidBallots: tally.invalidBallots,
      turnout: state.codes.entries.length
        ? Number(((state.ballots.length / state.codes.entries.length) * 100).toFixed(1))
        : 0,
      results: tally.results,
      writeIns: tally.writeIns,
      secondResults: secondTally.results,
      secondWriteIns: secondTally.writeIns,
      secondSubmitted: secondTally.submitted,
      secondValidBallots: secondTally.validBallots,
      secondInvalidBallots: secondTally.invalidBallots,
    };
  }

  function writeSse(res, eventName, payload) {
    if (res.destroyed || res.writableEnded) return;
    res.write(`event: ${eventName}\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  }

  function broadcast() {
    const adminPayload = buildAdminState();
    for (const res of adminStreams) writeSse(res, 'state', adminPayload);
    const screenPayload = buildScreenState();
    for (const res of screenStreams) writeSse(res, 'state', screenPayload);
  }

  function openSse(req, res, set, payloadBuilder) {
    applySecurityHeaders(res);
    req.socket.setTimeout(0);
    req.socket.setNoDelay(true);
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('retry: 2000\n\n');
    set.add(res);
    writeSse(res, 'state', payloadBuilder());
    const cleanup = () => set.delete(res);
    req.on('close', cleanup);
    res.on('error', cleanup);
  }

  function generateCodes(count) {
    if (state.status !== 'draft') {
      throw new AppError(409, 'INVALID_STATUS', '只能在进行投票前生成票码');
    }
    if (!Number.isInteger(count) || count < 1 || count > 1000) {
      throw new AppError(400, 'INVALID_COUNT', '票码数量应为 1 到 1000 的整数');
    }
    const next = structuredClone(state);
    const salt = crypto.randomBytes(16).toString('hex');
    const rawCodes = [];
    const hashes = new Set();
    while (rawCodes.length < count) {
      const raw = randomCode();
      const digest = hashCode(raw, salt);
      if (hashes.has(digest)) continue;
      hashes.add(digest);
      rawCodes.push(raw);
    }
    next.codes = {
      salt,
      entries: rawCodes.map((raw) => ({
        hash: hashCode(raw, salt),
        usedAt: null,
        submissionHash: null,
      })),
    };
    saveState(next);
    state = next;
    broadcast();
    return rawCodes.map(displayCode);
  }

  function validateBallot(body) {
    if (!body.votes || typeof body.votes !== 'object' || Array.isArray(body.votes)) {
      throw new AppError(400, 'INVALID_BALLOT', '选票内容不完整');
    }
    const unknown = Object.keys(body.votes).filter(
      (id) => !state.candidates.some((candidate) => candidate.id === id),
    );
    if (unknown.length) throw new AppError(400, 'INVALID_BALLOT', '选票中包含未知候选人');

    const votes = {};
    for (const candidate of state.candidates) {
      const choice = body.votes[candidate.id];
      if (!ALLOWED_CHOICES.has(choice)) {
        throw new AppError(400, 'INCOMPLETE_BALLOT', `请为候选人“${candidate.name}”选择一项`);
      }
      votes[candidate.id] = choice;
    }

    if (body.writeIns !== undefined && !Array.isArray(body.writeIns)) {
      throw new AppError(400, 'INVALID_BALLOT', '另选他人格式不正确');
    }
    const officialNames = new Set(state.candidates.map((candidate) => normalizeName(candidate.name)));
    const names = [];
    const seen = new Set();
    for (const raw of body.writeIns || []) {
      if (typeof raw !== 'string') throw new AppError(400, 'INVALID_BALLOT', '另选他人姓名格式不正确');
      const name = normalizeName(raw);
      const length = [...name].length;
      if (length < 1 || length > 20) {
        throw new AppError(400, 'INVALID_BALLOT', '另选他人姓名应为 1 至 20 个字符');
      }
      if (officialNames.has(name)) {
        throw new AppError(400, 'INVALID_BALLOT', `“${name}”已在正式候选人名单中，无需重复填写`);
      }
      if (seen.has(name)) {
        throw new AppError(400, 'INVALID_BALLOT', `另选他人中的“${name}”重复填写`);
      }
      seen.add(name);
      names.push(name);
    }

    const agreeCount =
      Object.values(votes).filter((choice) => choice === 'agree').length + names.length;
    if (agreeCount > state.maxApprovals) {
      throw new AppError(
        400,
        'TOO_MANY_APPROVALS',
        `包括另选人在内最多选择 ${state.maxApprovals} 名，请调整后再提交`,
      );
    }

    const secondConfig = state.secondBallot;
    if (
      !body.secondVotes ||
      typeof body.secondVotes !== 'object' ||
      Array.isArray(body.secondVotes)
    ) {
      throw new AppError(400, 'INCOMPLETE_BALLOT', '请填写学代会常任代表选票');
    }
    const unknownSecond = Object.keys(body.secondVotes).filter(
      (id) => !secondConfig.candidates.some((candidate) => candidate.id === id),
    );
    if (unknownSecond.length) {
      throw new AppError(400, 'INVALID_BALLOT', '常任代表选票中包含未知候选人');
    }
    const secondVotes = {};
    const secondGroupAgrees = new Map();
    for (const candidate of secondConfig.candidates) {
      const choice = body.secondVotes[candidate.id];
      if (!ALLOWED_CHOICES.has(choice)) {
        throw new AppError(
          400,
          'INCOMPLETE_BALLOT',
          `请为常任代表候选人“${candidate.name}”选择一项`,
        );
      }
      secondVotes[candidate.id] = choice;
      if (choice === 'agree') {
        secondGroupAgrees.set(candidate.group, (secondGroupAgrees.get(candidate.group) || 0) + 1);
      }
    }
    for (const [group, count] of secondGroupAgrees) {
      if (count > secondConfig.maxPerGroup) {
        throw new AppError(
          400,
          'GROUP_LIMIT',
          `“${group}”最多同意 ${secondConfig.maxPerGroup} 名`,
        );
      }
    }
    if (body.secondWriteIns !== undefined && !Array.isArray(body.secondWriteIns)) {
      throw new AppError(400, 'INVALID_BALLOT', '常任代表另选他人格式不正确');
    }
    const secondOfficialNames = new Set(
      secondConfig.candidates.map((candidate) => normalizeName(candidate.name)),
    );
    const secondNames = [];
    const secondSeen = new Set();
    for (const raw of body.secondWriteIns || []) {
      if (typeof raw !== 'string') {
        throw new AppError(400, 'INVALID_BALLOT', '常任代表另选他人姓名格式不正确');
      }
      const name = normalizeName(raw);
      const length = [...name].length;
      if (length < 1 || length > 20) {
        throw new AppError(400, 'INVALID_BALLOT', '另选他人姓名应为 1 至 20 个字符');
      }
      if (secondOfficialNames.has(name)) {
        throw new AppError(400, 'INVALID_BALLOT', `“${name}”已在常任代表候选人名单中`);
      }
      if (secondSeen.has(name)) {
        throw new AppError(400, 'INVALID_BALLOT', `另选他人中的“${name}”重复填写`);
      }
      secondSeen.add(name);
      secondNames.push(name);
    }
    const secondAgreeCount =
      Object.values(secondVotes).filter((choice) => choice === 'agree').length +
      secondNames.length;
    if (secondAgreeCount > secondConfig.maxApprovals) {
      throw new AppError(
        400,
        'TOO_MANY_APPROVALS',
        `常任代表选票含另选人在内最多选择 ${secondConfig.maxApprovals} 名`,
      );
    }
    return {
      votes,
      writeIns: names,
      agreeCount,
      secondVotes,
      secondWriteIns: secondNames,
      secondAgreeCount,
    };
  }

  function findCodeEntry(sourceState, code) {
    const digest = hashCode(code, sourceState.codes.salt);
    return sourceState.codes.entries.find((entry) => safeEqualHex(entry.hash, digest)) || null;
  }

  function checkVotingOpen() {
    if (state.status === 'draft') throw new AppError(409, 'NOT_OPEN', '投票尚未开始');
    if (state.status === 'closed') throw new AppError(409, 'CLOSED', '投票已经结束');
  }

  function buildSummaryCsv(sourceState) {
    const tally = computeTally(sourceState);
    const secondTally = computeSecondTally(sourceState);
    let csv = '\ufeff';
    csv += csvRow([`${sourceState.title}${sourceState.subtitle}`]);
    csv += csvRow(['状态', sourceState.status === 'closed' ? '已结束' : sourceState.status === 'open' ? '进行中' : '未开始']);
    csv += csvRow(['应到代表', sourceState.expectedVoters]);
    csv += csvRow(['生成票码', sourceState.codes.entries.length]);
    csv += csvRow(['已投票', tally.submitted]);
    csv += csvRow(['有效票', tally.validBallots]);
    csv += csvRow(['无效票', tally.invalidBallots]);
    csv += csvRow(['开始时间', formatShanghaiTime(sourceState.openedAt)]);
    csv += csvRow(['结束时间', formatShanghaiTime(sourceState.closedAt)]);
    csv += '\r\n';
    csv += csvRow(['候选人', '同意', '不同意', '弃权', '同意率(%)']);
    for (const item of tally.results) {
      csv += csvRow([item.name, item.agree, item.disagree, item.abstain, item.rate]);
    }
    csv += '\r\n';
    csv += csvRow(['另选他人', '同意票']);
    for (const item of tally.writeIns) csv += csvRow([item.name, item.agree]);
    csv += '\r\n';
    csv += csvRow([sourceState.secondBallot.title]);
    csv += csvRow(['已填常任代表选票', secondTally.submitted]);
    csv += csvRow(['有效票', secondTally.validBallots]);
    csv += csvRow(['无效票', secondTally.invalidBallots]);
    csv += '\r\n';
    csv += csvRow(['选举单位', '候选人', '同意', '不同意', '弃权', '同意率(%)']);
    for (const item of secondTally.results) {
      csv += csvRow([item.group, item.name, item.agree, item.disagree, item.abstain, item.rate]);
    }
    csv += '\r\n';
    csv += csvRow(['另选他人', '同意票']);
    for (const item of secondTally.writeIns) csv += csvRow([item.name, item.agree]);
    return csv;
  }

  function buildBallotsCsv(sourceState) {
    const headers = ['匿名序号', '提交时间'];
    for (const candidate of sourceState.candidates) headers.push(candidate.name);
    headers.push('另选他人');
    for (const candidate of sourceState.secondBallot.candidates) {
      headers.push(`常任代表-${candidate.name}`);
    }
    headers.push('常任代表-另选他人');
    let csv = '\ufeff' + csvRow(headers);
    sourceState.ballots.forEach((ballot, index) => {
      const row = [index + 1, formatShanghaiTime(ballot.submittedAt)];
      for (const candidate of sourceState.candidates) {
        row.push(CHOICE_LABELS[ballot.votes?.[candidate.id]] || '');
      }
      row.push((ballot.writeIns || []).join('、'));
      for (const candidate of sourceState.secondBallot.candidates) {
        row.push(CHOICE_LABELS[ballot.secondVotes?.[candidate.id]] || '');
      }
      row.push((ballot.secondWriteIns || []).join('、'));
      csv += csvRow(row);
    });
    return csv;
  }

  function sendDownload(res, filename, type, content) {
    applySecurityHeaders(res);
    const body = Buffer.from(content, 'utf8');
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': body.length,
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    });
    res.end(body);
  }

  async function handleApi(req, res, url) {
    const route = url.pathname;
    const method = req.method || 'GET';

    if (route === '/api/public' && method === 'GET') {
      sendJson(res, 200, buildPublicState());
      return;
    }

    if (route === '/api/screen/state' && method === 'GET') {
      sendJson(res, 200, buildScreenState());
      return;
    }

    if (route === '/api/screen/events' && method === 'GET') {
      openSse(req, res, screenStreams, buildScreenState);
      return;
    }

    if (route === '/api/vote/check' && method === 'POST') {
      checkVotingOpen();
      const ip = clientIp(req);
      if (codeFailures.blocked(ip)) {
        throw new AppError(429, 'TOO_MANY_ATTEMPTS', '尝试次数过多，请稍后再试或联系工作人员');
      }
      const body = await readJsonBody(req);
      const code = normalizeCode(body.code);
      const entry = code.length === CODE_LENGTH ? findCodeEntry(state, code) : null;
      if (!entry) {
        codeFailures.fail(ip);
        throw new AppError(400, 'INVALID_CODE', '投票码不正确，请核对后重新输入');
      }
      if (entry.usedAt) throw new AppError(409, 'CODE_USED', '该投票码已经提交过，不能重复使用');
      sendJson(res, 200, {
        ok: true,
        ballot: {
          title: state.title,
          subtitle: state.subtitle,
          ballotTitle: state.ballotTitle,
          year: state.year,
          candidates: state.candidates,
          maxApprovals: state.maxApprovals,
          rules: state.rules,
          secondBallot: state.secondBallot,
        },
      });
      return;
    }

    if (route === '/api/vote/submit' && method === 'POST') {
      checkVotingOpen();
      const ip = clientIp(req);
      if (codeFailures.blocked(ip)) {
        throw new AppError(429, 'TOO_MANY_ATTEMPTS', '尝试次数过多，请稍后再试或联系工作人员');
      }
      const body = await readJsonBody(req);
      const code = normalizeCode(body.code);
      const entry = code.length === CODE_LENGTH ? findCodeEntry(state, code) : null;
      if (!entry) {
        codeFailures.fail(ip);
        throw new AppError(400, 'INVALID_CODE', '投票码不正确，请返回核对');
      }
      if (typeof body.submissionId !== 'string' || !/^[a-f0-9]{32}$/i.test(body.submissionId)) {
        throw new AppError(400, 'INVALID_SUBMISSION', '提交标识不正确，请刷新页面后重试');
      }
      const submissionHash = hashValue(`${state.codes.salt}:submission:${body.submissionId.toLowerCase()}`);
      if (entry.usedAt) {
        if (safeEqualHex(entry.submissionHash, submissionHash)) {
          sendJson(res, 200, { ok: true, alreadyRecorded: true });
          return;
        }
        throw new AppError(409, 'CODE_USED', '该投票码已经提交过，不能重复使用');
      }
      const validated = validateBallot(body);
      const next = structuredClone(state);
      const nextEntry = findCodeEntry(next, code);
      if (!nextEntry || nextEntry.usedAt) {
        throw new AppError(409, 'CODE_USED', '该投票码已经提交过，不能重复使用');
      }
      const submittedAt = isoNow();
      nextEntry.usedAt = submittedAt;
      nextEntry.submissionHash = submissionHash;
      next.ballots.push({
        id: crypto.randomUUID(),
        submittedAt,
        votes: validated.votes,
        writeIns: validated.writeIns,
        secondVotes: validated.secondVotes,
        secondWriteIns: validated.secondWriteIns,
      });
      saveState(next);
      state = next;
      broadcast();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (route === '/api/admin/login' && method === 'POST') {
      const ip = clientIp(req);
      if (loginFailures.blocked(ip)) {
        throw new AppError(429, 'TOO_MANY_LOGIN_ATTEMPTS', '密码尝试次数过多，请 15 分钟后再试');
      }
      const body = await readJsonBody(req);
      const password = normalizeCode(typeof body.password === 'string' ? body.password : '');
      const candidateHash = hashPassword(password, adminRecord.salt);
      if (!password || !safeEqualHex(candidateHash, adminRecord.hash)) {
        loginFailures.fail(ip);
        throw new AppError(401, 'INVALID_PASSWORD', '管理员密码不正确');
      }
      loginFailures.clear(ip);
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = Date.now() + sessionLifetimeMs;
      adminSessions.set(token, { expiresAt });
      const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
      sendJson(
        res,
        200,
        { ok: true, expiresAt: new Date(expiresAt).toISOString() },
        {
          'Set-Cookie': `vote_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionLifetimeMs / 1000}${secure}`,
        },
      );
      return;
    }

    if (route === '/api/admin/logout' && method === 'POST') {
      const session = getAdminSession(req);
      if (session) adminSessions.delete(session.token);
      sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': 'vote_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0' },
      );
      return;
    }

    if (route === '/api/admin/session' && method === 'GET') {
      sendJson(res, 200, { ok: true, authenticated: Boolean(getAdminSession(req)) });
      return;
    }

    if (route === '/api/admin/state' && method === 'GET') {
      requireAdmin(req);
      sendJson(res, 200, buildAdminState());
      return;
    }

    if (route === '/api/admin/events' && method === 'GET') {
      const session = requireAdmin(req);
      openSse(req, res, adminStreams, buildAdminState);
      const timer = setTimeout(() => {
        res.end();
        adminStreams.delete(res);
      }, Math.max(0, session.expiresAt - Date.now()));
      timer.unref();
      res.on('close', () => clearTimeout(timer));
      return;
    }

    if (route.startsWith('/api/admin/')) {
      requireAdmin(req);

      if (route === '/api/admin/codes/generate' && method === 'POST') {
        const body = await readJsonBody(req);
        const count = Number(body.count);
        const codes = generateCodes(count);
        sendJson(res, 200, { ok: true, count: codes.length, codes });
        return;
      }

      if (route === '/api/admin/open' && method === 'POST') {
        if (state.status !== 'draft') throw new AppError(409, 'INVALID_STATUS', '当前状态不能开始投票');
        if (state.codes.entries.length === 0) {
          throw new AppError(409, 'NO_CODES', '请先生成并打印投票码');
        }
        const next = structuredClone(state);
        next.status = 'open';
        next.openedAt = isoNow();
        saveState(next);
        state = next;
        broadcast();
        sendJson(res, 200, buildAdminState());
        return;
      }

      if (route === '/api/admin/close' && method === 'POST') {
        if (state.status !== 'open') throw new AppError(409, 'INVALID_STATUS', '当前没有正在进行的投票');
        const next = structuredClone(state);
        next.status = 'closed';
        next.closedAt = isoNow();
        saveState(next);
        state = next;
        broadcast();
        sendJson(res, 200, buildAdminState());
        return;
      }

      if (route === '/api/admin/reset' && method === 'POST') {
        const body = await readJsonBody(req);
        if (String(body.confirm || '').trim().toUpperCase() !== 'RESET') {
          throw new AppError(400, 'CONFIRM_REQUIRED', '请输入 RESET 确认重置本场');
        }
        if (
          state.status === 'draft' &&
          state.ballots.length === 0 &&
          state.codes.entries.length === 0
        ) {
          throw new AppError(409, 'ALREADY_FRESH', '当前已经是全新的准备状态，无需重置');
        }

        const currentRound = state.round || 1;
        const archiveTime = isoNow();
        const archiveName = `round-${currentRound}-${archiveTime.replace(/[:.]/g, '-')}-${state.status}.json`;
        fs.mkdirSync(archivesDir, { recursive: true, mode: 0o700 });
        writePrivateFile(
          path.join(archivesDir, archiveName),
          JSON.stringify(state, null, 2),
        );

        const resetInfo = {
          archiveFile: `archives/${archiveName}`,
          archivedAt: archiveTime,
          previous: {
            round: currentRound,
            status: state.status,
            submitted: state.ballots.length,
            totalCodes: state.codes.entries.length,
            usedCodes: state.codes.entries.filter((entry) => entry.usedAt).length,
          },
        };
        const next = structuredClone(state);
        next.round = currentRound + 1;
        next.status = 'draft';
        next.openedAt = null;
        next.closedAt = null;
        next.codes = {
          salt: crypto.randomBytes(16).toString('hex'),
          entries: [],
        };
        next.ballots = [];
        saveState(next);
        state = next;
        broadcast();
        sendJson(res, 200, { ...buildAdminState(), resetInfo });
        return;
      }

      if (route === '/api/admin/export/summary.csv' && method === 'GET') {
        sendDownload(
          res,
          'voting-summary.csv',
          'text/csv; charset=utf-8',
          buildSummaryCsv(state),
        );
        return;
      }

      if (route === '/api/admin/export/ballots.csv' && method === 'GET') {
        sendDownload(
          res,
          'anonymous-ballots.csv',
          'text/csv; charset=utf-8',
          buildBallotsCsv(state),
        );
        return;
      }
    }

    throw new AppError(404, 'NOT_FOUND', '接口不存在');
  }

  function serveStatic(req, res, url) {
    if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
      throw new AppError(405, 'METHOD_NOT_ALLOWED', '请求方法不支持');
    }
    let relativePath;
    if (url.pathname === '/') relativePath = 'index.html';
    else if (url.pathname === '/screen' || url.pathname === '/screen/') relativePath = 'screen.html';
    else if (url.pathname === '/admin' || url.pathname === '/admin/') relativePath = 'admin.html';
    else {
      try {
        relativePath = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
      } catch {
        throw new AppError(400, 'BAD_PATH', '访问地址不正确');
      }
    }
    const filePath = path.resolve(PUBLIC_DIR, relativePath);
    const publicPrefix = `${path.resolve(PUBLIC_DIR)}${path.sep}`;
    if (!filePath.startsWith(publicPrefix)) throw new AppError(403, 'FORBIDDEN', '禁止访问');
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      throw new AppError(404, 'NOT_FOUND', '页面不存在');
    }
    const stat = fs.statSync(filePath);
    const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    applySecurityHeaders(res);
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  }

  const server = http.createServer((req, res) => {
    (async () => {
      let url;
      try {
        url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      } catch {
        throw new AppError(400, 'BAD_URL', '访问地址不正确');
      }
      if (url.pathname.startsWith('/api/')) {
        if (req.method === 'POST') {
          const origin = req.headers.origin;
          if (origin) {
            let originHost = '';
            try {
              originHost = new URL(origin).host;
            } catch {
              throw new AppError(403, 'BAD_ORIGIN', '请求来源不正确');
            }
            if (originHost !== req.headers.host) {
              throw new AppError(403, 'BAD_ORIGIN', '请求来源不正确');
            }
          }
        }
        await handleApi(req, res, url);
      } else {
        serveStatic(req, res, url);
      }
    })().catch((error) => sendError(res, error));
  });

  const heartbeat = setInterval(() => {
    for (const res of [...adminStreams, ...screenStreams]) {
      if (!res.destroyed) res.write(': keep-alive\n\n');
    }
    const now = Date.now();
    for (const [token, session] of adminSessions) {
      if (session.expiresAt <= now) adminSessions.delete(token);
    }
  }, 15_000);
  heartbeat.unref();

  function listen() {
    return new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(requestedPort, host, () => {
        server.removeListener('error', reject);
        resolve({ port: getPort(), urls: getVoteUrls() });
      });
    });
  }

  function close() {
    clearInterval(heartbeat);
    for (const res of [...adminStreams, ...screenStreams]) {
      try {
        res.end();
      } catch {
        // 连接已关闭时忽略。
      }
    }
    adminStreams.clear();
    screenStreams.clear();
    return new Promise((resolve) => {
      server.close(() => resolve());
      if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
    });
  }

  function resetAdminPassword() {
    let password = '';
    for (let index = 0; index < CODE_LENGTH; index += 1) {
      password += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
    }
    const salt = crypto.randomBytes(16).toString('hex');
    adminRecord = { salt, hash: hashPassword(password, salt), createdAt: isoNow() };
    writePrivateFile(adminFile, JSON.stringify(adminRecord, null, 2));
    writePrivateFile(
      adminPasswordFile,
      `管理员登录密码：${displayCode(password.slice(0, 10))}\r\n请勿将本文件发给无关人员；活动结束后可删除本文件。\r\n`,
    );
    adminSessions.clear();
    return `${displayCode(password.slice(0, 10))}`;
  }

  return {
    server,
    dataDir,
    adminPasswordFile,
    listen,
    close,
    resetAdminPassword,
    getState: () => state,
    getVoteUrls,
    quiet,
  };
}

function printStartup(app, port, urls) {
  const mainUrl = urls[0];
  console.log('');
  console.log('============================================================');
  console.log('  江苏警官学院学生会主席团选举 · 局域网投票工具');
  console.log('============================================================');
  console.log('');
  console.log(`  代表投票入口：${mainUrl}/`);
  console.log(`  大屏展示页面：${mainUrl}/screen`);
  console.log(`  管理后台地址：${mainUrl}/admin`);
  if (urls.length > 1) {
    console.log('');
    console.log('  电脑检测到多个网络地址，其他候选地址：');
    for (const url of urls.slice(1)) console.log(`  - ${url}/`);
  }
  console.log('');
  console.log(`  本机管理后台：http://localhost:${port}/admin`);
  console.log(`  管理员密码文件：${app.adminPasswordFile}`);
  console.log('  密码文件仅供管理员查看，请勿投到大屏。');
  console.log('');
  console.log('  使用期间请保持本窗口开启、电脑接通电源并关闭自动睡眠。');
  console.log('  按 Ctrl+C 可停止服务。');
  console.log('============================================================');
  console.log('');
}

async function main() {
  if (process.argv.includes('--reset-admin-password')) {
    const app = createVotingApp({ quiet: true });
    const password = app.resetAdminPassword();
    console.log('');
    console.log('管理员密码已重置。');
    console.log(`新密码：${password}`);
    console.log(`密码文件：${app.adminPasswordFile}`);
    console.log('原有管理登录会话已全部失效，投票数据未作任何修改。');
    console.log('');
    return;
  }
  const openBrowser =
    process.argv.includes('--open') ||
    process.argv.includes('/open') ||
    process.env.OPEN_BROWSER === '1';
  const app = createVotingApp();
  try {
    const { port, urls } = await app.listen();
    printStartup(app, port, urls);
    if (openBrowser && process.platform === 'win32') {
      const { spawn } = require('node:child_process');
      const child = spawn('cmd', ['/c', 'start', '', `http://localhost:${port}/admin`], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      });
      child.unref();
    }
  } catch (error) {
    if (error && error.code === 'EADDRINUSE') {
      console.error(`端口 ${requestedPortLabel()} 已被占用，请关闭其他投票程序实例或修改环境变量 PORT。`);
    } else {
      console.error('投票工具启动失败：', error.message || error);
    }
    process.exitCode = 1;
    return;
  }

  let stopping = false;
  async function stop() {
    if (stopping) return;
    stopping = true;
    await app.close();
    process.exit(0);
  }
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

function requestedPortLabel() {
  return Number(process.env.PORT || DEFAULT_PORT);
}

if (require.main === module) {
  main();
}

module.exports = {
  AppError,
  createVotingApp,
  normalizeCode,
  normalizeName,
  DEFAULT_ELECTION,
};
