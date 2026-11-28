import ChoiceImpactSimulator from './ChoiceImpactSimulator';
import SmogAssistantChat from './SmogAssistantChat';

/**
 * Side-by-side workspace combining the Choice Impact Simulator and Air Quality Advisor chat.
 *
 * @param {{city: import('../types/vayuTypes').CityInfo, metrics: import('../types/vayuTypes').AirQualityMetrics, profile: import('../types/vayuTypes').HouseholdProfile, apiKey: string, checklistRatio: number, sim: ReturnType<typeof import('../hooks/useSimulatorState').useSimulatorState>}} props - View props.
 * @returns {import('react').ReactElement} Two-column impact and Q&A grid.
 */
export default function ImpactAndAdvisorView({
  city,
  metrics,
  profile,
  apiKey,
  checklistRatio,
  sim,
}) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <ChoiceImpactSimulator
          aqi={metrics?.aqi}
          pm25={metrics?.pm25}
          completedChecklistRatio={checklistRatio}
          enabledIds={sim.enabledSimulatorIds}
          sliderValues={sim.simulatorSliders}
          onToggleAction={sim.toggleSimulatorAction}
          onSelectAll={sim.selectAllSimulatorActions}
          onResetDefaults={sim.resetSimulatorDefaults}
          onChangeSlider={sim.changeSimulatorSlider}
        />
      </div>
      <div className="lg:col-span-6">
        <SmogAssistantChat city={city} metrics={metrics} profile={profile} apiKey={apiKey} />
      </div>
    </div>
  );
}
