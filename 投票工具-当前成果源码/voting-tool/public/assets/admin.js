(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const loginView = $('#loginView');
  const adminApp = $('#adminApp');
  const loginForm = $('#loginForm');
  const passwordInput = $('#adminPassword');
  const loginError = $('#loginError');
  const loginButton = $('#loginButton');
  const adminErrorBanner = $('#adminErrorBanner');
  const codesDialog = $('#codesDialog');
  const confirmDialog = $('#confirmActionDialog');
  const confirmTitle = $('#confirmAdminTitle');
  const confirmMessage = $('#confirmAdminMessage');
  const confirmProceed = $('#confirmAdminProceed');
  const confirmIcon = $('#confirmAdminIcon');
  const resetDialog = $('#resetDialog');
  const resetSummary = $('#resetSummary');
  const resetConfirmInput = $('#resetConfirmInput');
  const resetConfirmButton = $('#resetConfirmButton');
  const resetDialogError = $('#resetDialogError');
  const toast = $('#adminToast');

  let currentState = null;
  let rawCodes = [];
  let eventSource = null;
  let toastTimer = null;
  let pollTimer = null;
  let dashboardStarted = false;

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 3000);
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
      const error = new Error('无法连接投票服务，请确认投票程序仍在运行');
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
      const error = new Error(payload?.message || '操作未能完成，请稍后重试');
      error.code = payload?.code || `HTTP_${response.status}`;
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  function formatTime(iso, withSeconds = false) {
    if (!iso) return '—';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: withSeconds ? '2-digit' : undefined,
      hour12: false,
    }).format(date);
  }

  function setConnectionBadge(online) {
    const badge = $('#connectionBadge');
    badge.classList.toggle('offline', !online);
    badge.lastChild.textContent = online ? '实时同步' : '连接中断';
  }

  function showBanner(message) {
    adminErrorBanner.textContent = message || '';
    adminErrorBanner.hidden = !message;
  }

  function showLogin(errorMessage = '') {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
    adminApp.hidden = true;
    loginView.hidden = false;
    loginError.textContent = errorMessage;
    loginError.hidden = !errorMessage;
    passwordInput.value = '';
    window.setTimeout(() => passwordInput.focus(), 80);
  }

  function enterDashboard() {
    loginError.hidden = true;
    loginView.hidden = true;
    adminApp.hidden = false;
    if (!dashboardStarted) {
      dashboardStarted = true;
      connectEvents();
      pollTimer = window.setInterval(() => {
        if (document.visibilityState === 'visible') refreshState({ silent: true });
      }, 8000);
      window.addEventListener('beforeunload', () => {
        if (eventSource) eventSource.close();
      });
    }
  }

  async function refreshState({ silent = false } = {}) {
    try {
      const state = await requestJson('/api/admin/state');
      applyState(state);
      showBanner('');
      setConnectionBadge(true);
      return true;
    } catch (error) {
      if (error.code === 'UNAUTHORIZED') {
        window.clearInterval(pollTimer);
        showLogin('管理登录已失效，请重新输入密码');
        return false;
      }
      setConnectionBadge(false);
      if (!silent) showBanner(error.message);
      return false;
    }
  }

  function setPanel(status) {
    $('#draftPanel').hidden = status !== 'draft';
    $('#openPanel').hidden = status !== 'open';
    $('#closedPanel').hidden = status !== 'closed';
  }

  function applyState(state) {
    currentState = state;
    document.body.dataset.state = state.status;
    $('#adminMeeting').textContent = state.title;
    $('#adminSubtitle').textContent = state.subtitle;

    const statusLabels = { draft: '准备中', open: '进行中', closed: '已结束' };
    const statusHints = {
      draft: state.totalCodes ? '已生成票码，可开始投票' : '生成票码后可开始投票',
      open: '正在接收匿名选票',
      closed: '结果已封存，不可修改',
    };
    $('#sideStatusText').textContent = statusLabels[state.status];
    $('#sideStatusHint').textContent = statusHints[state.status];
    $('#stateChip').textContent = statusLabels[state.status];
    setPanel(state.status);
    $('#roundLabel').textContent = `第 ${state.round || 1} 轮`;
    const isPristine =
      state.status === 'draft' && state.totalCodes === 0 && state.submitted === 0;
    $('#resetElectionButton').disabled = isPristine;
    $('#resetUnavailableHint').hidden = !isPristine;

    const denominator = state.totalCodes || state.expectedVoters;
    $('#metricSubmitted').textContent = String(state.submitted);
    $('#metricExpected').textContent = String(denominator);
    $('#metricSubmittedNote').textContent =
      state.status === 'draft'
        ? '尚未开始投票'
        : state.status === 'open'
          ? `投票进行中 · 剩余 ${Math.max(0, denominator - state.submitted)} 人`
          : `已结束 · 共 ${denominator} 个有效投票码`;
    $('#metricTurnout').textContent = Number(state.turnout || 0).toFixed(1);
    $('#metricTurnoutFill').style.width = `${Math.min(100, Number(state.turnout || 0))}%`;
    $('#metricValid').textContent = String(state.validBallots);
    $('#metricInvalid').textContent = String(state.invalidBallots);
    $('#metricCodes').textContent = String(state.totalCodes);
    $('#metricCodesUsed').textContent = String(state.usedCodes);
    $('#metricCodesUnused').textContent = String(state.unusedCodes);

    if (state.status === 'draft') {
      const existingHint = $('#existingCodesHint');
      if (state.totalCodes > 0) {
        existingHint.textContent = rawCodes.length
          ? `已生成 ${state.totalCodes} 个票码。重新生成将使旧票码作废。`
          : `服务器已有 ${state.totalCodes} 个票码。如未保存，请重新生成；旧票码将作废。`;
        existingHint.hidden = false;
      } else {
        existingHint.hidden = true;
      }
      $('#savedCodesTools').hidden = rawCodes.length === 0;
      $('#startVotingButton').disabled = state.totalCodes === 0;
    } else if (state.status === 'open') {
      $('#openElapsed').textContent = `开始于 ${formatTime(state.openedAt)}`;
    } else {
      $('#closedAtText').textContent = `封存时间：${formatTime(state.closedAt, true)}`;
    }

    updateCandidateTable(state);
    updateWriteinList(state);
    updateSecondCandidateTable(state);
    updateSecondWriteinList(state);
    $('#tallyUpdateText').textContent = `更新于 ${formatTime(state.updatedAt, true)}`;
    $('#lastUpdateText').textContent = `最近同步：${formatTime(state.updatedAt, true)}`;
  }

  function updateCandidateTable(state) {
    const body = $('#candidateTallyBody');
    body.replaceChildren();
    state.results.forEach((item, index) => {
      const row = document.createElement('tr');

      const candidateCell = document.createElement('td');
      const candidate = document.createElement('div');
      candidate.className = 'candidate-cell';
      const number = document.createElement('i');
      number.textContent = String(index + 1);
      const name = document.createTextNode(item.name);
      candidate.append(number, name);
      if (item.note) {
        const note = document.createElement('small');
        note.textContent = item.note;
        candidate.append(note);
      }
      candidateCell.append(candidate);

      const agree = document.createElement('td');
      agree.className = 'tally-agree';
      agree.textContent = String(item.agree);
      const disagree = document.createElement('td');
      disagree.textContent = String(item.disagree);
      const abstain = document.createElement('td');
      abstain.textContent = String(item.abstain);
      const rateCell = document.createElement('td');
      rateCell.className = 'rate-cell';
      const rateNumber = document.createElement('span');
      rateNumber.className = 'rate-number';
      rateNumber.textContent = `${item.rate}%`;
      const rateBar = document.createElement('div');
      rateBar.className = 'rate-bar';
      const fill = document.createElement('i');
      fill.style.width = `${Math.min(100, item.rate)}%`;
      rateBar.append(fill);
      rateCell.append(rateNumber, rateBar);
      row.append(candidateCell, agree, disagree, abstain, rateCell);
      body.append(row);
    });
  }

  function updateWriteinList(state) {
    const list = $('#adminWriteinList');
    list.replaceChildren();
    $('#writeinCountLabel').textContent = `${state.writeIns.length} 位`;
    if (!state.writeIns.length) {
      const empty = document.createElement('p');
      empty.className = 'admin-writein-empty';
      empty.textContent = '暂时没有代表填写另选他人。';
      list.append(empty);
      return;
    }
    for (const item of state.writeIns) {
      const chip = document.createElement('span');
      chip.className = 'admin-writein-item';
      const name = document.createElement('span');
      name.textContent = item.name;
      const count = document.createElement('strong');
      count.textContent = String(item.agree);
      chip.append(name, count);
      list.append(chip);
    }
  }

  function createRateCell(rate) {
    const rateCell = document.createElement('td');
    rateCell.className = 'rate-cell';
    const rateNumber = document.createElement('span');
    rateNumber.className = 'rate-number';
    rateNumber.textContent = `${rate}%`;
    const rateBar = document.createElement('div');
    rateBar.className = 'rate-bar';
    const fill = document.createElement('i');
    fill.style.width = `${Math.min(100, rate)}%`;
    rateBar.append(fill);
    rateCell.append(rateNumber, rateBar);
    return rateCell;
  }

  function updateSecondCandidateTable(state) {
    const body = $('#secondCandidateTallyBody');
    body.replaceChildren();
    state.secondResults.forEach((item, index) => {
      const row = document.createElement('tr');
      const unitCell = document.createElement('td');
      unitCell.className = 'unit-cell';
      unitCell.textContent = item.group;
      const candidateCell = document.createElement('td');
      const candidate = document.createElement('div');
      candidate.className = 'candidate-cell';
      const number = document.createElement('i');
      number.textContent = String(index + 1);
      candidate.append(number, document.createTextNode(item.name));
      candidateCell.append(candidate);
      const agree = document.createElement('td');
      agree.className = 'tally-agree';
      agree.textContent = String(item.agree);
      const disagree = document.createElement('td');
      disagree.textContent = String(item.disagree);
      const abstain = document.createElement('td');
      abstain.textContent = String(item.abstain);
      row.append(unitCell, candidateCell, agree, disagree, abstain, createRateCell(item.rate));
      body.append(row);
    });
  }

  function updateSecondWriteinList(state) {
    const list = $('#secondAdminWriteinList');
    list.replaceChildren();
    $('#secondWriteinCountLabel').textContent = `${state.secondWriteIns.length} 位`;
    if (!state.secondWriteIns.length) {
      const empty = document.createElement('p');
      empty.className = 'admin-writein-empty';
      empty.textContent = '暂时没有代表填写另选他人。';
      list.append(empty);
      return;
    }
    for (const item of state.secondWriteIns) {
      const chip = document.createElement('span');
      chip.className = 'admin-writein-item';
      const name = document.createElement('span');
      name.textContent = item.name;
      const count = document.createElement('strong');
      count.textContent = String(item.agree);
      chip.append(name, count);
      list.append(chip);
    }
  }

  function connectEvents() {
    if (eventSource) eventSource.close();
    eventSource = new EventSource('/api/admin/events');
    eventSource.addEventListener('state', (event) => {
      try {
        applyState(JSON.parse(event.data));
        setConnectionBadge(true);
        showBanner('');
      } catch {
        // 忽略单次异常事件，轮询会继续同步。
      }
    });
    eventSource.onopen = () => setConnectionBadge(true);
    eventSource.onerror = () => setConnectionBadge(false);
  }

  function askConfirm({
    title,
    message,
    confirmLabel = '确认',
    danger = true,
    neutralIcon = false,
  }) {
    return new Promise((resolve) => {
      let confirmed = false;
      confirmTitle.textContent = title;
      confirmMessage.textContent = message;
      confirmProceed.textContent = confirmLabel;
      confirmProceed.className = `button ${danger ? 'button-danger' : 'button-primary'}`;
      confirmIcon.classList.toggle('neutral', neutralIcon);
      confirmIcon.textContent = danger ? '!' : 'i';

      const onProceed = () => {
        confirmed = true;
        if (typeof confirmDialog.close === 'function') confirmDialog.close('confirm');
        else confirmDialog.removeAttribute('open');
      };
      const onClose = () => {
        confirmProceed.removeEventListener('click', onProceed);
        confirmDialog.removeEventListener('close', onClose);
        resolve(confirmed);
      };
      confirmProceed.addEventListener('click', onProceed);
      confirmDialog.addEventListener('close', onClose);
      if (typeof confirmDialog.showModal === 'function') confirmDialog.showModal();
      else confirmDialog.setAttribute('open', '');
    });
  }

  function appendResetSummary(label, value) {
    const item = document.createElement('div');
    item.className = 'reset-summary-item';
    const caption = document.createElement('span');
    caption.textContent = label;
    const number = document.createElement('strong');
    number.textContent = value;
    item.append(caption, number);
    resetSummary.append(item);
  }

  function openResetDialog() {
    if (!currentState || $('#resetElectionButton').disabled) return;
    resetSummary.replaceChildren();
    appendResetSummary('当前测试轮次', `第 ${currentState.round || 1} 轮`);
    appendResetSummary('已提交选票', `${currentState.submitted} 张`);
    appendResetSummary('已生成票码', `${currentState.totalCodes} 个`);
    resetConfirmInput.value = '';
    resetConfirmButton.disabled = true;
    resetConfirmButton.textContent = '确认重置';
    resetDialogError.hidden = true;
    resetDialogError.textContent = '';
    if (typeof resetDialog.showModal === 'function') resetDialog.showModal();
    else resetDialog.setAttribute('open', '');
    window.setTimeout(() => resetConfirmInput.focus(), 80);
  }

  function closeResetDialog() {
    if (typeof resetDialog.close === 'function') resetDialog.close();
    else resetDialog.removeAttribute('open');
  }

  function renderCodesGrid() {
    const grid = $('#codesGrid');
    grid.replaceChildren();
    rawCodes.forEach((code, index) => {
      const item = document.createElement('div');
      item.className = 'voting-code-item';
      const number = document.createElement('span');
      number.textContent = String(index + 1).padStart(3, '0');
      const value = document.createElement('strong');
      value.textContent = code;
      item.append(number, value);
      grid.append(item);
    });
  }

  function downloadCodesCsv() {
    if (!rawCodes.length) {
      showToast('当前页面没有可下载的原始票码，请重新生成');
      return;
    }
    const lines = ['序号,投票码'];
    rawCodes.forEach((code, index) => lines.push(`${index + 1},${code}`));
    const blob = new Blob([`\ufeff${lines.join('\r\n')}\r\n`], {
      type: 'text/csv;charset=utf-8',
    });
    const link = document.createElement('a');
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    link.href = URL.createObjectURL(blob);
    link.download = `投票码-${stamp}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function printCodes() {
    if (!rawCodes.length) {
      showToast('当前页面没有可打印的原始票码，请重新生成');
      return;
    }
    const title = escapeHtml(currentState?.title || '学生代表大会');
    const subtitle = escapeHtml(currentState?.subtitle || '投票');
    const cards = rawCodes
      .map(
        (code, index) =>
          `<div class="code"><span>${String(index + 1).padStart(3, '0')}</span><strong>${escapeHtml(code)}</strong></div>`,
      )
      .join('');
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>一次性投票码</title>
      <style>
        @page{size:A4;margin:12mm}
        *{box-sizing:border-box}body{margin:0;color:#241c1c;font-family:"Microsoft YaHei","SimSun",sans-serif}
        header{padding-bottom:4mm;border-bottom:1.5px solid #9d1d23;margin-bottom:4.5mm}
        h1{margin:0 0 1.6mm;color:#82171c;font-family:"SimSun",serif;font-size:16pt;line-height:1.3}
        header p{margin:0;color:#5e5250;font-size:8.8pt;line-height:1.6}
        .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3mm}
        .code{display:flex;align-items:center;gap:3mm;min-height:16mm;padding:3mm 3.5mm;border:1px dashed #aa9d98;border-radius:1.2mm;break-inside:avoid;page-break-inside:avoid}
        .code span{color:#887b77;font-family:Consolas,monospace;font-size:7pt}
        .code strong{color:#241c1c;font-family:Consolas,monospace;font-size:12.5pt;letter-spacing:.05em}
        footer{margin-top:4.5mm;color:#6d625f;font-size:8pt;line-height:1.65}
        @media print{body{-webkit-print-color-adjust:exact}}
      </style></head><body>
      <header><h1>${title} · ${subtitle}</h1><p>一次性投票码｜每位代表一张，请沿虚线裁切并随机发放。代表扫描大屏二维码进入投票页后，手动输入本票码。</p></header>
      <div class="grid">${cards}</div>
      <footer>共 ${rawCodes.length} 个票码。每个票码只能提交一张选票。发放时无需登记姓名与票码的对应关系，以保持投票匿名；活动结束后请销毁剩余票码。</footer>
      <script>window.addEventListener('load',()=>setTimeout(()=>window.print(),250));<\/script>
      </body></html>`;
    const printWindow = window.open('', '_blank', 'width=1040,height=820');
    if (!printWindow) {
      showToast('浏览器阻止了打印窗口，请允许弹出窗口后重试');
      return;
    }
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

  function closeCodesDialog() {
    if (typeof codesDialog.close === 'function') codesDialog.close();
    else codesDialog.removeAttribute('open');
  }

  passwordInput.addEventListener('input', () => {
    loginError.hidden = true;
  });

  $('#togglePassword').addEventListener('click', () => {
    const showing = passwordInput.type === 'text';
    passwordInput.type = showing ? 'password' : 'text';
    $('#togglePassword').textContent = showing ? '显示' : '隐藏';
    passwordInput.focus();
  });

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (loginButton.disabled) return;
    const password = passwordInput.value.trim();
    if (!password) {
      loginError.textContent = '请输入管理员密码';
      loginError.hidden = false;
      passwordInput.focus();
      return;
    }
    loginButton.disabled = true;
    loginButton.textContent = '正在验证…';
    try {
      await requestJson('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      enterDashboard();
      await refreshState();
    } catch (error) {
      loginError.textContent = error.message;
      loginError.hidden = false;
      passwordInput.select();
    } finally {
      loginButton.disabled = false;
      loginButton.textContent = '进入管理后台';
    }
  });

  $('#logoutButton').addEventListener('click', async () => {
    try {
      await requestJson('/api/admin/logout', { method: 'POST', body: '{}' });
    } catch {
      // 即使网络异常也返回登录界面。
    }
    window.clearInterval(pollTimer);
    showLogin();
  });

  $('#refreshButton').addEventListener('click', async () => {
    const ok = await refreshState();
    if (ok) showToast('数据已刷新');
  });

  $('#generateCodesButton').addEventListener('click', async () => {
    if (!currentState) return;
    const count = Number($('#codeCountInput').value);
    if (!Number.isInteger(count) || count < 1 || count > 1000) {
      showToast('票码数量应为 1 到 1000 的整数');
      $('#codeCountInput').focus();
      return;
    }
    if (currentState.totalCodes > 0) {
      const confirmed = await askConfirm({
        title: '重新生成全部票码？',
        message: `服务器中已有 ${currentState.totalCodes} 个票码。\n重新生成后，旧票码和当前页面中的旧票码将全部作废。`,
        confirmLabel: '作废旧码并重新生成',
        danger: true,
      });
      if (!confirmed) return;
    }
    const button = $('#generateCodesButton');
    button.disabled = true;
    button.textContent = '正在生成…';
    try {
      const result = await requestJson('/api/admin/codes/generate', {
        method: 'POST',
        body: JSON.stringify({ count }),
      });
      rawCodes = result.codes;
      renderCodesGrid();
      await refreshState({ silent: true });
      showToast(`已生成 ${rawCodes.length} 个一次性投票码`);
      if (typeof codesDialog.showModal === 'function') codesDialog.showModal();
      else codesDialog.setAttribute('open', '');
    } catch (error) {
      if (error.code === 'UNAUTHORIZED') showLogin('登录已失效，请重新登录');
      else showToast(error.message);
    } finally {
      button.disabled = false;
      button.textContent = '生成投票码';
    }
  });

  $('#downloadCodesButton').addEventListener('click', downloadCodesCsv);
  $('#printCodesButton').addEventListener('click', printCodes);
  $('#dialogDownloadCodes').addEventListener('click', downloadCodesCsv);
  $('#dialogPrintCodes').addEventListener('click', printCodes);
  $('#closeCodesDialogIcon').addEventListener('click', closeCodesDialog);
  $('#closeCodesDialog').addEventListener('click', closeCodesDialog);

  $('#startVotingButton').addEventListener('click', async () => {
    if (!currentState || currentState.totalCodes === 0) return;
    const confirmed = await askConfirm({
      title: '开始正式投票？',
      message: `开始后，${currentState.totalCodes} 个投票码生效，大屏切换为投票页面。\n\n请确认票码已打印、手机访问正常。`,
      confirmLabel: '确认开始投票',
      danger: false,
    });
    if (!confirmed) return;
    const button = $('#startVotingButton');
    button.disabled = true;
    try {
      const state = await requestJson('/api/admin/open', { method: 'POST', body: '{}' });
      applyState(state);
      showToast('投票已开始，请打开大屏展示页');
    } catch (error) {
      if (error.code === 'UNAUTHORIZED') showLogin('登录已失效，请重新登录');
      else showToast(error.message);
      button.disabled = false;
    }
  });

  $('#closeVotingButton').addEventListener('click', async () => {
    if (!currentState) return;
    const confirmed = await askConfirm({
      title: '结束投票并封存结果？',
      message: `当前已有 ${currentState.submitted} 位代表提交选票。\n\n结束后，未使用票码失效，结果封存且不可重新开放。`,
      confirmLabel: '确认结束并封存',
      danger: true,
    });
    if (!confirmed) return;
    const button = $('#closeVotingButton');
    button.disabled = true;
    try {
      const state = await requestJson('/api/admin/close', { method: 'POST', body: '{}' });
      applyState(state);
      showToast('投票已结束，结果已封存');
    } catch (error) {
      if (error.code === 'UNAUTHORIZED') showLogin('登录已失效，请重新登录');
      else showToast(error.message);
      button.disabled = false;
    }
  });

  $('#resetElectionButton').addEventListener('click', openResetDialog);

  resetConfirmInput.addEventListener('input', () => {
    resetDialogError.hidden = true;
    resetConfirmButton.disabled =
      resetConfirmInput.value.trim().toUpperCase() !== 'RESET';
  });

  resetConfirmInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!resetConfirmButton.disabled) resetConfirmButton.click();
    }
  });

  resetDialog.addEventListener('close', () => {
    resetConfirmInput.value = '';
    resetConfirmButton.disabled = true;
    resetDialogError.hidden = true;
  });

  resetConfirmButton.addEventListener('click', async () => {
    if (resetConfirmButton.disabled) return;
    if (resetConfirmInput.value.trim().toUpperCase() !== 'RESET') {
      resetDialogError.textContent = '请输入 RESET 后再确认';
      resetDialogError.hidden = false;
      return;
    }
    resetConfirmButton.disabled = true;
    resetConfirmButton.textContent = '正在备份并重置…';
    try {
      const result = await requestJson('/api/admin/reset', {
        method: 'POST',
        body: JSON.stringify({ confirm: 'RESET' }),
      });
      rawCodes = [];
      renderCodesGrid();
      applyState(result);
      closeResetDialog();
      const previousCount = result.resetInfo?.previous?.submitted ?? 0;
      showToast(`已重置为第 ${result.round} 轮，上一轮 ${previousCount} 张选票已备份`);
    } catch (error) {
      if (error.code === 'UNAUTHORIZED') {
        closeResetDialog();
        showLogin('登录已失效，请重新登录');
      } else {
        resetDialogError.textContent = error.message;
        resetDialogError.hidden = false;
        resetConfirmButton.disabled = false;
      }
    } finally {
      resetConfirmButton.textContent = '确认重置';
    }
  });

  $('#exportSummaryButton').addEventListener('click', () => {
    window.location.href = '/api/admin/export/summary.csv';
  });

  $('#exportBallotsButton').addEventListener('click', () => {
    window.location.href = '/api/admin/export/ballots.csv';
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !adminApp.hidden) {
      refreshState({ silent: true });
    }
  });

  (async () => {
    try {
      const session = await requestJson('/api/admin/session');
      if (session.authenticated) {
        enterDashboard();
        await refreshState({ silent: true });
      } else {
        showLogin();
      }
    } catch (error) {
      showLogin(error.message);
    }
  })();
})();
