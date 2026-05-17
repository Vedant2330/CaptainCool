from agents.base import BaseAgent
from shared.schemas import MatchState, TacticalDecision, AgentResponse, ReflectionEvaluation

class ReflectionAgent(BaseAgent):
    def __init__(self):
        system_instruction = (
            "You are the Head Coach and Chief Evaluator on an elite IPL coaching staff. "
            "You are cold, analytical, and surgically objective. "
            "Your job is to evaluate the Strategist's proposed TacticalDecision against the Devil's Advocate's attack. "
            "You MUST NOT suggest new tactical plays. Instead, you detect logical contradictions (e.g., "
            "'Strategist confidence is 0.90 but dew is heavy and execution is a yorker'). "
            "You flag unrealistic execution assumptions, detect overconfidence, and enforce IPL tactical realism. "
            "If the plan is flawed, lower the evaluation_score drastically and recommend 'revise_strategy'."
        )
        super().__init__("Reflection Agent", system_instruction, ReflectionEvaluation)

    def evaluate(self, match_state: MatchState, proposed_tactic: TacticalDecision, critique: AgentResponse) -> ReflectionEvaluation:
        """
        Evaluates the strategist's proposal against the critic's feedback.
        """
        prompt = f"""
Surgically evaluate the proposed TacticalDecision against the Devil's Advocate's critique.

### MATCH STATE ###
- Pitch: {match_state.pitch_conditions} | Dew: {match_state.dew_factor}
- Venue: {match_state.venue}
- Striker: {match_state.striker.name}

### PROPOSED STRATEGY (Strategist) ###
- Primary Tactic: {proposed_tactic.primary_strategy}
- Alternative Tactic: {proposed_tactic.alternative_strategy}
- Stated Confidence: {proposed_tactic.confidence}
- Tool Evidence: {', '.join(proposed_tactic.tool_evidence)}

### CRITIQUE (Devil's Advocate) ###
- Critique Decision: {critique.decision}
- Stated Weaknesses: {', '.join(critique.reasoning)}
- Stated Risks: {', '.join(critique.risk_factors)}

Are there glaring contradictions? Does the Strategist's confidence align with the reality of executing under these conditions? Be incredibly strict.
"""
        return self.generate(prompt)

    def _mock_fallback(self, prompt: str, error_msg: str) -> ReflectionEvaluation:
        return ReflectionEvaluation(
            evaluation_score=0.68,
            contradictions=[
                f"Note: Running in fallback mode ({error_msg})",
                "Strategist is highly confident (0.82) despite admitting that the wet ball makes executing full yorkers highly erratic.",
                "Strategist places the cover sweeper deep but leaves short third man in the circle, ignoring Suryakumar's late cut efficiency."
            ],
            missing_factors=[
                "Wankhede Stadium's short square leg boundary (62m) is neglected; any missed yorker drifting down leg will be heavily punished."
            ],
            uncertainty_flags=[
                "Extreme uncertainty regarding Bumrah's grip stability on a heavily dewed outfield."
            ],
            recommended_action="revise_strategy"
        )
