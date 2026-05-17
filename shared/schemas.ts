export interface PlayerProfile {
  name: string;
  handedness: "Right-Hand" | "Left-Hand" | string;
  role: "Batsman" | "Bowler" | "All-Rounder" | "Wicketkeeper" | string;
  strike_rate?: number;
  average?: number;
  economy?: number;
  bowling_style?: string;
}

export interface MatchState {
  innings: number;
  score: number;
  wickets: number;
  over: number;
  striker: PlayerProfile;
  non_striker: PlayerProfile;
  target?: number;
  pitch_conditions: string;
  dew_factor: string;
  venue: string;
  available_bowlers: PlayerProfile[];
}

export interface SharedTacticalState {
  pressure_score: number;
  dew_severity: number;
  death_overs_active: boolean;
  spin_effectiveness: "low" | "medium" | "high" | string;
  matchup_risk: "low" | "medium" | "high" | string;
  reserved_bowler?: string;
  confidence_history: Array<{ stage: string; confidence: number }>;
  routing_history: string[];
  current_round: number;
  max_rounds: number;
}

export interface TacticalDecision {
  primary_strategy: {
    bowler: string;
    targeted_line: string;
    targeted_length: string;
    field_placement: string;
  };
  alternative_strategy: {
    trigger: string;
    adjustment: string;
  };
  confidence: number;
  uncertainty: string[];
  risk_profile: {
    dew_impact: string;
    boundary_dimensions: string;
    [key: string]: string;
  };
  expected_outcomes: string[];
  tool_evidence: string[];
}

export interface ReflectionEvaluation {
  evaluation_score: number;
  contradictions: string[];
  missing_factors: string[];
  uncertainty_flags: string[];
  recommended_action: "revise_strategy" | "approve" | string;
}

export interface NarrativeCommentary {
  tactical_explanation: string;
  why_this_not_that: string;
  fan_breakdown: string;
}

export interface TraceStep {
  step_id: string;
  stage_name: string;
  timestamp: string;
  latency_ms: number;
  routing_decision?: string;
  pressure_engine_data?: {
    pressure_score?: number;
    dew_severity?: number;
    win_probability_defending?: number;
    death_overs_active?: boolean;
    matchup_evidence?: string[];
    [key: string]: any;
  };
  confidence_level: number;
  output: any; // Dynamic union: TacticalDecision | ReflectionEvaluation | NarrativeCommentary etc.
  tool_calls: string[];
}

export interface DebateTrace {
  trace_id: string;
  timestamp: string;
  match_state: MatchState;
  shared_tactical_state: SharedTacticalState;
  steps: TraceStep[];
  final_decision?: NarrativeCommentary;
}
