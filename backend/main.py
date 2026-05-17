from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Dict, Any
import json
import asyncio
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

from shared.schemas import MatchState, DebateTrace, TraceStep, PlayerProfile
from orchestrator.engine import MatchOrchestrator

app = FastAPI(
    title="Captain Cool OS API",
    description="Real-time multi-agent IPL tactical intelligence orchestration backend",
    version="1.0.0"
)

# Configure CORS for Next.js frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For hackathon ease; lock down in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize the global MatchOrchestrator brain
orchestrator = MatchOrchestrator()

# Preloaded high-stakes Match State presets for rapid 1-click testing
PRESETS = {
    "wankhede_thriller": {
        "title": "Wankhede Final Over Thriller",
        "description": "Defending 15 runs in the final over at Wankhede Stadium. Hard-hitting batsman on strike, heavy dew.",
        "state": {
            "innings": 2,
            "score": 192,
            "wickets": 6,
            "over": 19.0,
            "target": 207,
            "pitch_conditions": "flat",
            "dew_factor": "Heavy",
            "venue": "Wankhede Stadium",
            "striker": {
                "name": "Suryakumar Yadav",
                "handedness": "Right-Hand",
                "role": "Batsman",
                "strike_rate": 185.7,
                "average": 43.2
            },
            "non_striker": {
                "name": "MS Dhoni",
                "handedness": "Right-Hand",
                "role": "Wicketkeeper",
                "strike_rate": 185.0,
                "average": 39.5
            },
            "available_bowlers": [
                {
                    "name": "Jasprit Bumrah",
                    "handedness": "Right-Hand",
                    "role": "Bowler",
                    "economy": 6.2,
                    "bowling_style": "Right-Arm Fast",
                    "overs_left": 1.0
                },
                {
                    "name": "Ravindra Jadeja",
                    "handedness": "Left-Hand",
                    "role": "All-Rounder",
                    "economy": 6.8,
                    "bowling_style": "Left-Arm Orthodox",
                    "overs_left": 1.0
                },
                {
                    "name": "Rashid Khan",
                    "handedness": "Right-Hand",
                    "role": "Bowler",
                    "economy": 7.1,
                    "bowling_style": "Right-Arm Legbreak",
                    "overs_left": 1.0
                }
            ]
        }
    },
    "chepauk_spin_squeeze": {
        "title": "Chepauk Spin Squeeze",
        "description": "Defending a low total in the 12th over at M. A. Chidambaram Stadium. Pitch is spinning square, no dew.",
        "state": {
            "innings": 2,
            "score": 75,
            "wickets": 3,
            "over": 11.0,
            "target": 145,
            "pitch_conditions": "dusty",
            "dew_factor": "None",
            "venue": "M. A. Chidambaram Stadium",
            "striker": {
                "name": "Virat Kohli",
                "handedness": "Right-Hand",
                "role": "Batsman",
                "strike_rate": 138.5,
                "average": 51.4
            },
            "non_striker": {
                "name": "Rohit Sharma",
                "handedness": "Right-Hand",
                "role": "Batsman",
                "strike_rate": 135.0,
                "average": 31.2
            },
            "available_bowlers": [
                {
                    "name": "Ravindra Jadeja",
                    "handedness": "Left-Hand",
                    "role": "All-Rounder",
                    "economy": 6.4,
                    "bowling_style": "Left-Arm Orthodox",
                    "overs_left": 3.0
                },
                {
                    "name": "Rashid Khan",
                    "handedness": "Right-Hand",
                    "role": "Bowler",
                    "economy": 6.8,
                    "bowling_style": "Right-Arm Legbreak",
                    "overs_left": 2.0
                },
                {
                    "name": "Jasprit Bumrah",
                    "handedness": "Right-Hand",
                    "role": "Bowler",
                    "economy": 6.1,
                    "bowling_style": "Right-Arm Fast",
                    "overs_left": 2.0
                }
            ]
        }
    }
}

@app.get("/api/presets")
def get_presets() -> Dict[str, Any]:
    """
    Returns pre-loaded cricket match scenarios to make hackathon testing instant.
    """
    return PRESETS

@app.post("/api/simulate")
async def simulate(match_state: MatchState) -> DebateTrace:
    """
    HTTP POST endpoint to run a full multi-agent simulation synchronously.
    """
    try:
        trace = await orchestrator.run_simulation(match_state)
        return trace
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Simulation failed: {str(e)}")

@app.websocket("/ws/debate")
async def websocket_debate(websocket: WebSocket):
    """
    WebSocket endpoint that receives a MatchState JSON and streams the agent
    traces step-by-step as they execute.
    """
    await websocket.accept()
    print("WebSocket client connected.")
    
    try:
        while True:
            # Wait for match state request
            data = await websocket.receive_text()
            try:
                payload = json.loads(data)
                match_state = MatchState.model_validate(payload)
            except Exception as e:
                await websocket.send_text(json.dumps({
                    "event": "error",
                    "message": f"Invalid MatchState schema: {str(e)}"
                }))
                continue

            # Notify start of debate pipeline
            await websocket.send_text(json.dumps({
                "event": "debate_started",
                "message": "MatchOrchestrator has initialized Captain Cool OS state graph."
            }))

            # Async callback to notify when an agent begins execution
            async def step_started_callback(step_id: str, stage_name: str):
                await websocket.send_text(json.dumps({
                    "event": "agent_started",
                    "step_id": step_id,
                    "stage_name": stage_name,
                    "timestamp": datetime.utcnow().isoformat() + "Z"
                }))
                await asyncio.sleep(0.05)

            # Async callback to stream completed steps back to frontend
            async def step_callback(step: TraceStep):
                await websocket.send_text(json.dumps({
                    "event": "agent_completed",
                    "step_id": step.step_id,
                    "stage_name": step.stage_name,
                    "latency_ms": step.latency_ms,
                    "tool_calls": step.tool_calls,
                    "routing_decision": step.routing_decision,
                    "pressure_engine_data": step.pressure_engine_data,
                    "confidence_level": step.confidence_level,
                    "output": step.output
                }))
                # Yield control back to event loop so message is sent immediately
                await asyncio.sleep(0.05)

            try:
                # Trigger the simulation with our callbacks
                final_trace = await orchestrator.run_simulation(
                    match_state, 
                    on_step_completed=step_callback,
                    on_step_started=step_started_callback
                )
                
                # Notify completion of the debate loop
                await websocket.send_text(json.dumps({
                    "event": "debate_completed",
                    "trace_id": final_trace.trace_id,
                    "shared_tactical_state": json.loads(final_trace.shared_tactical_state.model_dump_json()),
                    "final_decision": final_trace.final_decision,
                    "message": "Strategic play formulated successfully!"
                }))
                
            except Exception as e:
                await websocket.send_text(json.dumps({
                    "event": "error",
                    "message": f"Simulation interrupted: {str(e)}"
                }))

    except WebSocketDisconnect:
        print("WebSocket client disconnected.")
    except Exception as e:
        print(f"WebSocket encounter unexpected error: {e}")
