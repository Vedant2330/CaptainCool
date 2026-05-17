import math
from typing import Dict, Any
from shared.schemas import MatchState
from tools.cricket_stats import get_head_to_head_stats

def calculate_dew_impact(dew_factor: str, venue: str) -> float:
    """
    Deterministically computes a dew severity score between 0.0 and 1.0.
    """
    base_dew = 0.0
    factor = dew_factor.lower()
    if factor == "light":
        base_dew = 0.35
    elif factor == "heavy":
        base_dew = 0.85
    
    # Specific venues see severe outfield slickness
    wet_venues = ["Wankhede Stadium", "M. Chinnaswamy Stadium"]
    if venue in wet_venues and base_dew > 0.0:
        base_dew = min(base_dew + 0.1, 1.0)
        
    return base_dew

def calculate_pressure_score(match_state: MatchState) -> float:
    """
    Computes a deterministic pressure score from 0.0 (no pressure) to 1.0 (extreme tension).
    Calculated based on run rate requirements, wickets lost, and progress in the game.
    """
    overs_completed = match_state.over
    balls_completed = int(overs_completed) * 6 + int((overs_completed % 1) * 10)
    
    if match_state.innings == 1:
        # First innings pressure increases as wickets fall and overs run out
        wicket_factor = match_state.wickets / 10.0  # up to 1.0
        over_factor = balls_completed / 120.0       # up to 1.0
        pressure = (wicket_factor * 0.6) + (over_factor * 0.4)
        return min(max(pressure, 0.1), 0.95)
    
    else:
        # Second innings (run chase)
        target = match_state.target if match_state.target else 150
        runs_needed = target - match_state.score
        balls_remaining = 120 - balls_completed
        
        if runs_needed <= 0:
            return 0.0  # Batting team has already won, zero pressure
        if balls_remaining <= 0:
            return 1.0  # Match finished
            
        required_run_rate = (runs_needed / (balls_remaining / 6.0))
        wicket_factor = match_state.wickets / 10.0
        progress_factor = balls_completed / 120.0
        
        # High required rate drives pressure exponentially
        rrr_stress = min(required_run_rate / 16.0, 1.0)  # maxed out at 16 runs/over
        
        pressure = (rrr_stress * 0.5) + (wicket_factor * 0.4) + (progress_factor * 0.1)
        
        # If wickets are down in final overs, push to max
        if balls_remaining <= 18 and match_state.wickets >= 7:
            pressure = max(pressure, 0.9)
            
        return min(max(pressure, 0.0), 1.0)

def calculate_win_probability(match_state: MatchState) -> float:
    """
    Deterministic win probability using a logit-based formula for the defending team.
    """
    overs_completed = match_state.over
    balls_completed = int(overs_completed) * 6 + int((overs_completed % 1) * 10)
    
    if match_state.innings == 1:
        # Simple projection based on run rate and wickets
        projected_score = 150.0
        if balls_completed > 0:
            current_rr = (match_state.score / balls_completed) * 6
            projected_score = current_rr * 20
        
        # Adjust for wickets lost
        projected_score -= (match_state.wickets * 12.0)
        
        # Sigmoid map
        x = (projected_score - 165.0) / 25.0
        win_prob = 1.0 / (1.0 + math.exp(-x))
        return min(max(win_prob, 0.1), 0.9)
        
    else:
        # Run chase win probability for defending team
        target = match_state.target if match_state.target else 150
        runs_needed = target - match_state.score
        balls_remaining = 120 - balls_completed
        wickets_remaining = 10 - match_state.wickets
        
        if runs_needed <= 0:
            return 0.0  # Bowling team lost
        if balls_remaining <= 0:
            return 1.0  # Bowling team won (overs completed)
            
        required_run_rate = (runs_needed / (balls_remaining / 6.0))
        
        # Feature representation
        # More wickets and higher required rate -> higher probability for defending team
        score_val = (required_run_rate - 8.5) * 0.7 - (wickets_remaining * 0.4) + (balls_remaining / 24.0) * 0.2
        
        win_prob = 1.0 / (1.0 + math.exp(-score_val))
        return min(max(win_prob, 0.01), 0.99)

def calculate_matchup_risk(striker_name: str, bowler_name: str) -> float:
    """
    Computes a risk factor score between 0.0 (safe matchup) and 1.0 (dangerous matchup)
    for the defending (bowling) team using historical head-to-head stats.
    """
    h2h = get_head_to_head_stats(striker_name, bowler_name)
    balls = h2h.get("balls", 0)
    dismissals = h2h.get("dismissals", 0)
    sr = h2h.get("strike_rate", 120.0)
    
    if balls < 10:
        # Sample size too small, moderate baseline risk
        return 0.50
        
    # High strike rate = higher risk to bowler
    sr_factor = min(max((sr - 100.0) / 100.0, 0.0), 1.0)  # 0 to 1
    
    # More dismissals = lower risk to bowler
    dismissal_mitigation = min(dismissals * 0.25, 0.75)  # caps at 0.75 mitigation
    
    risk = (sr_factor * 0.8) - dismissal_mitigation + 0.3
    return min(max(risk, 0.1), 0.95)

def calculate_spin_effectiveness(pitch_conditions: str, venue: str) -> str:
    """
    Determines spinner efficiency based on venue and pitch type.
    """
    pitch = pitch_conditions.lower()
    
    if venue == "M. A. Chidambaram Stadium" or pitch in ["dusty", "slow", "dry"]:
        return "high"
    elif venue == "Wankhede Stadium" and pitch in ["flat", "green"]:
        return "low"
    else:
        return "medium"
