import ActionPlanCards from './ActionPlanCards';
import AqiOverviewBanner from './AqiOverviewBanner';
import CityAndHouseholdBar from './CityAndHouseholdBar';

/**
 * Primary Today's Plan view combining city/household controls, live AQI overview,
 * and the interactive daily checklist.
 *
 * @param {{selectedCity: import('../types/vayuTypes').CityInfo, onSelectCity: (city: import('../types/vayuTypes').CityInfo) => void, profile: import('../types/vayuTypes').HouseholdProfile, onChangeProfile: (next: import('../types/vayuTypes').HouseholdProfile) => void, metrics: import('../types/vayuTypes').AirQualityMetrics, aqiLoading: boolean, aqiError: string, isSampleMode: boolean, plan: import('../types/vayuTypes').ActionPlan, isGenerating: boolean, planMeta: import('../types/vayuTypes').PlanMeta, planError: string, onOpenApiModal: () => void, onGeneratePlan: () => void, cooldownSeconds: number, hasAnyKey: boolean, isStaleForGemini: boolean, completedTaskIds: string[], onToggleTask: (id: string) => void, tracker: import('../types/vayuTypes').TrackerSummary}} props - Today view props.
 * @returns {import('react').ReactElement} Today dashboard stack.
 */
export default function TodayDashboardView(props) {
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
