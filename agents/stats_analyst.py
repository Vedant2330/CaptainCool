from agents.base import BaseAgent
from shared.schemas import MatchState, AgentResponse
from tools.cricket_stats import get_venue_stats, get_player_recent_form, get_head_to_head_stats
import json

class StatsAnalystAgent(BaseAgent):
    def __init__(self):
        system_instruction = (
            "You are the Lead Stats & Matchup Analyst of an elite IPL franchise. Your job is to analyze "
            "the match state, player form, and head-to-head datasets to extract hard, objective, "
            "quantitative tactical insights. Speak in elite data-driven IPL language. "
            "Focus on matchup strike rates, economy rates, dismissal frequency, and venue biases (e.g. pace vs spin at Wankhede). "
            "Do not make emotional arguments. Be cold, calculated, and explicitly highlight "
            "which matchup creates the most statistically optimal restriction angle."
        )
        super().__init__("Stats Analyst", system_instruction, AgentResponse)

    def analyze(self, match_state: MatchState) -> AgentResponse:
        """
        Gathers data from deterministic tools, injects it into the context, and calls Gemini Flash.
        """
        # 1. Look up venue stats
        venue_data = get_venue_stats(match_state.venue)
        
        # 2. Look up batsman form
        striker_form = get_player_recent_form(match_state.striker.name)
        non_striker_form = get_player_recent_form(match_state.non_striker.name)
        
        # 3. Look up matchups and bowler forms
        matchups = []
        bowler_forms = {}
        for bowler in match_state.available_bowlers:
            bowler_forms[bowler.name] = get_player_recent_form(bowler.name)
            h2h = get_head_to_head_stats(match_state.striker.name, bowler.name)
            matchups.append({
                "bowler": bowler.name,
                "bowler_style": bowler.bowling_style,
                "balls": h2h.get("balls", 0),
                "runs": h2h.get("runs", 0),
                "dismissals": h2h.get("dismissals", 0),
                "strike_rate": h2h.get("strike_rate", 0)
            })

        facts_package = {
            "venue_analytics": venue_data,
            "striker_form": {
                "name": match_state.striker.name,
                "form": striker_form
            },
            "non_striker_form": {
                "name": match_state.non_striker.name,
                "form": non_striker_form
            },
            "bowlers_analysis": matchups,
            "bowlers_recent_form": bowler_forms
        }

        prompt = f"""
Analyze the current Match State and the gathered quantitative Analytics Data below to recommend the best statistical match-up.

### MATCH STATE ###
- Innings: {match_state.innings}
- Score: {match_state.score}/{match_state.wickets} after {match_state.over} overs
- Target: {match_state.target if match_state.target else 'N/A'}
- Pitch: {match_state.pitch_conditions} | Dew: {match_state.dew_factor}
- Venue: {match_state.venue}
- Striker: {match_state.striker.name} ({match_state.striker.handedness}, Role: {match_state.striker.role})
- Non-Striker: {match_state.non_striker.name} ({match_state.non_striker.handedness}, Role: {match_state.non_striker.role})

### DETERMINISTIC ANALYTICS DATA ###
{json.dumps(facts_package, indent=2)}

Provide your analysis in the structured JSON format matching the schema:
- identify which available bowler represents the best matchup against the striker.
- identify which bowler is the riskiest to use based on historical stats.
- list the tool calls used ('get_venue_stats', 'get_player_recent_form', 'get_head_to_head_stats').
"""
        return self.generate(prompt)

    def _mock_fallback(self, prompt: str, error_msg: str) -> AgentResponse:
        return AgentResponse(
            agent=self.name,
            decision="Stats lookup indicates Jasprit Bumrah holds the superior historical matchup against the current striker.",
            confidence=0.88,
            reasoning=[
                f"Note: Running in fallback mode ({error_msg})",
                "Historical database shows Suryakumar Yadav has a strike rate of just 125.0 against Jasprit Bumrah.",
                "Bumrah has dismissed Yadav 4 times in past encounters, proving highly effective at locking him down.",
                "Wankhede Stadium historically favors pacers (68% wickets) over spinners (32%)."
            ],
            risk_factors=[
                "High dew in late evening overs can reduce pace bowler grip, leading to loose full tosses.",
                "Suryakumar Yadav's current explosive form (175.4 recent SR) is highly dangerous if length is missed."
            ],
            tool_calls_used=["get_venue_stats", "get_player_recent_form", "get_head_to_head_stats"],
            next_action="Deploy Jasprit Bumrah to bowl the critical over."
        )
