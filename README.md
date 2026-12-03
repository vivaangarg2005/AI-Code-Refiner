# AI Code Refiner

<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8.1-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-5.2-000000?logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Google_Gemini-2.5_Flash-8E75B2?logo=googlegemini&logoColor=white" alt="Gemini API" />
  <img src="https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/AWS-Elastic_Beanstalk-FF9900?logo=amazon-aws&logoColor=white" alt="AWS Elastic Beanstalk" />
</p>

An intelligent, full-stack AI coding workbench that analyzes, explains, refactors, debugs, tests, profiles, and translates source code in real time. Built with a React 19 split-pane frontend, a zero-token client-side static pre-analyzer, and an Express 5 backend integrated with Google Gemini (`gemini-2.5-flash`) via Server-Sent Events (SSE).

🌐 **Live Demo:** [http://AI-Code-Refiner-env.eba-miqcxvnt.ap-south-1.elasticbeanstalk.com](http://AI-Code-Refiner-env.eba-miqcxvnt.ap-south-1.elasticbeanstalk.com)

---

## 📑 Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture & Data Flow](#architecture--data-flow)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Environment Setup](#1-environment-setup)
  - [2. Running with Local Node.js](#2-running-with-local-nodejs)
  - [3. Running with Docker](#3-running-with-docker)
- [API Reference](#api-reference)
- [Deployment on AWS Elastic Beanstalk](#deployment-on-aws-elastic-beanstalk)
- [Security & Guardrails](#security--guardrails)
- [License](#license)

---

## 💡 Overview

Developers and students frequently hit roadblocks when parsing complex algorithms, resolving subtle bugs, or optimizing existing code. General-purpose chatbots bury code inside narrow chat bubbles without static checks, visual diffs, or code-only guardrails.

**AI Code Refiner** provides a zero-login, low-latency, split-pane workbench where users can paste or upload code in any major programming language (Python, JavaScript, TypeScript, C++, Java, Go, Rust, SQL, etc.) and receive instant static health metrics alongside token-by-token streamed AI insights.

---

## ✨ Key Features

- 🎯 **6 Specialized AI Modes**:
  - **Explain Code**: Step-by-step logic walkthrough and edge-case breakdown.
  - **Refactor & Optimize**: Clean idioms, modularity improvements, and patchable code output.
  - **Find Bugs & Security**: Root-cause bug/SAST diagnostics and fixed code.
  - **Generate Unit Tests**: Idiomatic test suites (PyTest, Jest, JUnit, GoogleTest, Go, Rust).
  - **Big-O Complexity Audit**: Current vs. optimal Time & Space complexity table and bottleneck analysis.
  - **Convert Language**: Idiomatic translation into Python, JavaScript, TypeScript, C++, Java, Go, or Rust.
- 🔍 **Zero-Token Client-Side Static Pre-Analyzer**:
  - Runs instantaneously in the browser before any API call is made.
  - Auto-detects language, calculates **LOC**, **Cyclomatic Complexity**, **Max Nesting Depth**, and a **Health Score (15–100)**.
  - Flags static security risks (hardcoded secrets/API keys, `eval()`, `innerHTML` XSS, SQL string concatenation, unsafe C functions like `strcpy()`, `os.system()`, empty `catch {}`, legacy `var`).
- 🔀 **Interactive Visual Diff & Patch Export**:
  - Compares original vs. AI-proposed code line by line using Myers diff (`diff`), highlighting additions (`+`) and deletions (`-`).
  - One-click **Apply to Editor**, **Download `.patch`**, and **Export `.md`** report.
- ⚡ **Real-Time SSE Streaming & Telemetry**:
  - Streams responses word-by-word via Server-Sent Events (`thinkingBudget: 0` for ~1–3s turnaround).
  - Displays live **TTFT (Time-to-First-Token)**, elapsed time, and word count, with **Stop Generating** (`AbortController`) and automatic transient `429`/`503` retry.
- 💬 **Contextual Follow-Up Q&A & Local History**:
  - Ask follow-up questions about the submitted code (`POST /api/followup`) without losing context.
  - Persists the last 20 analyses in browser `localStorage` via the **History Drawer** (zero database/login required).
- 🎨 **Upgraded Code Workbench**:
  - Synchronized line-number gutter, `Tab` 2-space indentation, `Ctrl/Cmd + Enter` shortcut, file upload, 4 sample presets, `highlight.js` syntax highlighting with per-block Copy buttons, Dark/Light themes, and a draggable `25%–75%` split-pane resizer.
- 🛡️ **Dual-Layer Guardrails**:
  - **Layer-1 Deterministic Pre-Filter** blocks oversized inputs (>25,000 chars), prompt-injection patterns, and non-code essays before calling Gemini (0 API tokens spent).
  - **Layer-2 System Persona Isolation** enforces strict code-only responses at the model level.

---

## 🏗️ Architecture & Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Developer / Student
    participant Client as React 19 Frontend (Vite)
    participant Static as Static Pre-Analyzer (Browser)
    participant Server as Express 5 Backend (Node.js)
    participant Gemini as Google Gemini API (gemini-2.5-flash)

    User->>Client: Pastes/uploads code & selects mode
    Client->>Static: analyzeCodeLocally(code) [0 tokens]
    Static-->>Client: Language, LOC, Complexity, Health Score & Alerts
    User->>Client: Clicks Run (or Ctrl+Enter)
    Client->>Server: POST /api/explain { code, task, language, targetLanguage }
    Server->>Server: Layer-1 Deterministic Guardrail Check
    alt Invalid / Non-Code / Prompt Injection
        Server-->>Client: data: {"error": "...", "guardrailBlocked": true}
    else Valid Code
        Server->>Gemini: ai.models.generateContentStream()
        loop Streaming Chunks via SSE
            Gemini-->>Server: Next token chunk
            Server-->>Client: data: {"text": "..."}\n\n
            Client-->>User: Renders Highlighted Markdown & updates TTFT
        end
        Server-->>Client: data: [DONE]\n\n
        Client-->>User: Unlocks Visual Diff, Follow-Up Q&A & saves History
    end
```

---

## 🛠️ Tech Stack

### Frontend
- **Framework:** [React 19.2](https://react.dev/)
- **Build Tool:** [Vite 8.1](https://vitejs.dev/)
- **Markdown & Highlighting:** [markdown-it](https://github.com/markdown-it/markdown-it), [highlight.js](https://highlightjs.org/)
- **Diff Engine & Icons:** [diff](https://github.com/kpdecker/jsdiff), [lucide-react](https://lucide.dev/)
- **Styling:** Vanilla CSS with custom Dark/Light theme variables
- **Linter:** [Oxlint](https://oxc.rs/)

### Backend
- **Runtime:** [Node.js](https://nodejs.org/) (v18+)
- **Web Framework:** [Express 5.2](https://expressjs.com/)
- **AI SDK:** [@google/genai](https://www.npmjs.com/package/@google/genai) (`gemini-2.5-flash`)
- **Communication:** Server-Sent Events (SSE) streaming protocol
- **Middleware:** `cors`, `dotenv`, `express.json({ limit: '200kb' })`

### DevOps & Cloud
- **Containerization:** Docker (`node:18-alpine`)
- **Cloud Hosting:** AWS Elastic Beanstalk (Amazon Linux 2023 Docker platform)

---

## 📂 Project Structure

```text
AI-Code-Refiner/
├── backend/
│   ├── .env                          # Environment variables (GEMINI_API_KEY, PORT)
│   ├── package.json                  # Express dependencies (@google/genai, cors, dotenv)
│   └── server.js                     # Express API, Layer-1 guardrail, SSE streaming & static serving
├── frontend/
│   ├── dist/                         # Pre-built production assets
│   ├── public/                       # Public assets & icons
│   ├── src/
│   │   ├── components/
│   │   │   ├── ArchitectureModal.jsx # 4-stage pipeline & live /api/health modal
│   │   │   ├── DiffViewer.jsx        # Myers line-diff viewer, Apply & .patch export
│   │   │   └── HistoryDrawer.jsx     # localStorage history drawer (last 20 runs)
│   │   ├── utils/
│   │   │   ├── samples.js            # Sample presets, 6 task options & target languages
│   │   │   └── staticAnalyzer.js     # Zero-AI language detection, metrics & SAST rules
│   │   ├── App.jsx                   # Core split-pane workbench & SSE stream reader
│   │   ├── index.css                 # Design tokens, Dark/Light themes & component styles
│   │   └── main.jsx                  # React DOM entry point
│   ├── package.json                  # React, Vite & UI dependencies
│   └── vite.config.js                # Vite config (proxies /api to backend :8080)
├── Dockerfile                        # Production container specification
├── .dockerignore                     # Docker build ignores
├── COMPETITIVE_ANALYSIS_AND_ROADMAP.md
└── README.md                         # Root project documentation
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Google Gemini API Key** (Get a free key at [Google AI Studio](https://aistudio.google.com/))
- **Docker** *(optional, for running containerized)*

---

### 1. Environment Setup

Create a `.env` file inside the `backend/` directory:

```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=8080
```

> [!IMPORTANT]
> The default backend port is `8080`. Vite's development proxy in `frontend/vite.config.js` is pre-configured to forward `/api` requests to `http://localhost:8080`.

---

### 2. Running with Local Node.js

#### Terminal 1 — Start the Backend Server:
```bash
cd backend
npm install
node server.js
```
*Backend will run at: `http://localhost:8080`*

#### Terminal 2 — Start the Frontend Development Server:
```bash
cd frontend
npm install
npm run dev
```
*Frontend will run at: `http://localhost:5173`*

Open your browser and navigate to **`http://localhost:5173`**.

---

### 3. Running with Docker

Before building the production Docker container, ensure the frontend is built:

```bash
# 1. Build frontend distribution bundle
cd frontend
npm install
npm run build
cd ..

# 2. Build Docker container
docker build -t ai-code-refiner .

# 3. Run container
docker run -p 8080:8080 -e GEMINI_API_KEY="your_gemini_api_key_here" ai-code-refiner
```

Visit **`http://localhost:8080`** to access the complete application.

---

## 📡 API Reference

### `GET /api/health`
Returns server status, active model (`gemini-2.5-flash`), API key configuration boolean, supported tasks, and active guardrails.

### `POST /api/explain`
Receives code and analysis task, validates via Layer-1 Guardrail, and streams formatted Markdown chunks via Server-Sent Events (`text/event-stream`).

| Parameter | Type | Required | Values / Description |
| :--- | :--- | :--- | :--- |
| `code` | `string` | **Yes** | The source code to analyze (max 25,000 chars) |
| `task` | `string` | No | `"explain"` (default), `"refactor"`, `"bugs"`, `"tests"`, `"complexity"`, `"convert"` |
| `language` | `string` | No | Detected or selected language hint (e.g. `"python"`) |
| `targetLanguage` | `string` | No | Target language when `task === "convert"` (e.g. `"Python"`, `"C++"`) |

### `POST /api/followup`
Streams a contextual follow-up answer (`text/event-stream`) scoped strictly to the submitted code and previous analysis.

| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `code` | `string` | **Yes** | Original source code |
| `previousOutput` | `string` | No | Previous AI analysis text (clipped to 2,500 chars) |
| `question` | `string` | **Yes** | Follow-up question about the code |
| `language` | `string` | No | Detected language hint |

---

## ☁️ Deployment on AWS Elastic Beanstalk

1. **Build the Frontend Assets:**
   ```bash
   cd frontend
   npm run build
   cd ..
   ```
2. **Package Deployment Artifacts:**
   ```bash
   tar.exe -a -c -f project.zip Dockerfile .dockerignore backend/server.js backend/package.json backend/package-lock.json frontend/dist
   ```
3. **Deploy to AWS Elastic Beanstalk:**
   Upload `project.zip` to the **Docker (Amazon Linux 2023)** environment (`AI-Code-Refiner-env` in `ap-south-1`) with `GEMINI_API_KEY` and `PORT=8080` configured in Environment Properties.

---

## 🛡️ Security & Guardrails

- **Key Isolation**: `GEMINI_API_KEY` remains strictly on the backend (`.env` or AWS environment variables) and is never exposed to the client bundle.
- **Layer-1 Deterministic Pre-Filter**: Blocks empty/oversized payloads, prompt-injection attempts, and non-code natural language essays before calling Gemini (0 tokens spent).
- **Layer-2 System Persona Isolation**: Enforces strict code-only responses at the Gemini model level.

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE) (or provided as-is for educational purposes).
