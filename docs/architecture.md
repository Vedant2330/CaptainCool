# Captain Cool OS: Advanced Agentic Systems Architecture

This document describes the high-level, production-style agentic engineering patterns implemented in the **Captain Cool OS** real-time multi-agent IPL tactical intelligence system.

---

## 1. System Philosophy: Probabilistic Reasoning vs. Deterministic Computing

Traditional LLM applications suffer from hallucinations, particularly when dealing with math, scoreboard calculations, and run rate projections. 

**Captain Cool OS** resolves this by strictly decoupling:
1. **Deterministic Computing Layer (Python Engines)**: Calculates exact numerical metrics (`pressure_score`, `win_probability`, `dew_impact`, and `matchup_risk`) using mathematical formulas.
2. **Probabilistic Reasoning Layer (Gemini 2.5 Flash)**: Ingests these quantitative metrics as absolute ground-truth facts to contextualize strategic debate, field alignment, and game plans.

```text
  [ Raw Match State Input ]
             │
             ├──► [ Deterministic Pressure Engine ] ──► Calculates pressure, dew, matchup risk
             │                                                    │
             ▼                                                    ▼
    [ Reasoning Modules ] ◄───────────────────────────────────────┘ Injected as Ground Truth
  (Stats Analyst, Strategist, etc.)
```

---

## 2. Stateful Centralized Orchestration (`MatchOrchestrator`)

Rather than relying on generic chat memory or linear chain-of-thought pipelines, the system revolves around a stateful **`MatchOrchestrator`** which controls the execution flow and manages a centralized, mutable **`SharedTacticalState`**.

### The Mutable Shared State Schema
The state acts as the "blackboard" where modules read and write data during debate rounds:
* `pressure_score`: Dynamic score from 0.0 to 1.0.
* `dew_severity`: Dynamic score from 0.0 to 1.0.
* `death_overs_active`: Boolean flag indicating if the game is in death-overs (final 5 overs).
* `spin_effectiveness`: Computed categorical spin potential ("low", "medium", "high").
* `matchup_risk`: Evaluated risk of the striker vs. selected bowler matchup.
* `reserved_bowler`: Dynamic recommendation of the best bowler to hold back for high-pressure situations.
* `confidence_history`: Chronological record of confidence values.
* `routing_history`: Path traversed through the orchestration state graph.

---

## 3. The Orchestration State Graph & Dynamic Routing

The orchestrator utilizes state-aware branching logic rather than a rigid linear pipeline.

```mermaid
graph TD
    A[Start Simulation] --> B[Compute Pressure & Dew Metrics]
    B --> C[Initialize SharedTacticalState]
    C --> D[Stats Analyst Database Lookup]
    D --> E[Strategist Initial Tactic]
    E --> F[Devil's Advocate Challenge]
    F --> G[Reflection Agent Mediation]
    
    G --> H{Dynamic Routing Engine}
    
    H -- "IF: High Pressure OR Low Confidence OR Revision Requested" --> I[Strategist Revision Loop]
    H -- "ELSE: Strategy Approved" --> J[Bypass Revision]
    
    I --> K[Narrative Commentary translation]
    J --> K
    K --> L[Stream Trace & Persist File]
```

### Routing Rules (Deterministic & Agentic)
At the mediation stage, the engine evaluates the state:
```python
should_escalate = (
    reflection_evaluation.recommended_action == "revise_strategy" or
    pressure_score > 0.65 or
    initial_strategy.confidence < 0.75
)
```
If met, the orchestrator routes execution to the **Strategist Revision Loop** to resolve contradictions, shifting the bowling lengths or boundaries to mitigate risks. If not met, it directly approves the play, saving latency.

---

## 4. Confidence Evolution System

To make the multi-agent debate inspectable, the orchestrator tracks how confidence shifts chronologically as agents critique and challenge the proposal:

1. **Initial Strategy (`initial_strategy`)**: Stated confidence of the strategist based on positive stats matchup.
2. **Devil's Challenge (`devil_challenge`)**: Simulated confidence compression as the critic flags worst-case failure modes and weather hazards.
3. **Reflection Review (`reflection_review`)**: Evaluator coach's score judging the balance of the argument.
4. **Final Strategy (`final_strategy`)**: Restored confidence level following structured mitigation revisions.

These data points are logged and streamed in real-time, allowing the frontend to plot a **Confidence Evolution Chart** that visually demonstrates collaborative AI alignment.

---

## 5. Reasoning vs. Presentation: The Decision Object Layer

We enforce a strict separation of concerns between reasoning and presentation:
* **The Strategist Agent** does NOT generate natural-language explanations. It outputs a highly-structured **`TacticalDecision`** JSON containing the exact bowler, target coordinates, Plan B triggers, risk grids, and tool evidences.
* **The Narrative Layer** (renamed from Commentator Agent) acts as the compiler. It takes the finalized structural `TacticalDecision` and translates it into calm, composed, tactical IPL captain prose, detailing **why-this-not-that** decisions for the end-user.
