const API = '/api';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => el.querySelectorAll(sel);

const modal = $('#modal');
const modalBody = $('#modalBody');
const pollList = $('#pollList');
const createForm = $('#createForm');

async function request(url, options = {}) {
  const res = await fetch(API + url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  if (res.status === 204) return null;
  return res.json();
}

function openModal(content) {
  if (content != null) modalBody.innerHTML = content;
  modal.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  modal.setAttribute('aria-hidden', 'true');
}

modal.querySelector('.modal-backdrop').addEventListener('click', closeModal);
modal.querySelector('.modal-close').addEventListener('click', closeModal);

async function loadPolls() {
  try {
    const polls = await request('/polls');
    if (polls.length === 0) {
      pollList.innerHTML = '<p class="empty-state">暂无投票，请先创建一个</p>';
      return;
    }
    pollList.innerHTML = polls.map(p => `
      <article class="poll-card" data-id="${p.id}">
        <div class="poll-card-info">
          <h3>${escapeHtml(p.title)}</h3>
          <p>共 ${p.totalVotes} 票</p>
        </div>
        <div class="poll-card-actions">
          <button type="button" class="btn btn-ghost vote-btn">投票</button>
          <button type="button" class="btn delete-btn" aria-label="删除">删除</button>
        </div>
      </article>
    `).join('');

    pollList.querySelectorAll('.vote-btn').forEach(btn => {
      btn.addEventListener('click', () => showVoteModal(btn.closest('.poll-card').dataset.id));
    });
    pollList.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deletePoll(btn.closest('.poll-card').dataset.id);
      });
    });
  } catch (e) {
    pollList.innerHTML = `<p class="empty-state">加载失败：${escapeHtml(e.message)}</p>`;
  }
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

async function showVoteModal(id) {
  try {
    const poll = await request(`/polls/${id}`);
    const total = poll.votes.reduce((a, b) => a + b, 0);
    const maxVote = Math.max(...poll.votes, 1);

    const optionsHtml = poll.options.map((opt, i) => `
      <label class="vote-option">
        <input type="radio" name="option" value="${i}">
        <span>${escapeHtml(opt)}</span>
      </label>
    `).join('');

    const resultsHtml = poll.options.map((opt, i) => {
      const v = poll.votes[i];
      const pct = total ? ((v / total) * 100).toFixed(1) : 0;
      const width = (v / maxVote) * 100;
      return `
        <div class="result-row">
          <span class="result-label">${escapeHtml(opt)}</span>
          <div class="result-bar-wrap"><div class="result-bar" style="width:${width}%"></div></div>
          <span class="result-value">${v} 票 (${pct}%)</span>
        </div>
      `;
    }).join('');

    modalBody.innerHTML = `
      <h3>${escapeHtml(poll.title)}</h3>
      <div id="voteFormWrap">
        <p style="margin-bottom:0.75rem;color:var(--text-muted);font-size:0.9rem;">选择一项并提交</p>
        <form id="voteForm" class="vote-options">
          ${optionsHtml}
          <button type="submit" class="btn btn-primary" style="margin-top:1rem">提交投票</button>
        </form>
      </div>
      <div id="resultsWrap" class="results-list" style="display:none">
        ${resultsHtml}
        <p class="after-vote-msg">感谢您的投票！</p>
      </div>
    `;

    openModal();

    $('#voteForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const optionIndex = $('input[name=option]:checked');
      if (!optionIndex) return;
      try {
        await request(`/polls/${id}/vote`, {
          method: 'POST',
          body: JSON.stringify({ optionIndex: optionIndex.value })
        });
        $('#voteFormWrap').style.display = 'none';
        const poll2 = await request(`/polls/${id}`);
        const total2 = poll2.votes.reduce((a, b) => a + b, 0);
        const maxVote2 = Math.max(...poll2.votes, 1);
        const newResults = poll2.options.map((opt, i) => {
          const v = poll2.votes[i];
          const pct = total2 ? ((v / total2) * 100).toFixed(1) : 0;
          const width = (v / maxVote2) * 100;
          return `
            <div class="result-row">
              <span class="result-label">${escapeHtml(opt)}</span>
              <div class="result-bar-wrap"><div class="result-bar" style="width:${width}%"></div></div>
              <span class="result-value">${v} 票 (${pct}%)</span>
            </div>
          `;
        }).join('');
        $('#resultsWrap').innerHTML = newResults + '<p class="after-vote-msg">感谢您的投票！</p>';
        $('#resultsWrap').style.display = 'block';
        loadPolls();
      } catch (err) {
        alert(err.message);
      }
    });
  } catch (e) {
    alert('加载失败：' + e.message);
  }
}

async function deletePoll(id) {
  if (!confirm('确定要删除这条投票吗？')) return;
  try {
    await request(`/polls/${id}`, { method: 'DELETE' });
    loadPolls();
    closeModal();
  } catch (e) {
    alert('删除失败：' + e.message);
  }
}

createForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = $('#pollTitle').value.trim();
  const optionsText = $('#pollOptions').value.trim();
  const options = optionsText.split(/\n/).map(s => s.trim()).filter(Boolean);
  if (options.length < 2) {
    alert('请至少填写两个选项');
    return;
  }
  try {
    await request('/polls', {
      method: 'POST',
      body: JSON.stringify({ title, options })
    });
    $('#pollTitle').value = '';
    $('#pollOptions').value = '';
    loadPolls();
  } catch (e) {
    alert('创建失败：' + e.message);
  }
});

loadPolls();
