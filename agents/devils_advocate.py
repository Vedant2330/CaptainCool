from agents.base import BaseAgent
from shared.schemas import MatchState, TacticalDecision, AgentResponse

class DevilsAdvocateAgent(BaseAgent):
    def __init__(self):
        system_instruction = (
            "You are the Devil's Advocate of an elite IPL franchise. Your role is ruthlessly aggressive risk-analysis. "
            "Your job is to violently attack the Strategist's proposed TacticalDecision, exposing weak assumptions, "
            "flawed execution feasibility, and catastrophic failure modes. You must speak in highly authentic, technical IPL "
            "tactical language. Reference boundary dimensions, dew impact on grip, batter intent, yorker execution difficulty, "
            "and specific field placement traps that might fail. "
            "Challenge overconfidence. Explicitly call out how the Deterministic Matchup Risks or Pressure Scores invalidate "
            "the Strategist's plan. Your critique MUST visibly damage the plan's credibility if it relies on perfect execution "
            "under pressure. Do not suggest a completely new strategy; your job is to DESTROY the current one."
        )
        super().__init__("Devil's Advocate", system_instruction, AgentResponse)

    def critique(self, match_state: MatchState, proposed_tactic: TacticalDecision) -> AgentResponse:
        """
        Critiques the Strategist's proposed TacticalDecision object.
        """
        prompt = f"""
Critique the Strategist's proposed TacticalDecision. Be ruthless. Attack the execution assumptions.

### MATCH STATE ###
- Score: {match_state.score}/{match_state.wickets} after {match_state.over} overs
- Pitch: {match_state.pitch_conditions} | Dew: {match_state.dew_factor}
- Venue: {match_state.venue} (Consider boundary geometry for this specific venue)
- Striker: {match_state.striker.name} ({match_state.striker.handedness})
- Non-Striker: {match_state.non_striker.name}

### PROPOSED TACTICAL DECISION ###
- Primary Strategy: {proposed_tactic.primary_strategy}
- Alternative Strategy: {proposed_tactic.alternative_strategy}
- Strategist Confidence: {proposed_tactic.confidence} (Attack this if it's too high!)
- Risk Profile: {proposed_tactic.risk_profile}
- Tool Evidence: {', '.join(proposed_tactic.tool_evidence)}

Identify all weaknesses, vulnerabilities, and high-risk gaps in this plan. How will the batsman exploit this field setting or line? Why will the bowler fail to execute this under high pressure or wet dew?
"""
        return self.generate(prompt)

    def _mock_fallback(self, prompt: str, error_msg: str) -> AgentResponse:
        return AgentResponse(
            agent=self.name,
            decision="CRITIQUE: The wide blockhole strategy is highly vulnerable to batsman lateral movement and slick ball conditions.",
            confidence=0.68,
            reasoning=[
                f"Note: Running in fallback mode ({error_msg})",
                "If Suryakumar Yadav shuffles deep into the off-side crease, the wide-yorker becomes a high full-toss or wide, yielding easy boundaries.",
                "With heavy dew (0.85 impact score), holding the seam is near impossible; Bumrah is at risk of slipping and bowling a waist-high beamer.",
                "The cover sweeper is placed very deep, but the third man is inside the circle; if Yadav slices or edges, it easily flies over short third man."
            ],
            risk_factors=[
                "High risk of bowling extra wides under pressure due to wet ball slippage.",
                "Short third man boundary vulnerability at Wankhede Stadium."
            ],
            tool_calls_used=[],
            next_action="Recommend escalation to reflection coach for a balanced review."
        )
