from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class AgentResponse(BaseModel):
    agent: str = Field(..., description="Name of the reasoning agent")
    decision: str = Field(..., description="Core tactical recommendation or critique")
    confidence: float = Field(..., description="Confidence score from 0.0 to 1.0")
    reasoning: List[str] = Field(..., description="List of logical reasoning points")
    risk_factors: List[str] = Field(..., description="List of identified risk exposures")
    tool_calls_used: List[str] = Field(..., description="List of deterministic tools called")
    next_action: str = Field(..., description="Recommended next action in the orchestration pipeline")

class PlayerProfile(BaseModel):
    name: str
    handedness: str  # "Right-Hand" or "Left-Hand"
    role: str        # "Batsman", "Bowler", "All-Rounder", "Wicketkeeper"
    strike_rate: Optional[float] = None
    average: Optional[float] = None
    economy: Optional[float] = None
    bowling_style: Optional[str] = None  # e.g., "Left-Arm Orthodox", "Right-Arm Fast"

class MatchState(BaseModel):
    innings: int = Field(..., description="Current innings (1 or 2)")
    score: int = Field(..., description="Current runs scored by the batting team")
    wickets: int = Field(..., description="Number of wickets fallen (0 to 9)")
    over: float = Field(..., description="Current over count (e.g., 15.2)")
    striker: PlayerProfile = Field(..., description="Profile of the batsman on strike")
    non_striker: PlayerProfile = Field(..., description="Profile of the batsman at the non-striker's end")
    target: Optional[int] = Field(None, description="Runs target to chase (only for 2nd innings)")
    pitch_conditions: str = Field(..., description="Condition of the pitch: dry, dusty, green, flat, slow")
    dew_factor: str = Field(..., description="Dew factor: None, Light, Heavy")
    venue: str = Field(..., description="Venue name (e.g., Wankhede Stadium)")
    available_bowlers: List[PlayerProfile] = Field(..., description="List of available bowlers")

class SharedTacticalState(BaseModel):
    pressure_score: float = Field(default=0.0, description="Score between 0.0 and 1.0 computed deterministically")
    dew_severity: float = Field(default=0.0, description="Score between 0.0 and 1.0 computed deterministically")
    death_overs_active: bool = Field(default=False, description="True if overs remaining <= 5 in innings")
    spin_effectiveness: str = Field(default="medium", description="Analysis of spin potential: low, medium, or high")
    matchup_risk: str = Field(default="medium", description="Evaluated risk based on history: low, medium, or high")
    reserved_bowler: Optional[str] = Field(None, description="Best bowler held back for critical overs")
    confidence_history: List[Dict[str, Any]] = Field(default_factory=list, description="Chronological record of confidence level changes")
    routing_history: List[str] = Field(default_factory=list, description="List of modules executed chronologically")
    current_round: int = Field(default=1, description="Current debate loop round")
    max_rounds: int = Field(default=3, description="Maximum allowable revision rounds")

class PrimaryStrategy(BaseModel):
    bowler: str = Field(default="Fallback Bowler", description="Selected bowler name")
    targeted_line: str = Field(default="Standard line", description="Targeted bowling line")
    targeted_length: str = Field(default="Standard length", description="Targeted bowling length")
    field_placement: str = Field(default="Standard field", description="Field setting details")
    counterfactual_reasoning: Optional[str] = Field(None, description="Explanation of why this was chosen over alternatives")

class AlternativeStrategy(BaseModel):
    trigger: str = Field(default="Standard trigger", description="Trigger condition to switch to Plan B")
    adjustment: str = Field(default="Standard adjustment", description="Tactical adjustment for Plan B")

class RiskProfile(BaseModel):
    dew_impact: str = Field(default="Unknown", description="Impact of dew on the pitch")
    wet_ball_risk: str = Field(default="Unknown", description="Risk level regarding dew/wet ball")
    boundary_dimensions: str = Field(default="Unknown", description="Risk level regarding short boundaries")
    execution_complexity: str = Field(default="Unknown", description="Complexity of executing the plan")

class TacticalDecision(BaseModel):
    primary_strategy: PrimaryStrategy = Field(..., description="Primary tactical plan")
    alternative_strategy: AlternativeStrategy = Field(..., description="Plan B adjustments")
    confidence: float = Field(..., description="Overall confidence level in the decision (0.0 to 1.0)")
    uncertainty: List[str] = Field(..., description="Uncertain variables or high-variance factors in this match state")
    risk_profile: RiskProfile = Field(..., description="Identified and structured risk exposures")
    expected_outcomes: List[str] = Field(..., description="List of high-probability outcomes expected from this tactic")
    tool_evidence: List[str] = Field(..., description="Deterministic facts pulled from engines to ground this strategy")

class ReflectionEvaluation(BaseModel):
    evaluation_score: float = Field(..., description="Coach's quality review score from 0.0 to 1.0")
    contradictions: List[str] = Field(..., description="Any logical contradictions or assumptions identified in the proposal")
    missing_factors: List[str] = Field(..., description="Omitted critical variables (e.g. boundary geometry, dew severity)")
    uncertainty_flags: List[str] = Field(..., description="Warnings regarding high-risk assumptions or guess-work")
    recommended_action: str = Field(..., description="Action advice: 'revise_strategy' or 'approve'")

class NarrativeCommentary(BaseModel):
    tactical_explanation: str = Field(..., description="Calm and professional captain-style breakdown of the strategy")
    why_this_not_that: str = Field(..., description="Clear logical analysis explaining why this selection was prioritized over alternatives")
    fan_breakdown: str = Field(..., description="High-intensity tactical sports commentary for the fans")

class TraceStep(BaseModel):
    step_id: str
    stage_name: str
    timestamp: str
    latency_ms: int
    routing_decision: Optional[str] = None
    pressure_engine_data: Optional[Dict[str, Any]] = None
    confidence_level: float
    output: Dict[str, Any]  # Stores serialized output from the executing module
    tool_calls: List[str]

class DebateTrace(BaseModel):
    trace_id: str
    timestamp: str
    match_state: MatchState
    shared_tactical_state: SharedTacticalState
    steps: List[TraceStep]
    final_decision: Optional[Dict[str, Any]] = None
