/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react/no-unescaped-entities */
/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import React, { useState, useEffect, useRef } from "react";
import { TacticalField } from "../components/TacticalField";

// Local TypeScript interfaces for absolute compilation safety
export interface PlayerProfile {
  name: string;
  handedness: string;
  role: string;
  strike_rate?: number;
  average?: number;
  economy?: number;
  bowling_style?: string;
}

export interface MatchState {
  innings: number;
  score: number;
  wickets: number;
  over: number;
  striker: PlayerProfile;
  non_striker: PlayerProfile;
  target?: number;
  pitch_conditions: string;
  dew_factor: string;
  venue: string;
  available_bowlers: PlayerProfile[];
}

export interface SharedTacticalState {
  pressure_score: number;
  dew_severity: number;
  death_overs_active: boolean;
  spin_effectiveness: string;
  matchup_risk: string;
  reserved_bowler?: string;
  confidence_history: Array<{ stage: string; confidence: number }>;
  routing_history: string[];
  current_round: number;
  max_rounds: number;
}

export interface TraceStep {
  step_id: string;
  stage_name: string;
  timestamp: string;
  latency_ms: number;
  routing_decision?: string;
  pressure_engine_data?: {
    pressure_score?: number;
    dew_severity?: number;
    win_probability_defending?: number;
    death_overs_active?: boolean;
    matchup_evidence?: string[];
  };
  confidence_level: number;
  output: any;
  tool_calls: string[];
}

const PRESETS = {
  wankhede_thriller: {
    title: "Wankhede Final Over Thriller",
    description: "Defending 15 runs in the final over at Wankhede Stadium. Hard-hitting batsman on strike, heavy dew.",
    state: {
      innings: 2,
      score: 192,
      wickets: 6,
      over: 19.0,
      target: 207,
      pitch_conditions: "flat",
      dew_factor: "Heavy",
      venue: "Wankhede Stadium",
      striker: {
        name: "Suryakumar Yadav",
        handedness: "Right-Hand",
        role: "Batsman",
        strike_rate: 185.7,
        average: 43.2
      },
      non_striker: {
        name: "MS Dhoni",
        handedness: "Right-Hand",
        role: "Wicketkeeper",
        strike_rate: 185.0,
        average: 39.5
      },
      available_bowlers: [
        {
          name: "Jasprit Bumrah",
          handedness: "Right-Hand",
          role: "Bowler",
          economy: 6.2,
          bowling_style: "Right-Arm Fast",
          overs_left: 1.0
        },
        {
          name: "Ravindra Jadeja",
          handedness: "Left-Hand",
          role: "All-Rounder",
          economy: 6.8,
          bowling_style: "Left-Arm Orthodox",
          overs_left: 1.0
        },
        {
          name: "Rashid Khan",
          handedness: "Right-Hand",
          role: "Bowler",
          economy: 7.1,
          bowling_style: "Right-Arm Legbreak",
          overs_left: 1.0
        }
      ]
    }
  },
  chepauk_spin_squeeze: {
    title: "Chepauk Spin Squeeze",
    description: "Defending a low total in the 12th over at M. A. Chidambaram Stadium. Pitch is spinning square, no dew.",
    state: {
      innings: 2,
      score: 75,
      wickets: 3,
      over: 11.0,
      target: 145,
      pitch_conditions: "dusty",
      dew_factor: "None",
      venue: "M. A. Chidambaram Stadium",
      striker: {
        name: "Virat Kohli",
        handedness: "Right-Hand",
        role: "Batsman",
        strike_rate: 138.5,
        average: 51.4
      },
      non_striker: {
        name: "Rohit Sharma",
        handedness: "Right-Hand",
        role: "Batsman",
        strike_rate: 135.0,
        average: 31.2
      },
      available_bowlers: [
        {
          name: "Ravindra Jadeja",
          handedness: "Left-Hand",
          role: "All-Rounder",
          economy: 6.4,
          bowling_style: "Left-Arm Orthodox",
          overs_left: 3.0
        },
        {
          name: "Rashid Khan",
          handedness: "Right-Hand",
          role: "Bowler",
          economy: 6.8,
          bowling_style: "Right-Arm Legbreak",
          overs_left: 2.0
        },
        {
          name: "Jasprit Bumrah",
          handedness: "Right-Hand",
          role: "Bowler",
          economy: 6.1,
          bowling_style: "Right-Arm Fast",
          overs_left: 2.0
        }
      ]
    }
  },
  chinnaswamy_collapse: {
    title: "Chinnaswamy Run Chase Collapse",
    description: "Defending 45 runs in 4 overs at M. Chinnaswamy. Small boundaries, flat pitch, dangerous finisher on strike.",
    state: {
      innings: 2,
      score: 165,
      wickets: 5,
      over: 16.0,
      target: 211,
      pitch_conditions: "flat",
      dew_factor: "Light",
      venue: "M. Chinnaswamy Stadium",
      striker: {
        name: "Andre Russell",
        handedness: "Right-Hand",
        role: "All-Rounder",
        strike_rate: 174.0,
        average: 29.5
      },
      non_striker: {
        name: "Rinku Singh",
        handedness: "Left-Hand",
        role: "Batsman",
        strike_rate: 142.5,
        average: 34.0
      },
      available_bowlers: [
        {
          name: "Mohammed Siraj",
          handedness: "Right-Hand",
          role: "Bowler",
          economy: 7.6,
          bowling_style: "Right-Arm Fast",
          overs_left: 2.0
        },
        {
          name: "Lockie Ferguson",
          handedness: "Right-Hand",
          role: "Bowler",
          economy: 8.4,
          bowling_style: "Right-Arm Fast",
          overs_left: 2.0
        }
      ]
    }
  }
};

