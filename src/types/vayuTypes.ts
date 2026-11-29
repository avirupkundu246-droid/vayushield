export interface HourlyPoint {
  hour: string;
  pm25: number;
  aqi: number;
}

export interface CityInfo {
  id: string;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export interface AirQualityMetrics {
  aqi: number;
  pm25: number;
  pm10: number;
  no2: number;
  co?: number;
  o3: number;
  timestamp?: string;
  timezone?: string;
  source?: string;
  hourly?: HourlyPoint[];
}

export interface HouseholdProfile {
  family: string[];
  housing: string;
  commute: string;
  cookingFuel: string;
  budget: string;
}

export interface RoutineSlot {
  timeBlock: string;
  status: 'avoid' | 'caution' | 'safe' | string;
  title: string;
  guidance: string;
  targetGroup: string;
}

export interface IaqHack {
  title: string;
  estimatedCost: string;
  effectiveness: string;
  steps: string[];
}

export interface SustainableSwap {
  swapTitle: string;
  category: string;
  pm25Impact: string;
  co2Impact: string;
  actionDetail: string;
}

export interface ActionPlan {
  executiveSummary: string;
  dailyRoutine: RoutineSlot[];
  iaqHacks: IaqHack[];
  sustainableAlternatives: SustainableSwap[];
}

export interface PlanMeta {
  mode: 'live' | 'demo' | string;
  modelUsed: string;
}

export interface TrackerSummary {
  totalTasks: number;
  completedTasks: number;
  completedPlanCount: number;
  totalPlanTasks: number;
  readinessPct: number;
  nextAction: string;
}

export interface SimulatorAction {
  id: string;
  title: string;
  category: string;
  description: string;
  pm25ReductionBase: number;
  co2SavedPerDayKg: number;
  hasSlider: boolean;
  sliderLabel?: string;
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  sliderUnit?: string;
  defaultSliderValue?: number;
}

export interface SimulatorBreakdownItem extends SimulatorAction {
  active: boolean;
  rawPm25Frac: number;
  effectivePm25: number;
  effectiveCo2Daily: number;
}

export interface SimulatorStatePayload {
  enabledIds: string[];
  sliderValues: Record<string, number>;
}

export interface PollutantItem {
  id: string;
  label: string;
  value: number;
  unit: string;
  whoLimit: number;
  color: string;
  guidance: string;
  whoMultiple: number;
  sharePct: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  mode?: 'live' | 'demo';
}

export interface VentilationWindow {
  startIndex: number;
  endIndex: number;
  startHour: string;
  endHour: string;
  avgPm25: number;
  avgAqi: number;
}

export interface HourlyChartPoint extends HourlyPoint {
  idx: number;
  x: number;
  y: number;
  status: 'Safe to Ventilate' | 'Mask Required' | 'Stay Indoors';
}

export interface HourlyChartGeometry {
  plotH: number;
  baseY: number;
  yMax: number;
  whoY: number;
  points: HourlyChartPoint[];
  linePath: string;
  areaPath: string;
  bestWindow: VentilationWindow | null;
  windowX1: number;
  windowX2: number;
}

export interface ProjectionCurvePoint {
  month: number;
  label: string;
  cumulativeCo2Kg: number;
  cumulativePm25AvoidedMg: number;
}
