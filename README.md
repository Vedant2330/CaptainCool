# Captain Cool OS

> **AI Tactical Intelligence Engine for Cricket Captains**
>
> A real-time multi-agent IPL decision intelligence system powered by Gemini 2.5 Flash.

---

## Overview

Captain Cool OS is a hackathon-grade, production-quality **multi-agent AI orchestration system** that simulates how IPL captains and analysts make live in-match tactical decisions.

The system is not a chatbot. It is a **tactical command room** — multiple specialized AI agents debate strategy, stress-test each other's reasoning, detect contradictions, and converge on a final spatially-rendered field execution plan.

---

## ✨ Features

- **Multi-Agent Debate Engine** — Strategist, Devil's Advocate, Reflection Evaluator, and Narrative Layer agents dynamically debate over each tactical scenario
- **Gemini 2.5 Flash Orchestration** — All reasoning powered by Google's latest Gemini model with structured JSON output schemas
- **Deterministic Tool Layer** — Pressure Engine, Dew Impact Calculator, and Win Probability Engine provide hard quantitative grounding for all AI reasoning
- **Real-time WebSocket Streaming** — Every agent step streams live to the frontend as it completes
- **Cinematic Orchestration HUD** — Live system state visualization: COMPUTING → STRESS TESTING → CONTRADICTION SCAN → CONSENSUS LOCKED
- **Confidence Collapse Visualization** — SVG telemetry graph that turns red when the debate loop detects tactical instability
- **Tactical Field SVG Renderer** — Top-down F1-telemetry style cricket field that spatially renders the final AI decision (fielder positions, bowling trajectory arc, impact zone)
- **3 High-Stakes Demo Scenarios** — Wankhede Final Over Thriller, Chepauk Spin Squeeze, Chinnaswamy Run Chase Collapse
- **Tactical Simulation Mode** — Graceful fallback with 8-second Gemini timeouts; orchestration never hangs
- **Hardened Schema Validation** — All Pydantic schemas fully typed; no `additionalProperties` conflicts with Gemini Developer API

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Next.js 15 Frontend                          │
│  ┌──────────────┐  ┌──────────────────┐  ┌──────────────────┐  │
│  │ Match State  │  │  Live Debate     │  │  Tactical Field  │  │
│  │   Config     │  │   Timeline       │  │   SVG Renderer   │  │
│  └──────────────┘  └──────────────────┘  └──────────────────┘  │
│              WebSocket (ws://localhost:8000/ws/debate)           │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                   FastAPI Backend                               │
│                                                                 │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                   MatchOrchestrator                        │ │
│  │   (Central State Machine — routes between all agents)      │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌───────────┐  ┌──────────────┐  ┌──────────────────────────┐ │
│  │   Stats   │  │  Strategist  │  │    Devil's Advocate       │ │
│  │  Analyst  │  │   (Plan A)   │  │    (Stress Tester)        │ │
│  └───────────┘  └──────────────┘  └──────────────────────────┘ │
│  ┌───────────────────────────┐  ┌──────────────────────────┐   │
│  │   Reflection Evaluator    │  │     Narrative Layer       │   │
│  │   (Contradiction Scan)    │  │   (Commentary Engine)     │   │
│  └───────────────────────────┘  └──────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Deterministic Tool Layer                   │   │
│  │   PressureEngine  DewImpact  WinProbability  Matchup    │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### Agent Debate Flow

```
Stats Analyst → Strategist (v1) → Devil's Advocate → Reflection Evaluator
     ↑                                                          │
     └─────────── Revision Loop (up to 3 rounds) ◄─────────────┘
                                                                │
                                                      Narrative Layer
                                                                │
                                                     Final Tactical Consensus
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (Turbopack), Tailwind CSS |
| Backend | FastAPI, Python 3.11+ |
| AI Reasoning | Google Gemini 2.5 Flash (`google-genai`) |
| Schema Validation | Pydantic v2 |
| Real-time Streaming | WebSocket (FastAPI native) |
| Field Visualization | Custom SVG (zero dependencies) |
| Env Management | python-dotenv |

---

## Setup Instructions

### Prerequisites

- Python 3.11+
- Node.js 18+
- A valid [Google AI Studio](https://aistudio.google.com) API key

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/captain-cool-os.git
cd captain-cool-os
```

### 2. Backend Setup

```bash
# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r backend/requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and paste your Gemini API key:
# GEMINI_API_KEY=AIzaSy...
```

### 3. Frontend Setup

```bash
cd frontend
npm install
```

### 4. Run the System

**Terminal 1 — Backend:**
```bash
# From project root
source venv/bin/activate
PYTHONPATH=. uvicorn backend.main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Demo

### Live Demo Scenarios

| Scenario | Description | Key Drama |
|----------|-------------|-----------|
| **Wankhede Final Over Thriller** | Suryakumar Yadav vs Jasprit Bumrah, heavy dew, death overs | Dew-factor confidence collapse |
| **Chepauk Spin Squeeze** | Virat Kohli vs spin duo on a turning, dry track | Spin effectiveness debate |
| **Chinnaswamy Run Chase Collapse** | Defending 45 in 4 overs vs Andre Russell, flat track | Boundary geometry stress test |

### Demo Flow (for jury presentation)

1. Select **Wankhede Final Over Thriller** preset
2. Click **FORMULATE TACTICAL PLAY**
3. Watch the Live HUD switch between `COMPUTING → STRESS TESTING → CONTRADICTION SCAN`
4. Observe the **Confidence Telemetry Graph** dip red as Devil's Advocate attacks the plan
5. Watch the Strategist revise under Reflection pressure
6. See the **Tactical Field SVG** render spatially — bowling trajectory arc and fielder guards appear
7. Read the **Tactical Consensus Panel**: Directive, Counterfactuals, Broadcast Commentary, Risk Profile

---

## Screenshots

> _Add demo screenshots here after running the system_

| Orchestration HUD | Tactical Field Map | Final Consensus Panel |
|---|---|---|
| `screenshots/hud.png` | `screenshots/field.png` | `screenshots/consensus.png` |

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | ✅ Yes | Google AI Studio API Key |
| `PORT` | No | Backend port (default: 8000) |
| `HOST` | No | Backend host (default: 0.0.0.0) |
| `ENV` | No | Environment flag (development/production) |

---

## Project Structure

```
captain-cool-os/
├── agents/
│   ├── base.py              # BaseAgent with timeout & fallback logic
│   ├── strategist.py        # Primary tactician agent
│   ├── devils_advocate.py   # Adversarial stress-testing agent
│   ├── reflection.py        # Contradiction detection agent
│   ├── stats_analyst.py     # Data-driven quantitative analyst
│   └── narrative_layer.py   # Broadcast commentary generator
├── orchestrator/
│   └── engine.py            # MatchOrchestrator state machine
├── tools/
│   ├── pressure_engine.py   # Deterministic pressure scoring
│   ├── dew_calculator.py    # Dew severity computation
│   └── win_probability.py   # Real-time win probability
├── shared/
│   └── schemas.py           # All Pydantic models
├── backend/
│   └── main.py              # FastAPI WebSocket server
├── frontend/
│   └── src/app/
│       ├── page.tsx              # Main dashboard UI
│       └── components/
│           └── TacticalField.tsx # SVG field renderer
├── traces/                  # Saved execution trace JSONs
├── .env                     # API key configuration
└── README.md
```

---

## Built For

**Google Developer Groups — AI Hackathon 2026**

Developed as a demonstration of production-quality multi-agent AI orchestration using the Gemini Developer API.

---

*Captain Cool OS — because great captains trust data, instinct, and their AI.*
# CaptainCool
# CaptainCool
