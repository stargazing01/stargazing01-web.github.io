# 情绪日记 - Emotion Diary

> 每天记录，看见自己的情绪 | Record your emotions every day

一个基于 HTML/CSS/JavaScript 的交互式情绪记录网页应用，采用 D3.js 可视化，支持5种基础情绪 + 自定义情绪追踪。

## 功能特色

- **情绪滑块** — 5种基础情绪（快乐、平静、焦虑、悲伤、愤怒）+ 可添加自定义情绪，0-10 滑动选择
- **宠物吉祥物系统** — 5只可选宠物（橘猫、柴犬、水母、刺猬、企鹅），根据情绪状态给出智能反馈
- **百分比堆叠面积图** — D3.js 可视化情绪趋势，支持 7/30/90 天切换
- **情绪词云** — 按情绪强度和出现频率动态展示关键词
- **环境音效** — Web Audio API 生成白噪声、雨声、篝火、风扇声
- **暗色/亮色主题** — 一键切换
- **本地存储** — localStorage 持久化，数据完全保存在本地

## 项目背景

本项目是面向高中生的 **AI 辅助网页开发实践课程** 小组合作项目。学生通过 AI Agent 辅助完成从选题、设计到开发的全流程。

## 技术栈

- HTML5 / CSS3 / Vanilla JavaScript
- [D3.js v7](https://d3js.org/) — 数据可视化
- Web Audio API — 环境音效合成
- localStorage — 本地数据持久化

## 如何运行

1. 克隆仓库：

```bash
git clone <repo-url>
```

2. 直接用浏览器打开 `20260705_大模型实践课程/走近人工智能/7.28-小组合作项目/情绪日记/index.html`

3. 或用任意本地服务器：

```bash
# Python 3
python -m http.server 8080

# VS Code
# 安装 Live Server 插件后右键 index.html → Open with Live Server
```

## 项目结构

```
情绪日记/
├── index.html          # 主页面
├── css/
│   ├── style.css       # 全局样式
│   └── pets.css        # 宠物动画样式
├── js/
│   ├── app.js          # 主应用控制器
│   ├── storage.js      # localStorage 数据管理
│   ├── pet.js          # 宠物吉祥物系统
│   ├── chart.js        # D3.js 可视化图表
│   └── audio.js        # 环境音效模块
└── images/             # 宠物图片素材
```

## 数据隐私

- **所有数据仅存储在浏览器本地（localStorage）**
- **不涉及任何网络请求或数据上传**
- **无需注册账号，无需联网**

## 扩展方向

- 导出情绪报告（PDF/图片）
- 更多可视化类型（雷达图、日历热力图）
- 日记文字记录功能
- AI 情绪分析建议
