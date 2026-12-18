(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const views = {
    loading: $('#loadingView'),
    closed: $('#closedView'),
    gate: $('#codeGate'),
    instructions: $('#instructionsView'),
    ballot: $('#ballotView'),
    success: $('#successView'),
  };

  const codeForm = $('#codeForm');
  const codeInput = $('#codeInput');
  const codeError = $('#codeError');
  const verifyCodeButton = $('#verifyCodeButton');
  const closedTitle = $('#closedTitle');
  const closedMessage = $('#closedMessage');
  const closedRefresh = $('#closedRefresh');
  const startBallotButton = $('#startBallotButton');
  const backToInstructionsButton = $('#backToInstructionsButton');
  const confirmDialog = $('#confirmDialog');
  const confirmSummary = $('#confirmSummary');
  const confirmSubmitButton = $('#confirmSubmitButton');
  const toast = $('#toast');

  const CHOICE_META = {
    agree: { glyph: '○', label: '同意' },
    disagree: { glyph: '×', label: '不同意' },
    abstain: { glyph: '—', label: '弃权' },
  };
  const CODE_PATTERN = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/;

  let publicState = null;
  let ballotConfig = null;
  let currentCode = '';
  let submissionId = '';
  let contests = [];
  let submitting = false;
  let submitted = false;
  let toastTimer = null;

  function showView(name) {
    for (const [key, element] of Object.entries(views)) {
      element.hidden = key !== name;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function randomHex(byteLength) {
    const bytes = new Uint8Array(byteLength);
    window.crypto.getRandomValues(bytes);
    return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2800);
  }

  async function requestJson(url, options = {}) {
    let response;
    try {
      response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
        cache: 'no-store',
      });
    } catch {
      const error = new Error('网络连接中断，请检查手机网络后重试');
      error.code = 'NETWORK_ERROR';
      throw error;
    }
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok || !payload || payload.ok === false) {
      const error = new Error(payload?.message || '请求未能完成，请稍后重试');
      error.code = payload?.code || `HTTP_${response.status}`;
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  function formatCodeInput(value) {
    const clean = String(value || '')
      .normalize('NFKC')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 10);
    return clean.length > 5 ? `${clean.slice(0, 5)}-${clean.slice(5)}` : clean;
  }

  function cleanCode(value) {
    return String(value || '')
      .normalize('NFKC')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
  }

  function setCodeError(message) {
    codeError.textContent = message || '';
    codeError.hidden = !message;
    codeInput.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (message) {
      codeInput.focus();
      codeInput.select();
    }
  }

  async function loadPublicState() {
    showView('loading');
    try {
      publicState = await requestJson('/api/public');
      if (publicState.status === 'open') {
        showView('gate');
        window.setTimeout(() => codeInput.focus(), 120);
      } else if (publicState.status === 'closed') {
        closedTitle.textContent = '投票已经结束';
        closedMessage.textContent = '本次投票已结束，感谢参与。';
        showView('closed');
      } else {
        closedTitle.textContent = '投票尚未开始';
        closedMessage.textContent = '请等待工作人员宣布投票开始。';
        showView('closed');
      }
    } catch (error) {
      closedTitle.textContent = '暂时无法连接投票服务';
      closedMessage.textContent = error.message || '请检查网络后重试。';
      showView('closed');
    }
  }

  codeInput.addEventListener('input', () => {
    setCodeError('');
  });

  codeInput.addEventListener('blur', () => {
    const clean = cleanCode(codeInput.value);
    if (clean.length === 10) codeInput.value = formatCodeInput(clean);
  });

  codeInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      codeForm.requestSubmit();
    }
  });

  codeForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (verifyCodeButton.disabled) return;
    const code = cleanCode(codeInput.value);
    if (code.length !== 10) {
      setCodeError('请输入完整的 10 位投票码');
      return;
    }
    if (!CODE_PATTERN.test(code)) {
      setCodeError('投票码中含有无效字符，请核对票面后重新输入');
      return;
    }
    verifyCodeButton.disabled = true;
    verifyCodeButton.querySelector('span').textContent = '正在验证…';
    setCodeError('');
    try {
      const result = await requestJson('/api/vote/check', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      currentCode = code;
      submissionId = randomHex(16);
      openBallot(result.ballot);
    } catch (error) {
      setCodeError(error.message);
    } finally {
      verifyCodeButton.disabled = false;
      verifyCodeButton.querySelector('span').textContent = '进入说明';
    }
  });

  function createContestState(key, config, elements) {
    return {
      key,
      config,
      choices: {},
      writeIns: [],
      sequence: 0,
      ...elements,
    };
  }

  function openBallot(config) {
    ballotConfig = config;
    submitted = false;

    const firstState = createContestState('first', config, {
      candidateList: $('#candidateList'),
      candidateError: $('#candidateError'),
      writeinList: $('#writeinList'),
      writeinError: $('#writeinError'),
      addWriteinButton: $('#addWriteinButton'),
      filledCount: $('#filledCount'),
      agreeCount: $('#agreeCount'),
      maxApprovalsNumber: $('#maxApprovalsNumber'),
      quotaDots: $('#quotaDots'),
      totalCandidateCount: $('#totalCandidateCount'),
    });
    const secondState = createContestState('second', config.secondBallot, {
      candidateList: $('#secondCandidateList'),
      candidateError: $('#secondCandidateError'),
      writeinList: $('#secondWriteinList'),
      writeinError: $('#secondWriteinError'),
      addWriteinButton: $('#secondAddWriteinButton'),
      filledCount: $('#secondFilledCount'),
      agreeCount: $('#secondAgreeCount'),
      maxApprovalsNumber: $('#secondMaxApprovalsNumber'),
      quotaDots: $('#secondQuotaDots'),
      totalCandidateCount: $('#secondTotalCandidateCount'),
    });
    contests = [firstState, secondState];

    $('#ballotTitle').textContent = config.ballotTitle;
    $('#maxApprovalsLabel').textContent = `最多同意 ${config.maxApprovals} 名`;
    $('#maxApprovalsNumber').textContent = String(config.maxApprovals);
    firstState.maxApprovalsNumber.textContent = String(config.maxApprovals);
    firstState.totalCandidateCount.textContent = String(config.candidates.length);
    fillRules($('#rulesList'), config.rules);

    $('#secondBallotTitle').textContent = config.secondBallot.ballotTitle;
    $('#secondMaxApprovalsLabel').textContent = `最多同意 ${config.secondBallot.maxApprovals} 名`;
    secondState.maxApprovalsNumber.textContent = String(config.secondBallot.maxApprovals);
    secondState.totalCandidateCount.textContent = String(
      config.secondBallot.candidates.length,
    );
    fillRules($('#secondRulesList'), config.secondBallot.rules);

    for (const contest of contests) {
      renderCandidates(contest);
      renderWriteIns(contest);
      updateSummary(contest);
    }
    showView('instructions');
  }

  function fillRules(list, rules) {
    list.replaceChildren();
    for (const rule of rules) {
      const item = document.createElement('li');
      item.textContent = rule;
      list.append(item);
    }
  }

  startBallotButton.addEventListener('click', () => {
    showView('ballot');
  });

  backToInstructionsButton.addEventListener('click', () => {
    showView('instructions');
  });

  function renderCandidates(contest) {
    contest.candidateList.replaceChildren();
    let lastGroup = '';
    contest.config.candidates.forEach((candidate, index) => {
      if (candidate.group && candidate.group !== lastGroup) {
        const groupHeading = document.createElement('div');
        groupHeading.className = 'candidate-group-heading';
        groupHeading.textContent = candidate.group;
        contest.candidateList.append(groupHeading);
        lastGroup = candidate.group;
      }

      const card = document.createElement('article');
      card.className = 'candidate-card';
      card.dataset.candidateId = candidate.id;

      const top = document.createElement('div');
      top.className = 'candidate-top';
      const number = document.createElement('span');
      number.className = 'candidate-index';
      number.textContent = String(index + 1);
      const name = document.createElement('h3');
      name.className = 'candidate-name';
      name.textContent = candidate.name;
      if (candidate.note) {
        const note = document.createElement('span');
        note.className = 'candidate-gender';
        note.textContent = candidate.note;
        name.append(note);
      }
      const stateLabel = document.createElement('span');
      stateLabel.className = 'candidate-state';
      stateLabel.textContent = '尚未选择';
      top.append(number, name, stateLabel);

      const group = document.createElement('div');
      group.className = 'choice-group';
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-label', `对候选人${candidate.name}的意见`);
      for (const [choice, meta] of Object.entries(CHOICE_META)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'choice';
        button.dataset.choice = choice;
        button.setAttribute('role', 'radio');
        button.setAttribute('aria-checked', 'false');
        button.setAttribute('aria-label', `${meta.label}${candidate.name}`);
        const glyph = document.createElement('span');
        glyph.className = 'choice-glyph';
        glyph.textContent = meta.glyph;
        const text = document.createElement('span');
        text.textContent = meta.label;
        button.append(glyph, text);
        button.addEventListener('click', () => setChoice(contest, candidate.id, choice));
        group.append(button);
      }
      card.append(top, group);
      contest.candidateList.append(card);
    });
  }

  function setChoice(contest, candidateId, choice) {
    if (submitting) return;
    const max = contest.config.maxApprovals;
    const current = contest.choices[candidateId];
    const filledWriteIns = contest.writeIns.filter((row) => row.value.trim()).length;
    const agrees = Object.values(contest.choices).filter((value) => value === 'agree').length;
    if (choice === 'agree' && current !== 'agree' && agrees + filledWriteIns >= max) {
      showToast(`本项最多同意 ${max} 名，请先调整其他选择`);
      return;
    }
    const candidate = contest.config.candidates.find((item) => item.id === candidateId);
    if (
      choice === 'agree' &&
      current !== 'agree' &&
      candidate?.group &&
      contest.config.maxPerGroup
    ) {
      const hasGroupAgree = contest.config.candidates.some(
        (item) =>
          item.id !== candidateId &&
          item.group === candidate.group &&
          contest.choices[item.id] === 'agree',
      );
      if (hasGroupAgree) {
        showToast(`${candidate.group}最多同意 ${contest.config.maxPerGroup} 名`);
        return;
      }
    }
    contest.choices[candidateId] = choice;
    const card = contest.candidateList.querySelector(`[data-candidate-id="${candidateId}"]`);
    if (card) card.classList.remove('has-error');
    contest.candidateError.hidden = true;
    updateCandidateCard(contest, candidateId);
    updateSummary(contest);
  }

  function updateCandidateCard(contest, candidateId) {
    const card = contest.candidateList.querySelector(`[data-candidate-id="${candidateId}"]`);
    if (!card) return;
    const selected = contest.choices[candidateId];
    for (const button of $$('.choice', card)) {
      const active = button.dataset.choice === selected;
      button.setAttribute('aria-checked', active ? 'true' : 'false');
    }
    const stateLabel = $('.candidate-state', card);
    stateLabel.textContent = selected ? CHOICE_META[selected].label : '尚未选择';
    card.classList.toggle('is-selected', Boolean(selected));
    card.classList.toggle('is-agree', selected === 'agree');
  }

  function addWritein(contest) {
    if (submitting) return;
    const max = contest.config.maxApprovals;
    const agrees = Object.values(contest.choices).filter((value) => value === 'agree').length;
    if (contest.writeIns.length >= max - agrees) {
      showToast(`本项最多同意 ${max} 名，另选名额已用完`);
      return;
    }
    const row = { key: `${contest.key}-w${++contest.sequence}`, value: '' };
    contest.writeIns.push(row);
    contest.writeinError.hidden = true;
    renderWriteIns(contest, row.key);
    updateSummary(contest);
  }

  function renderWriteIns(contest, focusKey = '') {
    contest.writeinList.replaceChildren();
    contest.writeIns.forEach((row, index) => {
      const container = document.createElement('div');
      container.className = 'writein-row';
      container.dataset.key = row.key;

      const number = document.createElement('span');
      number.className = 'writein-number';
      number.textContent = String(index + 1);

      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 20;
      input.placeholder = '请输入另选人姓名';
      input.value = row.value;
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('aria-label', `另选他人第${index + 1}人姓名`);
      input.addEventListener('input', () => {
        row.value = input.value;
        contest.writeinError.hidden = true;
        updateSummary(contest);
      });

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'writein-remove';
      remove.setAttribute('aria-label', `删除第${index + 1}位另选人`);
      remove.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      remove.addEventListener('click', () => {
        contest.writeIns = contest.writeIns.filter((item) => item.key !== row.key);
        contest.writeinError.hidden = true;
        renderWriteIns(contest);
        updateSummary(contest);
      });
      container.append(number, input, remove);
      contest.writeinList.append(container);
    });
    if (focusKey) {
      const target = contest.writeinList.querySelector(`[data-key="${focusKey}"] input`);
      if (target) window.setTimeout(() => target.focus(), 30);
    }
  }

  function updateSummary(contest) {
    const max = contest.config.maxApprovals;
    const filled = Object.values(contest.choices).filter(Boolean).length;
    const officialAgrees = Object.values(contest.choices).filter((value) => value === 'agree').length;
    const namedWriteIns = contest.writeIns.filter((row) => row.value.trim()).length;
    const totalAgrees = officialAgrees + namedWriteIns;
    contest.filledCount.textContent = String(filled);
    contest.agreeCount.textContent = String(totalAgrees);

    contest.quotaDots.replaceChildren();
    for (let index = 0; index < max; index += 1) {
      const dot = document.createElement('i');
      if (index < totalAgrees) dot.className = 'filled';
      contest.quotaDots.append(dot);
    }

    const availableRows = Math.max(0, max - officialAgrees);
    contest.addWriteinButton.disabled = submitting || contest.writeIns.length >= availableRows;
    if (contest.writeIns.length >= availableRows && availableRows > 0) {
      contest.addWriteinButton.title = '另选名额已用完';
    } else if (availableRows === 0) {
      contest.addWriteinButton.title = '同意名额已用完，如需另选他人请先调整候选人选择';
    } else {
      contest.addWriteinButton.removeAttribute('title');
    }
  }

  function bindAddWritein(button, contestKey) {
    button.addEventListener('click', () => {
      const contest = contests.find((item) => item.key === contestKey);
      if (contest) addWritein(contest);
    });
  }

  function flattenName(value) {
    return String(value || '')
      .normalize('NFKC')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function validateContest(contest) {
    contest.candidateError.hidden = true;
    contest.writeinError.hidden = true;
    const missing = contest.config.candidates.filter(
      (candidate) => !contest.choices[candidate.id],
    );
    for (const card of $$('.candidate-card', contest.candidateList)) {
      card.classList.remove('has-error');
    }
    if (missing.length) {
      for (const candidate of missing) {
        const card = contest.candidateList.querySelector(`[data-candidate-id="${candidate.id}"]`);
        if (card) card.classList.add('has-error');
      }
      contest.candidateError.textContent = `还有 ${missing.length} 位候选人尚未选择意见`;
      contest.candidateError.hidden = false;
      const first = contest.candidateList.querySelector('.has-error');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return null;
    }

    const officialNames = new Set(
      contest.config.candidates.map((candidate) => flattenName(candidate.name)),
    );
    const names = [];
    const seen = new Set();
    for (const row of contest.writeIns) {
      const name = flattenName(row.value);
      const input = contest.writeinList.querySelector(`[data-key="${row.key}"] input`);
      if (!name) {
        contest.writeinError.textContent = '请填写另选人姓名，或删除空白行';
        contest.writeinError.hidden = false;
        if (input) input.focus();
        return null;
      }
      if (officialNames.has(name)) {
        contest.writeinError.textContent = `“${name}”已在正式候选人名单中`;
        contest.writeinError.hidden = false;
        if (input) input.focus();
        return null;
      }
      if (seen.has(name)) {
        contest.writeinError.textContent = `另选他人中的“${name}”重复填写`;
        contest.writeinError.hidden = false;
        if (input) input.focus();
        return null;
      }
      seen.add(name);
      names.push(name);
    }

    const agreeCandidates = contest.config.candidates.filter(
      (candidate) => contest.choices[candidate.id] === 'agree',
    );
    if (contest.config.maxPerGroup) {
      const groupCounts = new Map();
      for (const candidate of agreeCandidates) {
        if (!candidate.group) continue;
        groupCounts.set(candidate.group, (groupCounts.get(candidate.group) || 0) + 1);
      }
      for (const [group, count] of groupCounts) {
        if (count > contest.config.maxPerGroup) {
          contest.candidateError.textContent = `${group}最多同意 ${contest.config.maxPerGroup} 名`;
          contest.candidateError.hidden = false;
          return null;
        }
      }
    }
    const totalAgrees = agreeCandidates.length + names.length;
    if (totalAgrees > contest.config.maxApprovals) {
      contest.writeinError.textContent = `包括另选人在内最多选择 ${contest.config.maxApprovals} 名`;
      contest.writeinError.hidden = false;
      return null;
    }
    return {
      votes: { ...contest.choices },
      writeIns: names,
      agreeNames: [...agreeCandidates.map((candidate) => candidate.name), ...names],
      disagreeCount: Object.values(contest.choices).filter((value) => value === 'disagree')
        .length,
      abstainCount: Object.values(contest.choices).filter((value) => value === 'abstain')
        .length,
    };
  }

  function validateBallot() {
    const first = validateContest(contests[0]);
    if (!first) return null;
    const second = validateContest(contests[1]);
    if (!second) return null;
    return { first, second };
  }

  function addSummaryRow(container, label, value, isNames = false) {
    const row = document.createElement('div');
    row.className = `confirm-summary-row${isNames ? ' names' : ''}`;
    const key = document.createElement('span');
    key.textContent = label;
    const val = document.createElement('strong');
    val.textContent = value;
    row.append(key, val);
    container.append(row);
  }

  function addContestConfirmation(title, validated) {
    const heading = document.createElement('div');
    heading.className = 'confirm-contest-title';
    heading.textContent = title;
    confirmSummary.append(heading);
    addSummaryRow(confirmSummary, '同意', `${validated.agreeNames.length} 人`);
    addSummaryRow(
      confirmSummary,
      '同意名单',
      validated.agreeNames.length ? validated.agreeNames.join('、') : '无',
      true,
    );
    addSummaryRow(confirmSummary, '不同意', `${validated.disagreeCount} 人`);
    addSummaryRow(confirmSummary, '弃权', `${validated.abstainCount} 人`);
  }

  function openConfirmation(validated) {
    confirmSummary.replaceChildren();
    addContestConfirmation('一、主席团成员选票', validated.first);
    addContestConfirmation('二、常任代表选票', validated.second);
    confirmSubmitButton.disabled = false;
    confirmSubmitButton.textContent = '确认提交';
    if (typeof confirmDialog.showModal === 'function') confirmDialog.showModal();
    else confirmDialog.setAttribute('open', '');
  }

  function closeDialog() {
    if (confirmDialog.open && typeof confirmDialog.close === 'function') confirmDialog.close();
    else confirmDialog.removeAttribute('open');
  }

  $('#ballotForm').addEventListener('submit', (event) => {
    event.preventDefault();
    if (submitting) return;
    const validated = validateBallot();
    if (!validated) return;
    openConfirmation(validated);
  });

  function handleTerminalVoteError(message, code) {
    closeDialog();
    if (code === 'CLOSED') {
      closedTitle.textContent = '投票已经结束';
      closedMessage.textContent = '本次投票通道已关闭，请联系现场工作人员。';
      showView('closed');
      return;
    }
    if (code === 'NOT_OPEN') {
      closedTitle.textContent = '投票尚未开始';
      closedMessage.textContent = '请等待工作人员宣布开始。';
      showView('closed');
      return;
    }
    showView('gate');
    codeInput.value = '';
    setCodeError(message || '投票码无法使用，请联系工作人员');
  }

  confirmSubmitButton.addEventListener('click', async () => {
    if (submitting) return;
    const validated = validateBallot();
    if (!validated) {
      closeDialog();
      return;
    }
    submitting = true;
    confirmSubmitButton.disabled = true;
    confirmSubmitButton.textContent = '正在提交…';
    $('#reviewButton').disabled = true;
    try {
      await requestJson('/api/vote/submit', {
        method: 'POST',
        body: JSON.stringify({
          code: currentCode,
          submissionId,
          votes: validated.first.votes,
          writeIns: validated.first.writeIns,
          secondVotes: validated.second.votes,
          secondWriteIns: validated.second.writeIns,
        }),
      });
      submitted = true;
      currentCode = '';
      submissionId = '';
      for (const contest of contests) {
        contest.choices = {};
        contest.writeIns = [];
      }
      closeDialog();
      showView('success');
    } catch (error) {
      if (
        ['CODE_USED', 'INVALID_CODE', 'CLOSED', 'NOT_OPEN', 'TOO_MANY_ATTEMPTS'].includes(
          error.code,
        )
      ) {
        handleTerminalVoteError(error.message, error.code);
      } else {
        closeDialog();
        showToast(error.message || '提交失败，选票尚未记录，请重试');
      }
    } finally {
      submitting = false;
      confirmSubmitButton.disabled = false;
      confirmSubmitButton.textContent = '确认提交';
      $('#reviewButton').disabled = false;
      for (const contest of contests) updateSummary(contest);
    }
  });

  bindAddWritein($('#addWriteinButton'), 'first');
  bindAddWritein($('#secondAddWriteinButton'), 'second');

  closedRefresh.addEventListener('click', loadPublicState);

  window.addEventListener('beforeunload', (event) => {
    if (ballotConfig && !submitted && !views.ballot.hidden) {
      event.preventDefault();
      event.returnValue = '';
    }
  });

  loadPublicState();
})();
