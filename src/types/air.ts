export type AqiSeverity =
  | 'good'
  | 'moderate'
  | 'sensitive'
  | 'unhealthy'
  | 'very-unhealthy'
  | 'hazardous'
  | 'unavailable';

export interface HourlyAirPoint {
  time: string;
  hourLabel: string;
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  ozone: number | null;
}

export interface TimeWindowInsight {
  startLabel: string;
  endLabel: string;
  avgAqi: number;
  avgPm25: number | null;
}

export interface AirQualitySnapshot {
  status: 'ok' | 'unavailable';
  source: string;
  sourceNote: string;
  latitude: number;
  longitude: number;
  timezone: string;
  timestamp: string | null;
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  ozone: number | null;
  co: number | null;
  dust: number | null;
  uvIndex: number | null;
  severity: AqiSeverity;
  categoryLabel: string;
  healthSummary: string;
  hourly: HourlyAirPoint[];
  bestOutdoorWindow: TimeWindowInsight | null;
  peakPollutionWindow: TimeWindowInsight | null;
  error?: string;
}

export interface LocationChoice {
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export interface HouseholdProfile {
  householdType: string;
  commuteMode: string;
  homeSetup: string;
  sensitivities: string[];
  budgetFocus: string;
}

export interface DailyRoutineBlock {
  window: string;
  timeRange: string;
  riskLevel: string;
  action: string;
  whyItHelps: string;
}

export interface GeneratedDailyPlan {
  alertHeadline: string;
  alertGuidance: string;
  outdoorVerdict: string;
  routineBlocks: DailyRoutineBlock[];
  indoorPriorities: string[];
  commuteRecommendation: string;
  impactDistinction: string;
  transparencyNote: string;
  generatedAt: string;
}

export interface AssistantActionStep {
  title: string;
  detail: string;
  effort: string;
}

export interface AssistantStructuredReply {
  headline: string;
  summary: string;
  actionSteps: AssistantActionStep[];
  impactNote: string;
  assumptionsAndLimits: string;
  medicalDisclaimer: string;
}

export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  question?: string;
  reply?: AssistantStructuredReply;
  error?: string;
  createdAt: string;
}

export interface CommunityKitResult {
  challengeTitle: string;
  targetGroup: string;
  whyNow: string;
  dailyMilestones: { day: string; action: string }[];
  shareableMessage: string;
  collectiveImpactNote: string;
}
