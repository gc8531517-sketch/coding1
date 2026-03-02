const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'polls.json');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readPolls() {
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

function writePolls(polls) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(polls, null, 2), 'utf8');
}

// 获取所有投票
app.get('/api/polls', (req, res) => {
  const polls = readPolls();
  res.json(polls.map(({ votes, ...rest }) => ({ ...rest, totalVotes: votes.reduce((s, v) => s + v, 0) })));
});

// 获取单个投票详情（含各选项票数）
app.get('/api/polls/:id', (req, res) => {
  const polls = readPolls();
  const poll = polls.find(p => p.id === req.params.id);
  if (!poll) return res.status(404).json({ error: '投票不存在' });
  res.json(poll);
});

// 创建投票
app.post('/api/polls', (req, res) => {
  const { title, options } = req.body;
  if (!title || !options || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: '请提供标题和至少两个选项' });
  }
  const polls = readPolls();
  const poll = {
    id: uuidv4(),
    title: title.trim(),
    options: options.map(o => (typeof o === 'string' ? o.trim() : o)).filter(Boolean),
    votes: new Array(options.length).fill(0),
    createdAt: new Date().toISOString()
  };
  polls.push(poll);
  writePolls(polls);
  res.status(201).json(poll);
});

// 投票
app.post('/api/polls/:id/vote', (req, res) => {
  const { optionIndex } = req.body;
  const polls = readPolls();
  const index = polls.findIndex(p => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: '投票不存在' });
  const poll = polls[index];
  const idx = parseInt(optionIndex, 10);
  if (isNaN(idx) || idx < 0 || idx >= poll.options.length) {
    return res.status(400).json({ error: '无效的选项' });
  }
  poll.votes[idx]++;
  writePolls(polls);
  res.json(poll);
});

// 后台：获取全部投票记录（含各选项票数、创建时间）
app.get('/api/records', (req, res) => {
  const polls = readPolls();
  res.json(polls.map(p => ({
    ...p,
    totalVotes: p.votes.reduce((s, v) => s + v, 0)
  })));
});

// 删除投票
app.delete('/api/polls/:id', (req, res) => {
  const polls = readPolls();
  const i = polls.findIndex(p => p.id === req.params.id);
  if (i === -1) return res.status(404).json({ error: '投票不存在' });
  polls.splice(i, 1);
  writePolls(polls);
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`投票系统已启动: http://localhost:${PORT}`);
});
