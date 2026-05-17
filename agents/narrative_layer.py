from agents.base import BaseAgent
from shared.schemas import MatchState, TacticalDecision, NarrativeCommentary

class NarrativeLayer(BaseAgent):
    def __init__(self):
        system_instruction = (
            "You are the Narrative Layer for the Captain Cool OS. Your responsibility is to translate "
            "the structured, highly-technical TacticalDecision object into a polished, clear, "
            "cricket-language explanation. Explain the 'why-this-not-that' reasoning in a calm, "
            "composed IPL captain tone (Dhoni-like tactical composure). "
            "Summarize the debate evolution (how the strategy changed after the Devil's Advocate attack) and present a tactical commentary breakdown that makes the "
            "underlying system architecture easy for fans to understand. Your output must sound like elite IPL tactical analysis under immense pressure. "
            "Return a structured NarrativeCommentary."
        )
        super().__init__("Narrative Layer", system_instruction, NarrativeCommentary)

    def formulate_narrative(self, match_state: MatchState, final_decision: TacticalDecision) -> NarrativeCommentary:
        """
        Translates the formal TacticalDecision structure into a readable, highly engaging narrative.
        """
        prompt = f"""
Translate this final revised TacticalDecision into the Narrative Commentary format.

### MATCH STATE ###
- Score: {match_state.score}/{match_state.wickets} after {match_state.over} overs
- Venue: {match_state.venue}
- Pitch: {match_state.pitch_conditions} | Dew: {match_state.dew_factor}

### STRATEGIC PLAN ###
- Bowler: {final_decision.primary_strategy.get('bowler')}
- Line: {final_decision.primary_strategy.get('targeted_line')}
- Length: {final_decision.primary_strategy.get('targeted_length')}
- Field Setting: {final_decision.primary_strategy.get('field_placement')}
- Counterfactual Reasoning: {final_decision.primary_strategy.get('counterfactual_reasoning')}
- Plan B Trigger: {final_decision.alternative_strategy.get('trigger')}
- Plan B Play: {final_decision.alternative_strategy.get('adjustment')}
- Tool Evidence: {', '.join(final_decision.tool_evidence)}

Format your output into the structured NarrativeCommentary JSON:
1. tactical_explanation: a calm, professional captain-style breakdown of the play.
2. why_this_not_that: clear logical reasoning explaining why this bowler/line was prioritized over alternative options, reflecting the debate evolution.
3. fan_breakdown: highly engaging tactical sports commentary detailing the match chess match.
"""
        return self.generate(prompt)

    def _mock_fallback(self, prompt: str, error_msg: str) -> NarrativeCommentary:
        return NarrativeCommentary(
            tactical_explanation=(
                f"Note: Running in fallback mode ({error_msg}). "
                "The core tactical plan is to trust Jasprit Bumrah's execution. Under heavy dew conditions, "
                "we have adjusted the bowling line to go wide of the batsman's reach. This locks Suryakumar Yadav "
                "down, taking away his favored leg-side scoop options by forcing him to reach far outside off stump."
            ),
            why_this_not_that=(
                "We prioritized Bumrah's extreme pace over Ravindra Jadeja's left-arm spin. Although Wankhede "
                "offers good pace bounce, the 0.85 dew impact makes the ball highly slippery for spinners. "
                "Bumrah has a strong historical match-up advantage (4 dismissals against Yadav) and offers "
                "superior execution reliability under pressure."
            ),
            fan_breakdown=(
                "A tense silence falls over the Wankhede. Captain Cool has made the call, holding back the spin and "
                "handing the ball to Jasprit Bumrah! The field shuffles—third man is inside the circle, cover sweeper "
                "is deep. Bumrah is charging in, targeting the wide blockhole. Yadav shuffles—but it's perfectly located! "
                "This is pure, high-stakes tactical chess under lights!"
            )
        )