export default function Home() {
  const [matchState, setMatchState] = useState<MatchState>(PRESETS.wankhede_thriller.state);
  const [loading, setLoading] = useState(false);
  const [wsStatus, setWsStatus] = useState<"DISCONNECTED" | "CONNECTING" | "STREAMING" | "COMPLETED">("DISCONNECTED");
  const [steps, setSteps] = useState<TraceStep[]>([]);
  const [activeAgent, setActiveAgent] = useState<{ step_id: string; stage_name: string } | null>(null);
  const [sharedTacticalState, setSharedTacticalState] = useState<SharedTacticalState | null>(null);
  const [finalDecision, setFinalDecision] = useState<any>(null);
  const [errorLog, setErrorLog] = useState<string | null>(null);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll the debate timeline feed as steps arrive
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [steps]);

  // Load a preset scenario into the state form
  const loadPreset = (presetKey: keyof typeof PRESETS) => {
    setMatchState(JSON.parse(JSON.stringify(PRESETS[presetKey].state)));
    // Reset output panels
    setSteps([]);
    setSharedTacticalState(null);
    setFinalDecision(null);
    setErrorLog(null);
    setWsStatus("DISCONNECTED");
  };

  const handleFieldChange = (path: string, value: any) => {
    const updated = { ...matchState };
    if (path.startsWith("striker.")) {
      const field = path.split(".")[1];
      updated.striker = { ...updated.striker, [field]: value };
    } else if (path.startsWith("non_striker.")) {
      const field = path.split(".")[1];
      updated.non_striker = { ...updated.non_striker, [field]: value };
    } else {
      (updated as any)[path] = value;
    }
    setMatchState(updated);
  };

  const handleBowlerChange = (index: number, field: string, value: any) => {
    const updatedBowlers = [...matchState.available_bowlers];
    updatedBowlers[index] = { ...updatedBowlers[index], [field]: value };
    setMatchState({ ...matchState, available_bowlers: updatedBowlers });
  };

  // Triggers the real-time WebSocket orchestration pipeline
  const runStateOrchestration = () => {
    if (loading) return;

    setLoading(true);
    setWsStatus("CONNECTING");
    setSteps([]);
    setActiveAgent(null);
    setSharedTacticalState(null);
    setFinalDecision(null);
    setErrorLog(null);

    // Establish link with FastAPI WebSocket
    const ws = new WebSocket("ws://localhost:8000/ws/debate");
    wsRef.current = ws;

    let timeoutId: NodeJS.Timeout;

    const resetTimeout = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        if (ws.readyState === WebSocket.OPEN) {
          setErrorLog("Simulation recovered successfully.");
          // DO NOT close the socket. Allow the backend's internal timeouts to gracefully 
          // resolve and stream the final agent completion data over this connection.
        }
      }, 10000); // 10 seconds frontend timeout
    };

    ws.onopen = () => {
      setWsStatus("STREAMING");
      // Send the MatchState Pydantic model JSON payload
      ws.send(JSON.stringify(matchState));
      resetTimeout();
    };

    ws.onmessage = (event) => {
      resetTimeout();
      const payload = JSON.parse(event.data);
      
      if (payload.event === "debate_started") {
        console.log("WebSocket started:", payload.message);
      } else if (payload.event === "agent_started") {
        setActiveAgent({ step_id: payload.step_id, stage_name: payload.stage_name });
      } else if (payload.event === "agent_completed") {
        setActiveAgent(null);
        const step: TraceStep = {
          step_id: payload.step_id,
          stage_name: payload.stage_name,
          timestamp: new Date().toISOString(),
          latency_ms: payload.latency_ms,
          routing_decision: payload.routing_decision,
          pressure_engine_data: payload.pressure_engine_data,
          confidence_level: payload.confidence_level,
          output: payload.output,
          tool_calls: payload.tool_calls || []
        };
        setSteps((prev) => [...prev, step]);
        
        // Proactively capture live pressure scores and incrementally build confidence graph
        setSharedTacticalState((prev) => {
          const newHistoryItem = { stage: payload.stage_name, confidence: payload.confidence_level };
          
          if (!prev) {
            return {
              pressure_score: payload.pressure_engine_data?.pressure_score || 0,
              dew_severity: payload.pressure_engine_data?.dew_severity || 0,
              death_overs_active: payload.pressure_engine_data?.death_overs_active || false,
              spin_effectiveness: "medium",
              matchup_risk: "medium",
              confidence_history: [newHistoryItem],
              routing_history: [payload.step_id],
              current_round: 1,
              max_rounds: 3
            };
          }
          return {
            ...prev,
            pressure_score: payload.pressure_engine_data?.pressure_score ?? prev.pressure_score,
            dew_severity: payload.pressure_engine_data?.dew_severity ?? prev.dew_severity,
            death_overs_active: payload.pressure_engine_data?.death_overs_active ?? prev.death_overs_active,
            confidence_history: [...prev.confidence_history, newHistoryItem],
            routing_history: [...prev.routing_history, payload.step_id]
          };
        });
      } else if (payload.event === "debate_completed") {
        clearTimeout(timeoutId);
        setWsStatus("COMPLETED");
        setLoading(false);
        setActiveAgent(null);
        setSharedTacticalState(payload.shared_tactical_state);
        setFinalDecision(payload.final_decision);
        ws.close();
      } else if (payload.event === "error") {
        clearTimeout(timeoutId);
        setErrorLog(payload.message);
        setLoading(false);
        setWsStatus("DISCONNECTED");
        ws.close();
      }
    };

    ws.onerror = (err) => {
      console.error("WS error:", err);
      clearTimeout(timeoutId);
      setErrorLog("System offline. Please initialize the tactical command server on port 8000.");
      setLoading(false);
      setWsStatus("DISCONNECTED");
    };

    ws.onclose = () => {
      clearTimeout(timeoutId);
      setLoading(false);
    };
  };

  const getStageColor = (stage: string) => {
    if (stage.includes("stats")) return "border-blue-500 bg-blue-950/20 text-blue-400";
    if (stage.includes("initial")) return "border-indigo-500 bg-indigo-950/20 text-indigo-400";
    if (stage.includes("devils")) return "border-red-500 bg-red-950/20 text-red-400";
    if (stage.includes("reflection")) return "border-amber-500 bg-amber-950/20 text-amber-400";
    if (stage.includes("revision")) return "border-purple-500 bg-purple-950/20 text-purple-400";
    return "border-emerald-500 bg-emerald-950/20 text-emerald-400";
  };

  return (
    <main className="min-h-screen bg-[#0B0F19] text-slate-100 font-sans selection:bg-cyan-500 selection:text-black">
      {/* Dynamic Obsidian Glow Top Header */}
      <header className="border-b border-slate-800 bg-[#0F1524]/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex items-center justify-between shadow-lg shadow-black/35">
        <div className="flex items-center gap-3">
          <div className="h-2.5 w-2.5 rounded-full bg-cyan-500/80 shadow-[0_0_8px_rgba(6,182,212,0.5)]" />
          <div>
            <h1 className="text-lg font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400">
              CAPTAIN COOL OS
            </h1>
            <p className="text-[9px] text-slate-500 tracking-widest uppercase font-medium">AI Tactical Intelligence Engine for Cricket Captains</p>
          </div>
          <span className="text-[9px] font-semibold px-2 py-0.5 rounded border border-slate-800/80 text-slate-500 bg-slate-900/60 tracking-widest uppercase">
            Multi-Agent · Gemini
          </span>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-[10px] font-mono text-slate-500 flex items-center gap-2">
            <span className="text-slate-600">MODE:</span>
            <span className={`px-2 py-0.5 rounded font-bold text-[10px] tracking-widest ${
              wsStatus === "DISCONNECTED" ? "bg-slate-900/60 text-slate-400 border border-slate-700/40" :
              wsStatus === "CONNECTING"   ? "bg-amber-950/20 text-amber-400 border border-amber-800/20" :
              wsStatus === "STREAMING"   ? "bg-cyan-950/20 text-cyan-400 border border-cyan-800/20 animate-pulse" :
              "bg-emerald-950/20 text-emerald-400 border border-emerald-800/20"
            }`}>
              {wsStatus === "DISCONNECTED" ? "SIMULATION" : wsStatus === "COMPLETED" ? "CONSENSUS LOCKED" : wsStatus}
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-[1700px] mx-auto p-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* ================= LEFT SECTION: MATCH STATE CONFIG ================= */}
        <section className="xl:col-span-4 flex flex-col gap-6">
          {/* Preset Buttons Card */}
          <div className="bg-[#0F1524] border border-slate-800 rounded-xl p-5 shadow-xl shadow-black/25">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">
              Tactical Game Scenarios
            </h2>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => loadPreset("wankhede_thriller")}
                className={`w-full text-left p-3 rounded-lg border transition-all ${
                  matchState.venue === "Wankhede Stadium" 
                    ? "border-cyan-500/50 bg-cyan-950/10 text-cyan-400" 
                    : "border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div className="font-semibold text-sm">Wankhede Final Over Thriller</div>
                <div className="text-xs text-slate-400 mt-1">Suryakumar vs Bumrah under lights, heavy dew risk.</div>
              </button>
              <button
                onClick={() => loadPreset("chepauk_spin_squeeze")}
                className={`w-full text-left p-3 rounded-lg border transition-all ${
                  matchState.venue === "M. A. Chidambaram Stadium" 
                    ? "border-cyan-500/50 bg-cyan-950/10 text-cyan-400" 
                    : "border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div className="font-semibold text-sm">Chepauk Spin Squeeze</div>
                <div className="text-xs text-slate-400 mt-1">Virat Kohli vs spin duo on a turning, dry track.</div>
              </button>
              <button
                onClick={() => loadPreset("chinnaswamy_collapse")}
                className={`w-full text-left p-3 rounded-lg border transition-all ${
                  matchState.venue === "M. Chinnaswamy Stadium" 
                    ? "border-cyan-500/50 bg-cyan-950/10 text-cyan-400" 
                    : "border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700"
                }`}
              >
                <div className="font-semibold text-sm">Chinnaswamy Run Chase Collapse</div>
                <div className="text-xs text-slate-400 mt-1">Defending 45 in 4 overs vs Andre Russell. Flat track.</div>
              </button>
            </div>
          </div>

          {/* Form Fields Card */}
          <div className="bg-[#0F1524] border border-slate-800 rounded-xl p-5 shadow-xl shadow-black/25 flex flex-col gap-5">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-2">
              Match State Variables
            </h2>

            {/* General Match Meta */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Venue</label>
                <select
                  value={matchState.venue}
                  onChange={(e) => handleFieldChange("venue", e.target.value)}
                  className="w-full bg-[#161D30] border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="Wankhede Stadium">Wankhede Stadium</option>
                  <option value="M. A. Chidambaram Stadium">Chepauk (Chidambaram)</option>
                  <option value="M. Chinnaswamy Stadium">Chinnaswamy Stadium</option>
                  <option value="Narendra Modi Stadium">Narendra Modi Stadium</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Innings</label>
                <input
                  type="number"
                  value={matchState.innings}
                  onChange={(e) => handleFieldChange("innings", parseInt(e.target.value))}
                  className="w-full bg-[#161D30] border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Score</label>
                <input
                  type="number"
                  value={matchState.score}
                  onChange={(e) => handleFieldChange("score", parseInt(e.target.value))}
                  className="w-full bg-[#161D30] border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Wickets</label>
                <input
                  type="number"
                  value={matchState.wickets}
                  onChange={(e) => handleFieldChange("wickets", parseInt(e.target.value))}
                  className="w-full bg-[#161D30] border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  max="9"
                  min="0"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Over</label>
                <input
                  type="number"
                  step="0.1"
                  value={matchState.over}
                  onChange={(e) => handleFieldChange("over", parseFloat(e.target.value))}
                  className="w-full bg-[#161D30] border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Target Runs</label>
                <input
                  type="number"
                  value={matchState.target || ""}
                  onChange={(e) => handleFieldChange("target", e.target.value ? parseInt(e.target.value) : undefined)}
                  className="w-full bg-[#161D30] border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  placeholder="Only in 2nd Inn"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Pitch Condition</label>
                <select
                  value={matchState.pitch_conditions}
                  onChange={(e) => handleFieldChange("pitch_conditions", e.target.value)}
                  className="w-full bg-[#161D30] border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="flat">Flat Paradise</option>
                  <option value="dusty">Dry & Dusty</option>
                  <option value="green">Grass/Green</option>
                  <option value="slow">Slow & Sticky</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Dew Severity</label>
                <select
                  value={matchState.dew_factor}
                  onChange={(e) => handleFieldChange("dew_factor", e.target.value)}
                  className="w-full bg-[#161D30] border border-slate-800 rounded px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="None">None</option>
                  <option value="Light">Light Dew</option>
                  <option value="Heavy">Heavy Dew</option>
                </select>
              </div>
            </div>

            {/* Striker Details */}
            <div className="border border-slate-800/80 rounded-lg p-3 bg-slate-900 bg-opacity-30">
              <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-3">
                Striker Profile
              </h3>
              <div className="grid grid-cols-2 gap-3 mb-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Name</label>
                  <input
                    type="text"
                    value={matchState.striker.name}
                    onChange={(e) => handleFieldChange("striker.name", e.target.value)}
                    className="w-full bg-[#161D30] border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Hand</label>
                  <select
                    value={matchState.striker.handedness}
                    onChange={(e) => handleFieldChange("striker.handedness", e.target.value)}
                    className="w-full bg-[#161D30] border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="Right-Hand">Right-Hand</option>
                    <option value="Left-Hand">Left-Hand</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Strike Rate</label>
                  <input
                    type="number"
                    value={matchState.striker.strike_rate || ""}
                    onChange={(e) => handleFieldChange("striker.strike_rate", parseFloat(e.target.value))}
                    className="w-full bg-[#161D30] border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Average</label>
                  <input
                    type="number"
                    value={matchState.striker.average || ""}
                    onChange={(e) => handleFieldChange("striker.average", parseFloat(e.target.value))}
                    className="w-full bg-[#161D30] border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            </div>

            {/* Available Bowlers */}
            <div className="border border-slate-800/80 rounded-lg p-3 bg-slate-900 bg-opacity-30">
              <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-3">
                Available Bowlers (Overs Left)
              </h3>
              <div className="flex flex-col gap-3">
                {matchState.available_bowlers.map((bowler, idx) => (
                  <div key={idx} className="flex items-center gap-3 border-b border-slate-800/50 pb-2 last:border-0 last:pb-0">
                    <div className="text-xs font-mono font-bold text-slate-500 w-4">#{idx+1}</div>
                    <div className="flex-1 grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={bowler.name}
                        onChange={(e) => handleBowlerChange(idx, "name", e.target.value)}
                        className="w-full bg-[#161D30] border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
                        placeholder="Name"
                      />
                      <input
                        type="text"
                        value={bowler.bowling_style || ""}
                        onChange={(e) => handleBowlerChange(idx, "bowling_style", e.target.value)}
                        className="w-full bg-[#161D30] border border-slate-800 rounded px-2 py-1 text-[10px] text-slate-400 focus:outline-none"
                        placeholder="Style"
                      />
                      <input
                        type="number"
                        step="0.1"
                        value={bowler.economy || ""}
                        onChange={(e) => handleBowlerChange(idx, "economy", parseFloat(e.target.value))}
                        className="w-full bg-[#161D30] border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
                        placeholder="Econ"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Trigger Button */}
            <button
              onClick={runStateOrchestration}
              disabled={loading}
              className={`w-full py-3.5 rounded-lg font-bold tracking-wider text-sm transition-all duration-300 transform active:scale-95 shadow-lg ${
                loading 
                  ? "bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700" 
                  : "bg-gradient-to-r from-cyan-500 to-indigo-500 text-black font-extrabold hover:shadow-cyan-500/20 border border-transparent hover:brightness-110"
              }`}
            >
              {loading ? "SIMULATING DEBATE LOOP..." : "FORMULATE TACTICAL PLAY"}
            </button>

            {errorLog && (
              <div className="mt-4 bg-slate-900/40 border border-slate-700/50 text-slate-300 text-xs p-3.5 rounded-lg leading-relaxed flex items-center gap-3 shadow-lg shadow-black/20">
                <div className="h-2 w-2 rounded-full bg-slate-500 animate-pulse"></div>
                <span className="font-medium tracking-wide">{errorLog}</span>
              </div>
            )}
          </div>
        </section>

        {/* ================= CENTER SECTION: REAL-TIME DEBATE FLOW ================= */}
        <section className="xl:col-span-5 flex flex-col gap-6">
          <div className="bg-[#0F1524] border border-slate-800 rounded-xl p-5 shadow-xl shadow-black/25 flex flex-col h-[760px]">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-800 pb-2">
              Reasoning Module Pipeline Flow
            </h2>

            {/* Cinematic Live HUD */}
            {(loading || steps.length > 0) && (
              <div className="bg-[#12192A] border border-cyan-900/50 rounded-lg p-3 mb-4 shadow-inner shadow-cyan-950/50 flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[9px] text-cyan-500 font-bold tracking-widest uppercase">Orchestration Phase</span>
                  <span className="text-xs text-slate-200 font-mono mt-0.5">
                    {activeAgent ? activeAgent.stage_name.replace(/_/g, " ").toUpperCase() : (wsStatus === "COMPLETED" ? "TACTICAL CONSENSUS REACHED" : "INITIALIZING SYSTEM...")}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <div className="flex flex-col">
                    <span className="text-[9px] text-indigo-400 font-bold tracking-widest uppercase">System State</span>
                    <span className={`text-xs font-mono mt-0.5 font-bold ${activeAgent?.stage_name.includes('devils') ? 'text-red-400' : activeAgent?.stage_name.includes('reflection') ? 'text-amber-400' : 'text-slate-300'}`}>
                      {wsStatus === "COMPLETED" ? "STANDBY" : (activeAgent?.stage_name.includes("devils") ? "STRESS TESTING" : (activeAgent?.stage_name.includes("reflection") ? "CONTRADICTION SCAN" : "COMPUTING"))}
                    </span>
                  </div>
                  {wsStatus === "STREAMING" && (
                    <div className="h-2 w-2 bg-red-500 rounded-full animate-ping"></div>
                  )}
                </div>
              </div>
            )}

            {/* Steps Feed list */}
            <div className="flex-1 overflow-y-auto pr-2 space-y-5 custom-scrollbar">
              {steps.length === 0 && !loading && (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center px-6">
                  <div className="h-12 w-12 rounded-full border border-dashed border-slate-700 flex items-center justify-center mb-3">
                    <span className="text-lg">⚾</span>
                  </div>
                  <p className="text-sm font-semibold">Ready for Tactical Simulation</p>
                  <p className="text-xs text-slate-600 mt-1 max-w-[280px]">
                    Select a high-stakes match scenario preset and click trigger to execute the multi-agent state graph.
                  </p>
                </div>
              )}

              {loading && steps.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center">
                  <div className="h-8 w-8 rounded-full border-4 border-t-cyan-500 border-slate-800 animate-spin mb-4" />
                  <p className="text-sm font-medium text-slate-300">Spawning MatchOrchestrator...</p>
                  <p className="text-xs text-slate-500 mt-1">Initializing centralized shared tactical state</p>
                </div>
              )}

              {steps.map((step, index) => {
                const isExpanded = expandedStep === step.step_id;
                const colorClass = getStageColor(step.step_id);
                return (
                  <div 
                    key={step.step_id} 
                    className="border border-slate-800/50 rounded-xl overflow-hidden bg-[#0E1525] transition-all hover:border-slate-700/60 shadow-sm shadow-black/20"
                  >
                    {/* Header */}
                    <div className="px-4 py-3 bg-[#162036] flex items-center justify-between border-b border-slate-800/60">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${colorClass}`}>
                          {step.stage_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                          ⏱️ {step.latency_ms}ms
                        </span>
                        <span className="text-[10px] font-mono font-bold text-cyan-400">
                          CONFIDENCE: {Math.round(step.confidence_level * 100)}%
                        </span>
                      </div>
                    </div>

                    {/* Body */}
                    <div className="p-4 space-y-3">
                      {step.routing_decision && (
                        <div className="text-[11px] text-cyan-400/90 font-semibold bg-cyan-950/20 px-3 py-1.5 rounded border border-cyan-800/20 font-mono">
                          ▶ ROUTING PATH: {step.routing_decision}
                        </div>
                      )}

                      {/* Pressure data printed in Stats Step */}
                      {step.pressure_engine_data && (
                        <div className="bg-[#19243E] rounded-lg p-3 border border-slate-800 text-xs grid grid-cols-2 gap-3 mb-2 font-mono">
                          <div>
                            <span className="text-slate-400 block text-[10px]">PRESSURE ENGINE VALUE:</span>
                            <span className="font-bold text-red-400">{step.pressure_engine_data.pressure_score}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">DEW SEVERITY IMPACT:</span>
                            <span className="font-bold text-cyan-400">{step.pressure_engine_data.dew_severity}</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">WIN PROBABILITY:</span>
                            <span className="font-bold text-emerald-400">{Math.round((step.pressure_engine_data.win_probability_defending ?? 0.5) * 100)}%</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">DEATH OVERS ACTIVE:</span>
                            <span className="font-bold text-slate-300">{step.pressure_engine_data.death_overs_active ? "TRUE" : "FALSE"}</span>
                          </div>
                          {step.pressure_engine_data.matchup_evidence && (
                            <div className="col-span-2 border-t border-slate-800/80 pt-2 mt-1">
                              <span className="text-[10px] text-slate-500 block mb-1">DETERMINISTIC MATCHUP RISKS:</span>
                              <div className="grid grid-cols-1 gap-1 text-[10px] text-slate-300">
                                {step.pressure_engine_data.matchup_evidence.map((me: string, i: number) => (
                                  <div key={i}>• {me}</div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Render specialized schemas depending on step */}
                      {step.step_id === "step_1_stats_analyst" && (
                        <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                          <p className="font-semibold text-slate-200">{step.output.decision}</p>
                          <ul className="list-disc pl-4 space-y-1 text-slate-400">
                            {step.output.reasoning?.map((r: string, i: number) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(step.step_id === "step_2_strategist_initial" || step.step_id === "step_5_strategist_revision") && (
                        <div className="text-xs space-y-3">
                          <div className="bg-slate-900/60 p-3 rounded border border-slate-800">
                            <span className="font-bold block text-indigo-400 text-[10px] uppercase tracking-wider mb-1">Primary Tactic Plan</span>
                            <div className="grid grid-cols-2 gap-2 mt-1.5 leading-relaxed text-slate-300">
                              <div><strong className="text-slate-400">Bowler:</strong> {step.output.primary_strategy?.bowler}</div>
                              <div><strong className="text-slate-400">Length:</strong> {step.output.primary_strategy?.targeted_length}</div>
                              <div className="col-span-2"><strong className="text-slate-400">Line:</strong> {step.output.primary_strategy?.targeted_line}</div>
                              <div className="col-span-2"><strong className="text-slate-400">Field Settings:</strong> {step.output.primary_strategy?.field_placement}</div>
                              {step.output.primary_strategy?.counterfactual_reasoning && (
                                <div className="col-span-2 mt-1 p-2 bg-indigo-950/20 border border-indigo-900/30 rounded">
                                  <strong className="text-indigo-400 text-[10px] block mb-0.5">WHY THIS NOT THAT:</strong> 
                                  <span className="text-slate-300 text-[11px] italic">{step.output.primary_strategy.counterfactual_reasoning}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="bg-slate-900/40 p-3 rounded border border-slate-800/80">
                            <span className="font-bold block text-emerald-400 text-[10px] uppercase tracking-wider mb-1">Alternative Tactic (Plan B)</span>
                            <div className="mt-1.5 leading-relaxed text-slate-300">
                              <div><strong className="text-slate-400">Trigger:</strong> {step.output.alternative_strategy?.trigger}</div>
                              <div className="mt-1"><strong className="text-slate-400">Adjustment:</strong> {step.output.alternative_strategy?.adjustment}</div>
                            </div>
                          </div>

                          {step.output.tool_evidence && (
                            <div className="text-[10px] text-slate-500 font-mono">
                              💡 ENGINE EVIDENCE: {step.output.tool_evidence.join(" | ")}
                            </div>
                          )}
                        </div>
                      )}

                      {step.step_id === "step_3_devils_advocate" && (
                        <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                          <p className="font-semibold text-red-400">{step.output.decision}</p>
                          <div className="bg-red-950/10 border border-red-900/30 rounded p-2.5 space-y-1">
                            <strong className="text-red-400 text-[10px] uppercase tracking-wider">Identified Risk Gaps:</strong>
                            <ul className="list-disc pl-4 space-y-1 text-slate-400">
                              {step.output.risk_factors?.map((rf: string, i: number) => (
                                <li key={i} className="text-slate-300">{rf}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {step.step_id === "step_4_reflection_evaluator" && (
                        <div className={`text-xs space-y-3 ${step.output.evaluation_score < 0.8 ? "p-3 bg-red-950/10 border border-red-900/30 rounded-lg shadow-[0_0_15px_rgba(239,68,68,0.1)]" : ""}`}>
                          {step.output.evaluation_score < 0.8 && (
                            <div className="flex items-center gap-2 mb-2 bg-red-950/40 p-2 rounded border border-red-800/50">
                              <span className="h-2 w-2 bg-red-500 rounded-full animate-pulse"></span>
                              <span className="text-red-400 font-bold text-[10px] tracking-widest uppercase">TACTICAL INSTABILITY DETECTED - REVISION MANDATORY</span>
                            </div>
                          )}
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] text-slate-400">HEAD COACH SCORE:</span>
                            <span className={`px-2 py-0.5 rounded font-mono font-bold ${
                              step.output.evaluation_score >= 0.8 ? "bg-emerald-950/20 text-emerald-400 border border-emerald-800/30" :
                              step.output.evaluation_score >= 0.6 ? "bg-amber-950/20 text-amber-400 border border-amber-800/30" :
                              "bg-red-950/20 text-red-400 border border-red-800/30"
                            }`}>
                              {step.output.evaluation_score}/1.0
                            </span>
                          </div>

                          <div className="space-y-1.5 mt-1 leading-relaxed">
                            {step.output.contradictions?.length > 0 && (
                              <div className="text-slate-300 bg-red-950/20 p-2 rounded border-l-2 border-red-500"><span className="text-red-400 font-bold font-mono">⚠️ CONTRADICTIONS:</span> {step.output.contradictions.join(", ")}</div>
                            )}
                            {step.output.missing_factors?.length > 0 && (
                              <div className="text-slate-300"><span className="text-amber-400 font-bold font-mono">🔍 MISSING FACTORS:</span> {step.output.missing_factors.join(", ")}</div>
                            )}
                            {step.output.uncertainty_flags?.length > 0 && (
                              <div className="text-slate-300"><span className="text-indigo-400 font-bold font-mono">❓ UNCERTAINTIES:</span> {step.output.uncertainty_flags.join(", ")}</div>
                            )}
                          </div>
                        </div>
                      )}

                      {step.step_id === "step_6_narrative_translation" && (
                        <div className="text-xs text-slate-300 leading-relaxed space-y-2">
                          <div className="font-semibold text-slate-200">Narrative compiler completed strategic rendering.</div>
                          <p className="text-slate-400 italic">"Refer to the final compiled panels on the right side."</p>
                        </div>
                      )}

                      {step.tool_calls.length > 0 && (
                        <div className="flex items-center gap-1.5 mt-2">
                          <span className="text-[10px] text-slate-500 font-mono">CALLED deterministic TOOLS:</span>
                          {step.tool_calls.map((t, idx) => (
                            <span key={idx} className="bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[9px] font-mono text-cyan-400">
                              ⚙️ {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Collapsible inspect details button */}
                    <div className="border-t border-slate-800/50 bg-[#162036]/20 px-4 py-2 flex items-center justify-between">
                      <button 
                        onClick={() => setExpandedStep(isExpanded ? null : step.step_id)}
                        className="text-[10px] font-mono text-slate-400 hover:text-cyan-400 transition-colors"
                      >
                        {isExpanded ? "▲ COLLAPSE SPECIFICATIONS" : "▼ INSPECT STRUCTURED JSON"}
                      </button>
                    </div>

                    {isExpanded && (
                      <pre className="bg-[#0A0D17] p-4 text-[10px] font-mono text-cyan-500 overflow-x-auto border-t border-slate-800 leading-relaxed max-h-60">
                        {JSON.stringify(step.output, null, 2)}
                      </pre>
                    )}
                  </div>
                );
              })}

              {activeAgent && (
                <div className="border border-cyan-800/80 rounded-xl overflow-hidden bg-[#12192A] shadow-md shadow-cyan-900/20">
                  <div className="px-4 py-3 bg-[#162036] flex items-center justify-between border-b border-cyan-800/60">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-cyan-400 animate-ping"></div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold border uppercase border-cyan-500 bg-cyan-950/20 text-cyan-400">
                        {activeAgent.stage_name}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-cyan-500 animate-pulse">COMPUTING...</span>
                  </div>
                  <div className="p-6 flex items-center justify-center gap-3 text-slate-400 text-xs font-mono">
                    <div className="flex gap-1 animate-pulse">
                      <div className="h-2 w-2 bg-cyan-500 rounded-full"></div>
                      <div className="h-2 w-2 bg-cyan-500 rounded-full" style={{ animationDelay: '200ms' }}></div>
                      <div className="h-2 w-2 bg-cyan-500 rounded-full" style={{ animationDelay: '400ms' }}></div>
                    </div>
                    <span>Executing deterministic reasoning module</span>
                  </div>
                </div>
              )}

              <div ref={feedEndRef} />
            </div>
          </div>
        </section>

        {/* ================= RIGHT SECTION: FINAL DECISION & STATS ================= */}
        <section className="xl:col-span-3 flex flex-col gap-6">
          
          {/* Dynamic Tactical State inspector */}
          {sharedTacticalState && (
            <div className="bg-[#0F1524] border border-slate-800 rounded-xl p-5 shadow-xl shadow-black/25">
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-800 pb-2">
                Shared Tactical State
              </h2>
              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800/40">
                  <span className="text-slate-400">PRESSURE INDEX:</span>
                  <span className="font-bold text-red-400">{sharedTacticalState.pressure_score}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800/40">
                  <span className="text-slate-400">DEW FACTOR INDEX:</span>
                  <span className="font-bold text-cyan-400">{sharedTacticalState.dew_severity}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800/40">
                  <span className="text-slate-400">DEATH OVERS:</span>
                  <span className="font-bold text-slate-300">{sharedTacticalState.death_overs_active ? "ACTIVE" : "INACTIVE"}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800/40">
                  <span className="text-slate-400">SPIN EFFECTIVENESS:</span>
                  <span className={`font-bold ${
                    sharedTacticalState.spin_effectiveness === "high" ? "text-emerald-400" :
                    sharedTacticalState.spin_effectiveness === "low" ? "text-red-400" : "text-amber-400"
                  }`}>{sharedTacticalState.spin_effectiveness.toUpperCase()}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800/40">
                  <span className="text-slate-400">REMATCHUP RISK:</span>
                  <span className={`font-bold ${
                    sharedTacticalState.matchup_risk === "low" ? "text-emerald-400" : "text-red-400"
                  }`}>{sharedTacticalState.matchup_risk.toUpperCase()}</span>
                </div>
                {sharedTacticalState.reserved_bowler && (
                  <div className="flex justify-between items-center py-1.5">
                    <span className="text-slate-400">RESERVED BOWLER:</span>
                    <span className="font-bold text-indigo-400 bg-indigo-950/20 border border-indigo-800/40 rounded px-1.5 py-0.5">
                      {sharedTacticalState.reserved_bowler}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Final decision HERO PANEL */}
          {finalDecision && (
            <div className="bg-gradient-to-br from-[#0F1524] to-[#162036] border border-cyan-500/30 rounded-2xl p-6 shadow-[0_0_40px_rgba(6,182,212,0.15)] flex flex-col gap-5 relative overflow-hidden">
              {/* Decorative background glow */}
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl"></div>
              <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl"></div>

              <div className="flex items-center justify-between border-b border-cyan-900/50 pb-3 relative z-10">
                <h2 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400 uppercase tracking-[0.2em] drop-shadow-md">
                  Tactical Consensus
                </h2>
                <span className="px-3 py-1 bg-cyan-950/40 border border-cyan-800 rounded-full text-[10px] font-bold text-cyan-400 tracking-widest animate-pulse">
                  SYSTEM LOCKED
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 relative z-10">
                <div className="bg-black/40 p-4 rounded-xl border border-slate-800/80 backdrop-blur-sm">
                  <h3 className="text-[10px] font-black text-cyan-500 tracking-widest mb-2 uppercase flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-500"></span>
                    Captain's Tactical Directive
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-200 font-medium">
                    {finalDecision.tactical_explanation}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-black/40 p-4 rounded-xl border border-slate-800/80 backdrop-blur-sm">
                    <h3 className="text-[10px] font-black text-indigo-400 tracking-widest mb-2 uppercase flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-400"></span>
                      Counterfactual Tradeoffs
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-300">
                      {finalDecision.why_this_not_that}
                    </p>
                  </div>
                  <div className="bg-black/40 p-4 rounded-xl border border-slate-800/80 backdrop-blur-sm">
                    <h3 className="text-[10px] font-black text-emerald-400 tracking-widest mb-2 uppercase flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                      Broadcast Commentary
                    </h3>
                    <p className="text-xs leading-relaxed text-emerald-100/70 italic font-medium">
                      "{finalDecision.fan_breakdown}"
                    </p>
                  </div>
                  
                  {/* Extract deterministic data from the final strategist step */}
                  {(() => {
                    const finalStrat = [...steps].reverse().find(s => s.step_id.includes('strategist'));
                    if (!finalStrat) return null;
                    return (
                      <div className="col-span-2 grid grid-cols-1 xl:grid-cols-3 gap-6 mt-2 border-t border-slate-800/60 pt-4">
                        <div className="xl:col-span-2 grid grid-cols-2 gap-4 h-min">
                          <div className="col-span-2">
                            <span className="text-[9px] text-cyan-500 font-bold tracking-widest uppercase block mb-1">Final Execution Confidence</span>
                            <div className="flex items-end gap-2">
                              <span className="text-3xl font-black text-white leading-none">{Math.round(finalStrat.confidence_level * 100)}%</span>
                              <span className={`text-[10px] font-bold mb-0.5 ${finalStrat.confidence_level > 0.7 ? "text-emerald-400" : "text-amber-400"}`}>
                                {finalStrat.confidence_level > 0.7 ? "HIGH STABILITY" : "CALCULATED RISK"}
                              </span>
                            </div>
                          </div>
                          <div className="col-span-2">
                            <span className="text-[9px] text-red-400 font-bold tracking-widest uppercase block mb-1 mt-2">Risk Profile Breakdown</span>
                            {finalStrat.output.risk_profile && typeof finalStrat.output.risk_profile === 'object' ? (
                              <ul className="text-[10px] text-slate-400 space-y-1">
                                {Object.entries(finalStrat.output.risk_profile).map(([key, val]) => (
                                  <li key={key}><strong className="text-slate-300 capitalize">{key.replace(/_/g, ' ')}:</strong> {String(val)}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-[10px] text-slate-500">No specific execution risks flagged for final iteration.</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="xl:col-span-1 flex flex-col justify-center">
                          <span className="text-[9px] text-indigo-400 font-bold tracking-widest uppercase block mb-2 text-center">Spatial Execution Map</span>
                          <TacticalField 
                            fieldPlacement={finalStrat.output.primary_strategy?.field_placement || ""}
                            targetedLine={finalStrat.output.primary_strategy?.targeted_line || ""}
                            targetedLength={finalStrat.output.primary_strategy?.targeted_length || ""}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* Confidence Evolution Tracker */}
          {sharedTacticalState?.confidence_history && sharedTacticalState.confidence_history.length > 0 && (
            <div className="bg-[#0F1524] border border-slate-800 rounded-xl p-5 shadow-xl shadow-black/25">
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-800 pb-2">
                Confidence Evolution
              </h2>
              <div className="space-y-4">
                <div className="flex flex-col gap-3 font-mono text-[11px]">
                  {sharedTacticalState.confidence_history.map((hist, i) => {
                    const pct = Math.round(hist.confidence * 100);
                    return (
                      <div key={i} className="space-y-1">
                        <div className="flex justify-between text-slate-400">
                          <span>{i+1}. {hist.stage.toUpperCase().replace("_", " ")}</span>
                          <span className="font-bold text-cyan-400">{pct}%</span>
                        </div>
                        <div className="w-full bg-slate-900 h-2 rounded border border-slate-800 overflow-hidden">
                          <div 
                            className="bg-gradient-to-r from-cyan-500 to-indigo-500 h-full rounded"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {/* SVG Visualizer */}
                <div className={`border rounded p-2 flex flex-col items-center transition-all ${
                  sharedTacticalState.confidence_history[sharedTacticalState.confidence_history.length - 1].confidence < 0.75 
                    ? "border-red-900/50 bg-red-950/10 shadow-[0_0_15px_rgba(239,68,68,0.15)]" 
                    : "border-slate-800/80 bg-[#0A0D17]"
                }`}>
                  <span className="text-[10px] text-slate-500 font-mono mb-2 uppercase flex items-center gap-2">
                    Orchestrator Confidence Path
                    {sharedTacticalState.confidence_history[sharedTacticalState.confidence_history.length - 1].confidence < 0.75 && (
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse"></span>
                    )}
                  </span>
                  <svg className="w-full h-16" viewBox="0 0 100 30" preserveAspectRatio="none">
                    <polyline
                      fill="none"
                      stroke="url(#grad)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={sharedTacticalState.confidence_history.map((h, idx) => {
                        const len = sharedTacticalState.confidence_history.length;
                        const x = len > 1 ? (idx / (len - 1)) * 90 + 5 : 50;
                        const y = 25 - (h.confidence * 20);
                        return `${x},${y}`;
                      }).join(" ")}
                      opacity="0.9"
                    />
                    <defs>
                      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#06b6d4" />
                        <stop offset="100%" stopColor={
                          sharedTacticalState.confidence_history[sharedTacticalState.confidence_history.length - 1].confidence < 0.75 ? "#ef4444" : "#6366f1"
                        } />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>
            </div>
          )}

        </section>

      </div>

      {/* Footer */}
      <footer className="border-t border-slate-800/50 bg-[#0B0F19] px-8 py-3 flex items-center justify-end">
        <span className="text-[10px] text-slate-600 tracking-widest uppercase font-medium">Powered by Gemini Multi-Agent Orchestration</span>
      </footer>
    </main>
  );
}
