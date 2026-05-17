from agents.base import BaseAgent
from shared.schemas import MatchState, TacticalDecision, SharedTacticalState, AgentResponse, ReflectionEvaluation
import json

class StrategistAgent(BaseAgent):
    def __init__(self):
        system_instruction = (
            "You are the Lead Strategist on an elite IPL franchise. Your job is to synthesize "
            "match state, quantitative matchups, and deterministic metrics into a highly precise, actionable tactical play. "
            "You MUST return a structured TacticalDecision object containing a primary strategy "
            "(specifying bowler, targeted line/length, exact field settings, and 'why-this-not-that' counterfactual reasoning), "
            "alternative plan B adjustments, confidence, uncertainty factors, and tool evidence. "
            "Do not output natural language directly; only output the strictly validated JSON. "
            "You must use extremely realistic IPL tactical language (e.g., 'hard length pace-off', 'wide yorker trapping cover', "
            "'third man inside the circle'). Ensure your confidence score dynamically respects the pressure and matchup risks."
        )
        super().__init__("Strategist", system_instruction, TacticalDecision)

    def formulate_tactic(self, match_state: MatchState, stats_response: AgentResponse, tactical_state: SharedTacticalState) -> TacticalDecision:
        """
        Formulates an initial TacticalDecision using stats feedback and central tactical state data.
        """
        prompt = f"""
Formulate an initial tactical play for the current Match State.

### MATCH STATE ###
- Score: {match_state.score}/{match_state.wickets} after {match_state.over} overs
- Pitch: {match_state.pitch_conditions} | Dew: {match_state.dew_factor}
- Venue: {match_state.venue}
- Striker: {match_state.striker.name} ({match_state.striker.handedness})
- Non-Striker: {match_state.non_striker.name}

### STATS ANALYST QUANTITATIVE RECOMMENDATIONS ###
- Decision: {stats_response.decision}
- Reasoning: {', '.join(stats_response.reasoning)}

### SHARED TACTICAL STATE (DETERMINISTIC METRICS) ###
- Pressure Score: {tactical_state.pressure_score}
- Dew Severity: {tactical_state.dew_severity}
- Death Overs Active: {tactical_state.death_overs_active}
- Spin Effectiveness: {tactical_state.spin_effectiveness}
- Matchup Risk: {tactical_state.matchup_risk}
- Reserved Bowler: {tactical_state.reserved_bowler}

Design your comprehensive TacticalDecision. Be extremely specific about field placements (e.g., deep square leg, short third man) and bowling lines (e.g., 5th stump channel, wide blockhole). 
In your `primary_strategy` dict, include a `counterfactual_reasoning` key explaining WHY you chose this over the obvious alternative (e.g., 'Why pace-off over hard length?' or 'Why left-arm spin held back?').
"""
        return self.generate(prompt)

    def revise_tactic(
        self, 
        match_state: MatchState, 
        original_tactic: TacticalDecision, 
        critique: AgentResponse, 
        reflection: ReflectionEvaluation,
        tactical_state: SharedTacticalState
    ) -> TacticalDecision:
        """
        Revises the TacticalDecision after digesting the Devil's Advocate's challenges and the Coach's Reflection evaluation.
        """
        prompt = f"""
You are the Strategist. You must revise your initial tactical play in response to the Devil's Advocate critique and the Head Coach's Reflection Evaluation.

### MATCH STATE ###
- Score: {match_state.score}/{match_state.wickets} after {match_state.over} overs
- Venue: {match_state.venue}

### SHARED TACTICAL STATE (DETERMINISTIC METRICS) ###
- Pressure Score: {tactical_state.pressure_score}
- Dew Severity: {tactical_state.dew_severity}
- Death Overs Active: {tactical_state.death_overs_active}
- Matchup Risk: {tactical_state.matchup_risk}

### ORIGINAL STRATEGY PROPOSAL ###
{original_tactic.model_dump_json(indent=2)}

### DEVIL'S ADVOCATE CRITIQUE ###
- Weaknesses identified: {critique.decision}
- Risk Factors Flagged: {', '.join(critique.risk_factors)}

### REFLECTION EVALUATION (COACH REVIEWS) ###
- Evaluation Score: {reflection.evaluation_score}
- Contradictions: {', '.join(reflection.contradictions)}
- Missing Factors: {', '.join(reflection.missing_factors)}
- Uncertainty Flags: {', '.join(reflection.uncertainty_flags)}
- Recommended Action: {reflection.recommended_action}

Revise your strategy. You MUST visibly adapt! Do not just repeat the original plan.
- If the wide blockhole is risky due to dew, pivot to pace-off hard lengths or body-line bouncers.
- Adjust fielders to mitigate the specific boundary-dimension risks identified.
- In your `primary_strategy` dict, explain your adaptation in a `counterfactual_reasoning` key (e.g. 'Why we abandoned the yorker for the slower bouncer').
- Your confidence must recover, but reflect the tactical compromises made.
"""
        return self.generate(prompt)

    def _mock_fallback(self, prompt: str, error_msg: str) -> TacticalDecision:
        return TacticalDecision(
            primary_strategy={
                "bowler": "Jasprit Bumrah",
                "targeted_line": "Outside off stump, 5th stump channel",
                "targeted_length": "Hard length pace-off cutters",
                "field_placement": "Deep point on the boundary, deep square leg back. Third man inside the circle.",
                "counterfactual_reasoning": "Why pace-off cutters instead of yorkers? The 0.85 heavy dew factor flagged by the Devil's Advocate makes executing wet-ball yorkers suicidal against Suryakumar Yadav. Hard length cutters force him to generate his own pace."
            },
            alternative_strategy={
                "trigger": "If batsman shuffles deeply across off-stump to sweep",
                "adjustment": "Spear a 145km/h yorker straight into the base of leg-stump."
            },
            confidence=0.82,
            uncertainty=[
                f"Note: Running in fallback mode ({error_msg})",
                "Dew slickness might reduce Bumrah's ability to locate the blockhole perfectly on consecutive balls.",
                "Suryakumar Yadav's strong wristwork allows him to flick off-side deliveries over the leg-side boundary."
            ],
            risk_profile={
                "wet_ball_risk": "High (wet outfield reduces spinner grip, forcing pacer reliance)",
                "boundary_dimensions": "Low (long-off boundary is 74m, well-suited for catching wide-sliced shots)",
                "execution_complexity": "Medium (requires precise pace variations without losing grip)"
            },
            expected_outcomes=[
                "Single or dot ball on 4 out of 6 deliveries.",
                "High probability of slicing a wide yorker to cover sweeper for a catch."
            ],
            tool_evidence=[
                "Venue record: Wankhede historically favors pacer death overs.",
                "Matchup record: Striker has 125.0 SR and 4 dismissals against Jasprit Bumrah."
            ]
        )
