import time
import uuid
import os
import json
from datetime import datetime
from typing import List, Callable, Optional, Any, Dict

from shared.schemas import (
    MatchState, SharedTacticalState, TacticalDecision, 
    ReflectionEvaluation, NarrativeCommentary, TraceStep, DebateTrace, AgentResponse
)
from agents.stats_analyst import StatsAnalystAgent
from agents.strategist import StrategistAgent
from agents.devils_advocate import DevilsAdvocateAgent
from agents.reflection import ReflectionAgent
from agents.narrative_layer import NarrativeLayer

from tools.pressure_engine import (
    calculate_pressure_score, calculate_dew_impact, 
    calculate_win_probability, calculate_matchup_risk, 
    calculate_spin_effectiveness
)

class MatchOrchestrator:
    def __init__(self):
        # Initialize the advanced reasoning modules and narrative translator
        self.stats_analyst = StatsAnalystAgent()
        self.strategist = StrategistAgent()
        self.devils_advocate = DevilsAdvocateAgent()
        self.reflection_evaluator = ReflectionAgent()
        self.narrative_layer = NarrativeLayer()

    async def run_simulation(
        self, 
        match_state: MatchState, 
        on_step_completed: Optional[Callable[[TraceStep], Any]] = None,
        on_step_started: Optional[Callable[[str, str], Any]] = None
    ) -> DebateTrace:
        """
        Executes a dynamic, stateful multi-agent debate simulation.
        Optionally streams traces back in real-time over WebSocket callbacks.
        """
        trace_id = f"trace_{int(time.time())}_{str(uuid.uuid4())[:8]}"
        timestamp_str = datetime.utcnow().isoformat() + "Z"
        
        print(f"[{trace_id}] Activating MatchOrchestrator state machine...")
        steps: List[TraceStep] = []

        # --- DETERMINISTIC COMPUTATION LAYER ---
        # Calculate quantitative facts BEFORE spawning LLM reasoning modules
        p_score = calculate_pressure_score(match_state)
        d_severity = calculate_dew_impact(match_state.dew_factor, match_state.venue)
        win_prob = calculate_win_probability(match_state)
        death_overs = match_state.over >= 15.0
        spin_eff = calculate_spin_effectiveness(match_state.pitch_conditions, match_state.venue)
        
        # Determine the optimal bowler matchup based on minimum matchup risk
        best_bowler = None
        min_risk = 999.0
        matchup_evidence = []
        for bowler in match_state.available_bowlers:
            risk = calculate_matchup_risk(match_state.striker.name, bowler.name)
            matchup_evidence.append(f"{bowler.name} risk score: {round(risk, 2)}")
            if risk < min_risk:
                min_risk = risk
                best_bowler = bowler.name

        # Spawn the mutable, centralized Shared Tactical State
        tactical_state = SharedTacticalState(
            pressure_score=p_score,
            dew_severity=d_severity,
            death_overs_active=death_overs,
            spin_effectiveness=spin_eff,
            matchup_risk="high" if min_risk > 0.7 else "low" if min_risk < 0.4 else "medium",
            reserved_bowler=best_bowler,
            confidence_history=[],
            routing_history=[]
        )

        pressure_engine_data = {
            "pressure_score": p_score,
            "dew_severity": d_severity,
            "win_probability_defending": round(win_prob, 2),
            "death_overs_active": death_overs,
            "matchup_evidence": matchup_evidence
        }

        # --- STAGE 1: Stats Analyst Lookup ---
        if on_step_started:
            await on_step_started("step_1_stats_analyst", "Stats Analyst Lookup")
        t0 = time.time()
        print(f"[{trace_id}] Routing: Stats Analyst Lookup...")
        stats_response = self.stats_analyst.analyze(match_state)
        latency = int((time.time() - t0) * 1000)
        
        tactical_state.routing_history.append("stats_analyst_lookup")
        tactical_state.confidence_history.append({
            "stage": "stats_analyst",
            "confidence": stats_response.confidence
        })

        step1 = TraceStep(
            step_id="step_1_stats_analyst",
            stage_name="Stats Analyst Lookup",
            timestamp=datetime.utcnow().isoformat() + "Z",
            latency_ms=latency,
            routing_decision="Query statistical databases",
            pressure_engine_data=pressure_engine_data,
            confidence_level=stats_response.confidence,
            output=json.loads(stats_response.model_dump_json()),
            tool_calls=stats_response.tool_calls_used
        )
        steps.append(step1)
        if on_step_completed:
            await on_step_completed(step1)

        # --- STAGE 2: Formulate Initial Play ---
        if on_step_started:
            await on_step_started("step_2_strategist_initial", "Formulate Initial Play")
        t0 = time.time()
        print(f"[{trace_id}] Routing: Formulate Initial Play...")
        initial_tactic = self.strategist.formulate_tactic(match_state, stats_response, tactical_state)
        latency = int((time.time() - t0) * 1000)

        tactical_state.routing_history.append("initial_strategy")
        tactical_state.confidence_history.append({
            "stage": "initial_strategy",
            "confidence": initial_tactic.confidence
        })

        step2 = TraceStep(
            step_id="step_2_strategist_initial",
            stage_name="Formulate Initial Play",
            timestamp=datetime.utcnow().isoformat() + "Z",
            latency_ms=latency,
            routing_decision="Trigger initial strategist reasoning",
            pressure_engine_data=None,
            confidence_level=initial_tactic.confidence,
            output=json.loads(initial_tactic.model_dump_json()),
            tool_calls=[]
        )
        steps.append(step2)
        if on_step_completed:
            await on_step_completed(step2)

        # --- STAGE 3: Critical Challenge (Devil's Advocate) ---
        if on_step_started:
            await on_step_started("step_3_devils_advocate", "Critical Challenge")
        t0 = time.time()
        print(f"[{trace_id}] Routing: Critical Challenge...")
        critique = self.devils_advocate.critique(match_state, initial_tactic)
        latency = int((time.time() - t0) * 1000)

        # Critique stresses the strategist's confidence
        challenged_confidence = round(max(initial_tactic.confidence - 0.25, 0.45), 2)
        tactical_state.routing_history.append("devil_challenge")
        tactical_state.confidence_history.append({
            "stage": "devil_challenge",
            "confidence": challenged_confidence
        })

        step3 = TraceStep(
            step_id="step_3_devils_advocate",
            stage_name="Critical Challenge",
            timestamp=datetime.utcnow().isoformat() + "Z",
            latency_ms=latency,
            routing_decision="Route to Devil's Advocate for pressure stress-testing",
            pressure_engine_data=None,
            confidence_level=critique.confidence,
            output=json.loads(critique.model_dump_json()),
            tool_calls=[]
        )
        steps.append(step3)
        if on_step_completed:
            await on_step_completed(step3)

        # --- STAGE 4: Mediate & Evaluate (Reflection Agent) ---
        if on_step_started:
            await on_step_started("step_4_reflection_evaluator", "Mediate & Evaluate")
        t0 = time.time()
        print(f"[{trace_id}] Routing: Mediate & Evaluate...")
        reflection = self.reflection_evaluator.evaluate(match_state, initial_tactic, critique)
        latency = int((time.time() - t0) * 1000)

        tactical_state.routing_history.append("reflection_review")
        tactical_state.confidence_history.append({
            "stage": "reflection_review",
            "confidence": reflection.evaluation_score
        })

        step4 = TraceStep(
            step_id="step_4_reflection_evaluator",
            stage_name="Mediate & Evaluate",
            timestamp=datetime.utcnow().isoformat() + "Z",
            latency_ms=latency,
            routing_decision="Route to Head Coach Reflection Module for contradiction checks",
            pressure_engine_data=None,
            confidence_level=reflection.evaluation_score,
            output=json.loads(reflection.model_dump_json()),
            tool_calls=[]
        )
        steps.append(step4)
        if on_step_completed:
            await on_step_completed(step4)

        # --- STAGE 5: DYNAMIC ROUTING ENGINE (Escalation & Revision) ---
        # Execute revision if coach recommends it, pressure is heavy, or confidence has collapsed
        should_escalate = (
            reflection.recommended_action == "revise_strategy" or 
            p_score > 0.65 or 
            initial_tactic.confidence < 0.75
        )

        final_decision_obj: TacticalDecision
        if should_escalate:
            if on_step_started:
                await on_step_started("step_5_strategist_revision", "Strategist Revision Loop")
            t0 = time.time()
            print(f"[{trace_id}] Routing: Trigger Strategist Revision Loop...")
            revised_tactic = self.strategist.revise_tactic(
                match_state, initial_tactic, critique, reflection, tactical_state
            )
            latency = int((time.time() - t0) * 1000)
            
            tactical_state.routing_history.append("strategist_revision")
            tactical_state.confidence_history.append({
                "stage": "final_strategy",
                "confidence": revised_tactic.confidence
            })
            final_decision_obj = revised_tactic

            step5 = TraceStep(
                step_id="step_5_strategist_revision",
                stage_name="Strategist Revision Loop",
                timestamp=datetime.utcnow().isoformat() + "Z",
                latency_ms=latency,
                routing_decision="Escalation active: revision triggered to resolve plan exposures",
                pressure_engine_data={
                    "escalation_reason": f"Pressure: {p_score} > 0.65 OR Action: {reflection.recommended_action}"
                },
                confidence_level=revised_tactic.confidence,
                output=json.loads(revised_tactic.model_dump_json()),
                tool_calls=[]
            )
        else:
            print(f"[{trace_id}] Routing: Bypass Revision (Strategy Approved)...")
            tactical_state.routing_history.append("strategy_approved")
            tactical_state.confidence_history.append({
                "stage": "final_strategy",
                "confidence": initial_tactic.confidence
            })
            final_decision_obj = initial_tactic

            step5 = TraceStep(
                step_id="step_5_strategy_approved",
                stage_name="Strategy Auto-Approval",
                timestamp=datetime.utcnow().isoformat() + "Z",
                latency_ms=0,
                routing_decision="Bypassed revision: initial strategy approved without escalation",
                pressure_engine_data=None,
                confidence_level=initial_tactic.confidence,
                output={"status": "Approved directly. No revisions requested by Reflection Agent."},
                tool_calls=[]
            )
            
        steps.append(step5)
        if on_step_completed:
            await on_step_completed(step5)

        # --- STAGE 6: Commentary Translation (Narrative Layer) ---
        if on_step_started:
            await on_step_started("step_6_narrative_translation", "Narrative Translation Layer")
        t0 = time.time()
        print(f"[{trace_id}] Routing: Commentary Translation...")
        narrative_output = self.narrative_layer.formulate_narrative(match_state, final_decision_obj)
        latency = int((time.time() - t0) * 1000)

        tactical_state.routing_history.append("narrative_translation")

        step6 = TraceStep(
            step_id="step_6_narrative_translation",
            stage_name="Narrative Translation Layer",
            timestamp=datetime.utcnow().isoformat() + "Z",
            latency_ms=latency,
            routing_decision="Convert structured decision matrix into captain narrative",
            pressure_engine_data=None,
            confidence_level=final_decision_obj.confidence,
            output=json.loads(narrative_output.model_dump_json()),
            tool_calls=[]
        )
        steps.append(step6)
        if on_step_completed:
            await on_step_completed(step6)

        # Create the comprehensive chronological Debate Trace
        final_trace = DebateTrace(
            trace_id=trace_id,
            timestamp=timestamp_str,
            match_state=match_state,
            shared_tactical_state=tactical_state,
            steps=steps,
            final_decision=json.loads(narrative_output.model_dump_json())
        )

        # Log trace to traces/ directory for persistence
        self._write_trace_to_file(final_trace)

        return final_trace

    def _write_trace_to_file(self, trace: DebateTrace):
        try:
            traces_dir = "/Volumes/Vedant/GDG Cricket/captain-cool-os/traces"
            os.makedirs(traces_dir, exist_ok=True)
            
            filepath = os.path.join(traces_dir, f"{trace.trace_id}.json")
            with open(filepath, "w") as f:
                f.write(trace.model_dump_json(indent=2))
            print(f"Successfully saved execution trace to {filepath}")
        except Exception as e:
            print(f"Error saving trace to file: {e}")
