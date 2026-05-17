import random
from typing import Dict, Any

# Mock databases for realistic IPL analytics
VENUE_STATS = {
    "Wankhede Stadium": {
        "avg_first_innings_score": 172,
        "avg_second_innings_score": 166,
        "pace_wickets_pct": 68.0,
        "spin_wickets_pct": 32.0,
        "dew_severity": "Heavy",
        "description": "Short boundaries, fast outfield, batting paradise under lights. Heavy dew makes defending extremely difficult in the second innings. Pace bowlers get assistance early on."
    },
    "M. Chinnaswamy Stadium": {
        "avg_first_innings_score": 185,
        "avg_second_innings_score": 178,
        "pace_wickets_pct": 55.0,
        "spin_wickets_pct": 45.0,
        "dew_severity": "Medium",
        "description": "Tiny boundaries, high altitude makes ball fly. Absolute nightmare for bowlers. Spinners who can bowl defensively are crucial. Dew is moderate but still makes ball slippery."
    },
    "Narendra Modi Stadium": {
        "avg_first_innings_score": 168,
        "avg_second_innings_score": 160,
        "pace_wickets_pct": 72.0,
        "spin_wickets_pct": 28.0,
        "dew_severity": "Light",
        "description": "Huge boundaries. Spinners can flight the ball. Pacers get good bounce, especially with the red clay. Hard to clear the ropes, running between wickets is key."
    },
    "M. A. Chidambaram Stadium": {
        "avg_first_innings_score": 158,
        "avg_second_innings_score": 149,
        "pace_wickets_pct": 40.0,
        "spin_wickets_pct": 60.0,
        "dew_severity": "None",
        "description": "Chepauk is legendary for spin. Slow, turning pitch. Dry and dusty. Hard to play shots against spinners. Very little dew because of sea breeze."
    }
}

MATCHUP_STATS = {
    # format: "batsman_vs_bowler": {balls, runs, dismissals, strike_rate}
    "Virat Kohli_vs_Rashid Khan": {"balls": 48, "runs": 52, "dismissals": 2, "strike_rate": 108.3},
    "Virat Kohli_vs_Jasprit Bumrah": {"balls": 92, "runs": 115, "dismissals": 4, "strike_rate": 125.0},
    "MS Dhoni_vs_Jasprit Bumrah": {"balls": 60, "runs": 58, "dismissals": 3, "strike_rate": 96.6},
    "MS Dhoni_vs_Rashid Khan": {"balls": 38, "runs": 28, "dismissals": 1, "strike_rate": 73.6},
    "Rohit Sharma_vs_Rashid Khan": {"balls": 42, "runs": 38, "dismissals": 3, "strike_rate": 90.4},
    "Rohit Sharma_vs_Jasprit Bumrah": {"balls": 15, "runs": 20, "dismissals": 0, "strike_rate": 133.3},
    "Suryakumar Yadav_vs_Rashid Khan": {"balls": 35, "runs": 65, "dismissals": 0, "strike_rate": 185.7},
}

RECENT_FORM = {
    "Virat Kohli": {"last_5_scores": [82, 101, 45, 12, 67], "avg_strike_rate": 142.5, "form_rating": "Excellent"},
    "MS Dhoni": {"last_5_scores": [28, 18, 32, 1, 14], "avg_strike_rate": 185.0, "form_rating": "Good (Finisher Mode)"},
    "Rohit Sharma": {"last_5_scores": [11, 40, 6, 105, 21], "avg_strike_rate": 138.2, "form_rating": "Inconsistent but Explosive"},
    "Suryakumar Yadav": {"last_5_scores": [78, 0, 102, 52, 14], "avg_strike_rate": 175.4, "form_rating": "Phenomenal"},
    "Jasprit Bumrah": {"last_5_wickets": [3, 2, 1, 0, 4], "avg_economy": 6.2, "form_rating": "God Mode"},
    "Rashid Khan": {"last_5_wickets": [1, 2, 2, 1, 0], "avg_economy": 7.1, "form_rating": "Highly Reliable"},
    "Ravindra Jadeja": {"last_5_wickets": [2, 1, 0, 3, 1], "avg_economy": 6.8, "form_rating": "Excellent Utility"},
}

def get_head_to_head_stats(batsman_name: str, bowler_name: str) -> Dict[str, Any]:
    """
    Get deterministic head-to-head match-up statistics between a batsman and a bowler.
    """
    key = f"{batsman_name}_vs_{bowler_name}"
    if key in MATCHUP_STATS:
        stats = MATCHUP_STATS[key].copy()
        stats["found"] = True
    else:
        # Generate a plausible mock matchup if not in database
        # Determine based on bowler and batsman style
        hash_val = sum(ord(c) for c in key)
        random.seed(hash_val)
        balls = random.randint(10, 50)
        dismissals = random.randint(0, 3)
        strike_rate = round(random.uniform(90.0, 160.0), 1)
        runs = int((balls * strike_rate) / 100)
        stats = {
            "balls": balls,
            "runs": runs,
            "dismissals": dismissals,
            "strike_rate": strike_rate,
            "found": False,
            "note": "Plausible statistics generated dynamically based on player profile styles."
        }
    return stats

def get_venue_stats(venue_name: str) -> Dict[str, Any]:
    """
    Get deterministic historical stats for a given stadium.
    """
    if venue_name in VENUE_STATS:
        return VENUE_STATS[venue_name]
    else:
        # Default or fallback venue statistics
        return {
            "avg_first_innings_score": 165,
            "avg_second_innings_score": 158,
            "pace_wickets_pct": 60.0,
            "spin_wickets_pct": 40.0,
            "dew_severity": "Medium",
            "description": "Standard IPL venue with a balanced pitch offering moderate bounce and fair value for shots.",
            "note": "Generic venue profile applied."
        }

def get_player_recent_form(player_name: str) -> Dict[str, Any]:
    """
    Get recent form data (last 5 games, economy/strike rate, rating) for a player.
    """
    if player_name in RECENT_FORM:
        return RECENT_FORM[player_name]
    else:
        # Plausible default form generator
        hash_val = sum(ord(c) for c in player_name)
        random.seed(hash_val)
        is_bowler = "bowling" in player_name.lower() or "bumrah" in player_name.lower() or "khan" in player_name.lower() or "chahal" in player_name.lower()
        if is_bowler:
            return {
                "last_5_wickets": [random.randint(0, 3) for _ in range(5)],
                "avg_economy": round(random.uniform(7.0, 9.5), 2),
                "form_rating": random.choice(["Moderate", "Good", "Excellent"]),
                "note": "Plausible bowler form data generated dynamically."
            }
        else:
            return {
                "last_5_scores": [random.randint(5, 75) for _ in range(5)],
                "avg_strike_rate": round(random.uniform(115.0, 150.0), 1),
                "form_rating": random.choice(["Moderate", "Good", "Excellent"]),
                "note": "Plausible batsman form data generated dynamically."
            }
