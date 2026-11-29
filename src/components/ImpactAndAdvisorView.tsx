import type { ReactElement } from 'react';
import type { SimulatorStateHookResult } from '../hooks/useSimulatorState';
import type { AirQualityMetrics, CityInfo, HouseholdProfile } from '../types/vayuTypes';
import ChoiceImpactSimulator from './ChoiceImpactSimulator';
import SmogAssistantChat from './SmogAssistantChat';

export interface ImpactAndAdvisorViewProps {
  city: CityInfo;
  metrics: AirQualityMetrics;
  profile: HouseholdProfile;
  apiKey: string;
  checklistRatio: number;
  sim: SimulatorStateHookResult;
}

/**
 * Side-by-side workspace combining the Choice Impact Simulator and Air Quality Advisor chat.
 */
export default function ImpactAndAdvisorView({
  city,
  metrics,
  profile,
  apiKey,
  checklistRatio,
  sim,
}: ImpactAndAdvisorViewProps): ReactElement {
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
