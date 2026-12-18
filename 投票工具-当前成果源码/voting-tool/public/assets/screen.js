(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const views = {
    waiting: $('#waitingView'),
    open: $('#openView'),
    result: $('#resultView'),
  };
  const qrCanvas = $('#qrCanvas');
  const screenError = $('#screenError');
  let currentState = null;
  let renderedQrUrl = '';
  let lastEventAt = 0;
  let eventSource = null;

  function showOnly(name) {
    for (const [key, element] of Object.entries(views)) {
      element.hidden = key !== name;
    }
  }

  function setConnectionIssue(visible, text = '连接暂时中断，正在自动重连…') {
    screenError.hidden = !visible;
    $('#screenErrorText').textContent = text;
  }

  function chooseVoteUrl(state) {
    const urls = Array.isArray(state.voteUrls) && state.voteUrls.length ? state.voteUrls : [];
    const currentOrigin = window.location.origin;
    if (
      window.location.protocol === 'https:' &&
      !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)
    ) {
      return currentOrigin.replace(/\/+$/, '');
    }
    if (urls.includes(currentOrigin)) return currentOrigin.replace(/\/+$/, '');
    if (urls.length) return urls[0].replace(/\/+$/, '');
    return currentOrigin.replace(/\/+$/, '');
  }

  function drawQrCode(text) {
    if (renderedQrUrl === text) return;
    if (typeof window.qrcode !== 'function') {
      setConnectionIssue(true, '二维码组件未能加载，请刷新大屏页面');
      return;
    }
    const qr = window.qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    const quietZone = 4;
    const totalModules = count + quietZone * 2;
    const target = 960;
    const cell = Math.max(1, Math.floor(target / totalModules));
    const size = cell * totalModules;
    qrCanvas.width = size;
    qrCanvas.height = size;
    const context = qrCanvas.getContext('2d');
    context.imageSmoothingEnabled = false;
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size, size);
    context.fillStyle = '#241c1c';
    for (let row = 0; row < count; row += 1) {
      for (let column = 0; column < count; column += 1) {
        if (!qr.isDark(row, column)) continue;
        context.fillRect(
          (column + quietZone) * cell,
          (row + quietZone) * cell,
          cell,
          cell,
        );
      }
    }
    renderedQrUrl = text;
    setConnectionIssue(false);
  }

  function setMetric(id, value, unit) {
    const element = document.getElementById(id);
    element.replaceChildren();
    element.append(document.createTextNode(String(value)));
    const small = document.createElement('small');
    small.textContent = unit;
    element.append(small);
  }

  function updateOpenView(state) {
    const voteUrl = chooseVoteUrl(state);
    $('#voteUrlText').textContent = voteUrl;
    drawQrCode(voteUrl);
    const total = state.codeCount || state.expectedVoters || 0;
    const submitted = Math.max(0, Number(state.submitted) || 0);
    const percent = total > 0 ? Math.min(100, Math.round((submitted / total) * 100)) : 0;
    $('#submittedCount').textContent = String(submitted);
    $('#totalCount').textContent = String(total);
    $('#progressPercent').textContent = `${percent}%`;
    $('#progressFill').style.width = `${percent}%`;
    const bar = $('#progressBar');
    bar.setAttribute('aria-valuenow', String(percent));
    bar.setAttribute('aria-valuetext', `已投票 ${submitted} / ${total}`);
    const circumference = 2 * Math.PI * 33;
    $('#progressRingValue').style.strokeDashoffset = String(
      circumference * (1 - percent / 100),
    );
  }

  function appendTextMetric(parent, value, unit) {
    parent.replaceChildren();
    parent.append(document.createTextNode(String(value)));
    const small = document.createElement('small');
    small.textContent = unit;
    parent.append(small);
  }

  let activeResultTab = 'first';

  function switchResultTab(tab) {
    activeResultTab = tab === 'second' ? 'second' : 'first';
    for (const button of document.querySelectorAll('.result-tab')) {
      const active = button.dataset.resultTab === activeResultTab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    $('#resultFirst').hidden = activeResultTab !== 'first';
    $('#resultSecond').hidden = activeResultTab !== 'second';
  }

  function appendResultCandidates(list, results) {
    list.replaceChildren();
    const maxAgree = Math.max(1, ...results.map((item) => item.agree));
    results.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'result-candidate';
      const rank = document.createElement('span');
      rank.className = 'result-rank';
      rank.textContent = String(index + 1);
      const name = document.createElement('span');
      name.className = 'result-name';
      name.textContent = item.name;
      if (item.note) {
        const note = document.createElement('small');
        note.textContent = item.note;
        name.append(note);
      }
      const barWrap = document.createElement('div');
      barWrap.className = 'result-bar-wrap';
      const bar = document.createElement('div');
      bar.className = 'result-bar';
      const fill = document.createElement('i');
      fill.style.width = `${item.agree > 0 ? Math.max(4, (item.agree / maxAgree) * 100) : 0}%`;
      bar.append(fill);
      const meta = document.createElement('div');
      meta.className = 'result-bar-meta';
      const rate = document.createElement('span');
      rate.textContent = `同意率 ${item.rate}%`;
      const others = document.createElement('span');
      others.textContent = `不同意 ${item.disagree} · 弃权 ${item.abstain}`;
      meta.append(rate, others);
      barWrap.append(bar, meta);
      const votes = document.createElement('strong');
      votes.className = 'result-votes';
      votes.append(document.createTextNode(String(item.agree)));
      const unit = document.createElement('small');
      unit.textContent = '票同意';
      votes.append(unit);
      row.append(rank, name, barWrap, votes);
      list.append(row);
    });
  }

  function appendResultWriteIns(list, totalElement, writeIns) {
    totalElement.textContent = writeIns.length ? `共 ${writeIns.length} 人` : '';
    list.replaceChildren();
    if (!writeIns.length) {
      const empty = document.createElement('div');
      empty.className = 'writein-empty';
      empty.textContent = '本次投票没有另选他人';
      list.append(empty);
      return;
    }
    const visible = writeIns.slice(0, 8);
    for (const item of visible) {
      const row = document.createElement('div');
      row.className = 'writein-result-row';
      const name = document.createElement('span');
      name.textContent = item.name;
      const count = document.createElement('strong');
      count.append(document.createTextNode(String(item.agree)));
      const small = document.createElement('small');
      small.textContent = '票';
      count.append(small);
      row.append(name, count);
      list.append(row);
    }
    if (writeIns.length > visible.length) {
      const more = document.createElement('p');
      more.className = 'writein-more';
      more.textContent = `另有 ${writeIns.length - visible.length} 位另选人，完整名单见导出结果。`;
      list.append(more);
    }
  }

  function updateResultView(state) {
    $('#resultSubmitted').replaceChildren();
    appendTextMetric($('#resultSubmitted'), state.submitted, '人');
    $('#resultValid').replaceChildren();
    appendTextMetric($('#resultValid'), state.validBallots, '张');
    $('#resultInvalid').replaceChildren();
    appendTextMetric($('#resultInvalid'), state.invalidBallots, '张');
    $('#resultTurnout').replaceChildren();
    appendTextMetric($('#resultTurnout'), Number(state.turnout || 0).toFixed(1), '%');

    appendResultCandidates(
      $('#resultCandidateList'),
      Array.isArray(state.results) ? state.results : [],
    );
    appendResultWriteIns(
      $('#resultWriteinList'),
      $('#writeinTotal'),
      Array.isArray(state.writeIns) ? state.writeIns : [],
    );
    appendResultCandidates(
      $('#secondResultCandidateList'),
      Array.isArray(state.secondResults) ? state.secondResults : [],
    );
    appendResultWriteIns(
      $('#secondResultWriteinList'),
      $('#secondWriteinTotal'),
      Array.isArray(state.secondWriteIns) ? state.secondWriteIns : [],
    );
  }

  function applyState(state) {
    if (!state || !state.ok) return;
    const previousStatus = currentState?.status;
    currentState = state;
    lastEventAt = Date.now();
    document.body.dataset.status = state.status;
    $('#screenMeeting').textContent = state.title;
    $('#screenSubtitle').textContent = state.subtitle;
    $('#footerMeeting').textContent = `${state.title} · ${state.subtitle}`;
    const statusText = $('#statusText');
    if (state.status === 'open') {
      statusText.textContent = '投票进行中';
      showOnly('open');
      updateOpenView(state);
    } else if (state.status === 'closed') {
      statusText.textContent = '投票已结束';
      showOnly('result');
      updateResultView(state);
      if (previousStatus !== 'closed') activeResultTab = 'first';
      switchResultTab(activeResultTab);
    } else {
      statusText.textContent = '等待开始';
      showOnly('waiting');
    }
    setConnectionIssue(false);
  }

  async function refreshState() {
    try {
      const response = await fetch('/api/screen/state', { cache: 'no-store' });
      if (!response.ok) throw new Error('state request failed');
      applyState(await response.json());
    } catch {
      setConnectionIssue(true);
    }
  }

  function connectEvents() {
    if (typeof EventSource !== 'function') return;
    if (eventSource) eventSource.close();
    eventSource = new EventSource('/api/screen/events');
    eventSource.addEventListener('state', (event) => {
      try {
        applyState(JSON.parse(event.data));
      } catch {
        setConnectionIssue(true);
      }
    });
    eventSource.onopen = () => setConnectionIssue(false);
    eventSource.onerror = () => {
      if (currentState) setConnectionIssue(true);
    };
  }

  function updateClock() {
    const now = new Date();
    const text = new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(now);
    $('#footerTime').textContent = text;
  }

  for (const button of document.querySelectorAll('.result-tab')) {
    button.addEventListener('click', () => switchResultTab(button.dataset.resultTab));
  }

  updateClock();
  window.setInterval(updateClock, 1000);
  refreshState().then(connectEvents);
  window.setInterval(() => {
    if (document.visibilityState === 'visible' && Date.now() - lastEventAt > 6000) {
      refreshState();
    }
  }, 3000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshState();
  });
})();
