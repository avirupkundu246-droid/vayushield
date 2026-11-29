import type { ReactElement } from 'react';
import type {
  ActionPlan,
  AirQualityMetrics,
  CityInfo,
  HouseholdProfile,
  PlanMeta,
  TrackerSummary,
} from '../types/vayuTypes';
import ActionPlanCards from './ActionPlanCards';
import AqiOverviewBanner from './AqiOverviewBanner';
import CityAndHouseholdBar from './CityAndHouseholdBar';

export interface TodayDashboardViewProps {
  selectedCity: CityInfo;
  onSelectCity: (city: CityInfo) => void;
  profile: HouseholdProfile;
  onChangeProfile: (next: HouseholdProfile) => void;
  metrics: AirQualityMetrics;
  aqiLoading: boolean;
  aqiError: string;
  isSampleMode: boolean;
  plan: ActionPlan;
  isGenerating: boolean;
  planMeta: PlanMeta;
  planError: string;
  onOpenApiModal: () => void;
  onGeneratePlan: () => void;
  cooldownSeconds: number;
  hasAnyKey: boolean;
  isStaleForGemini: boolean;
  completedTaskIds: string[];
  onToggleTask: (id: string) => void;
  tracker: TrackerSummary;
}

/**
 * Primary Today's Plan view combining city/household controls, live AQI overview,
 * and the interactive daily checklist.
 */
export default function TodayDashboardView(props: TodayDashboardViewProps): ReactElement {
  return (
    <>
      <CityAndHouseholdBar
        selectedCity={props.selectedCity}
        onSelectCity={props.onSelectCity}
        profile={props.profile}
        onChangeProfile={props.onChangeProfile}
      />
      <AqiOverviewBanner
        city={props.selectedCity}
        metrics={props.metrics}
        loading={props.aqiLoading}
        error={props.aqiError}
        onRefresh={() => props.onSelectCity(props.selectedCity)}
        isSampleMode={props.isSampleMode}
        family={props.profile.family}
      />
      <ActionPlanCards
        plan={props.plan}
        isGenerating={props.isGenerating}
        planMeta={props.planMeta}
        error={props.planError}
        onOpenApiModal={props.onOpenApiModal}
        onGeneratePlan={props.onGeneratePlan}
        cooldownSeconds={props.cooldownSeconds}
        hasApiKey={props.hasAnyKey}
        isStaleForGemini={props.isStaleForGemini}
        completedTaskIds={props.completedTaskIds}
        onToggleTask={props.onToggleTask}
        tracker={props.tracker}
      />
    </>
  );
}
