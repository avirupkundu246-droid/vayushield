import { ChevronDown, ChevronUp, MapPin, SlidersHorizontal } from 'lucide-react';
import { type ReactElement, useState } from 'react';
import { SURFACE_CARD_CLASS } from '../constants/uiClasses';
import {
  BUDGET_TIERS,
  COMMUTE_MODES,
  COOKING_FUELS,
  FAMILY_MEMBERS_OPTIONS,
  HOUSING_TYPES,
  PRESET_CITIES,
} from '../data/presets';
import type { CityInfo, HouseholdProfile } from '../types/vayuTypes';
import CitySearchInput from './CitySearchInput';
import HouseholdFiltersPanel from './HouseholdFiltersPanel';

export interface CityAndHouseholdBarProps {
  selectedCity: CityInfo;
  onSelectCity: (city: CityInfo) => void;
  profile: HouseholdProfile;
  onChangeProfile: (next: HouseholdProfile) => void;
}

function buildActiveProfileTags(profile: HouseholdProfile): string[] {
  const familyLabels = profile.family.map(
    (id) => FAMILY_MEMBERS_OPTIONS.find((f) => f.id === id)?.label || id
  );
  const singleLabels = [
    HOUSING_TYPES.find((h) => h.id === profile.housing)?.label,
    COMMUTE_MODES.find((c) => c.id === profile.commute)?.label,
    COOKING_FUELS.find((f) => f.id === profile.cookingFuel)?.label,
    BUDGET_TIERS.find((b) => b.id === profile.budget)?.label,
  ].filter((label): label is string => Boolean(label));

  return [...familyLabels, ...singleLabels];
}

function isSameCity(a: CityInfo, b: CityInfo): boolean {
  return a.name === b.name && a.country === b.country;
}

/**
 * Compact city search, preset city pills, and collapsible inline household filters.
 */
export default function CityAndHouseholdBar({
  selectedCity,
  onSelectCity,
  profile,
  onChangeProfile,
}: CityAndHouseholdBarProps): ReactElement {
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const activeTags = buildActiveProfileTags(profile);

  return (
    <section aria-label="City and household context" className={`${SURFACE_CARD_CLASS} p-4 sm:p-5`}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <CitySearchInput selectedCity={selectedCity} onSelectCity={onSelectCity} />

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Preset cities"
          >
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-[#52525B]">
              <MapPin className="h-3.5 w-3.5 text-[#1E5631]" aria-hidden="true" />
              Cities:
            </span>
            {PRESET_CITIES.map((city) => {
              const active = isSameCity(selectedCity, city);
              const pillClass = active
                ? 'border-[#1E5631] bg-[#F0F7F2] text-[#1E5631]'
                : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#D4D4D8] hover:text-[#18181B]';
              return (
                <button
                  key={city.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectCity(city)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${pillClass}`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          aria-expanded={showFilters}
          aria-controls="household-inline-filters"
          onClick={() => setShowFilters((prev) => !prev)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#18181B] transition hover:border-[#1E5631] hover:bg-[#F0F7F2] hover:text-[#1E5631]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#1E5631]" aria-hidden="true" />
          Customize Household
          {showFilters ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#F4F4F5] pt-3">
        <span className="mr-1 text-[11px] font-semibold text-[#52525B]">Household:</span>
        {activeTags.map((tag) => (
          <span
            key={tag}
            className="rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#18181B]"
          >
            {tag}
          </span>
        ))}
      </div>

      {showFilters && <HouseholdFiltersPanel profile={profile} onChangeProfile={onChangeProfile} />}
    </section>
  );
}
