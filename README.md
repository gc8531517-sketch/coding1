# 在线投票系统

基于 Node.js + Express 的简易在线投票系统，支持创建投票、参与投票、查看结果与删除投票。

## 功能

- **创建投票**：输入标题与多个选项（每行一个），一键创建
- **投票列表**：查看所有投票及总票数
- **参与投票**：点击「投票」选择选项并提交
- **结果展示**：提交后显示各选项票数与百分比条形图
- **删除投票**：可删除不需要的投票

## 环境要求

- Node.js 14+

## 安装与运行

```bash
# 安装依赖
npm install

# 启动服务（默认端口 3000）
npm start
```

浏览器访问：**http://localhost:3000**

## 项目结构

```
leaning/
├── server.js          # 后端服务与 API
├── data/
│   └── polls.json    # 投票数据存储
├── public/
│   ├── index.html    # 前端页面
│   ├── style.css     # 样式
│   └── app.js        # 前端逻辑
├── package.json
└── README.md
```

## API 说明

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/polls | 获取所有投票（含总票数） |
| GET | /api/polls/:id | 获取单个投票详情（含各选项票数） |
| POST | /api/polls | 创建投票，body: `{ title, options: [] }` |
| POST | /api/polls/:id/vote | 投票，body: `{ optionIndex: number }` |
| DELETE | /api/polls/:id | 删除投票 |

## 技术栈

- 后端：Express、JSON 文件存储
- 前端：原生 HTML/CSS/JavaScript
