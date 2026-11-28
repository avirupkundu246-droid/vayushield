import { ChevronDown, ChevronUp, Loader2, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BUDGET_TIERS,
  COMMUTE_MODES,
  COOKING_FUELS,
  FAMILY_MEMBERS_OPTIONS,
  HOUSING_TYPES,
  PRESET_CITIES,
} from '../data/presets';
import { searchCities } from '../services/airQuality';
import { sanitizeUserText } from '../utils/sanitize';

export default function CityAndHouseholdBar({
  selectedCity,
  onSelectCity,
  profile,
  onChangeProfile,
}) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const trimmed = sanitizeUserText(query, 100);
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchCities(trimmed, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setSearchResults(results);
          setShowDropdown(true);
        }
      } catch (err) {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          setSearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 320);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  const toggleFamilyMember = (id) => {
    const exists = profile.family.includes(id);
    const next = exists
      ? profile.family.filter((item) => item !== id)
      : [...profile.family, id];
    onChangeProfile({ ...profile, family: next });
  };

  const activeTags = [
    ...profile.family.map((id) => FAMILY_MEMBERS_OPTIONS.find((f) => f.id === id)?.label || id),
    HOUSING_TYPES.find((h) => h.id === profile.housing)?.label,
    COMMUTE_MODES.find((c) => c.id === profile.commute)?.label,
    COOKING_FUELS.find((f) => f.id === profile.cookingFuel)?.label,
    BUDGET_TIERS.find((b) => b.id === profile.budget)?.label,
  ].filter(Boolean);

  return (
    <section
      aria-label="City and household context"
      className="rounded-2xl border border-[#E4E4E7] bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* City Search & Quick Presets */}
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <div className="flex items-center rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 focus-within:border-[#1E5631] focus-within:bg-white">
              <Search className="mr-2 h-4 w-4 shrink-0 text-[#52525B]" aria-hidden="true" />
              <input
                type="text"
                value={query}
                maxLength={100}
                aria-label="Search city for live air quality"
                aria-expanded={showDropdown && searchResults.length > 0}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  if (sanitizeUserText(val, 100).length < 2) {
                    setSearchResults([]);
                    setShowDropdown(false);
                  }
                }}
                onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
                placeholder="Search any city (e.g., Patna, Dhaka)..."
                className="w-full bg-transparent text-sm text-[#18181B] placeholder-[#71717A] outline-none"
              />
              {searching && (
                <Loader2
                  role="status"
                  aria-label="Searching cities"
                  className="ml-2 h-4 w-4 animate-spin text-[#1E5631]"
                />
              )}
            </div>

            {showDropdown && searchResults.length > 0 && (
              <div
                role="listbox"
                aria-label="City search results"
                className="absolute z-30 mt-1.5 max-h-56 w-full overflow-y-auto rounded-xl border border-[#E4E4E7] bg-white p-1 shadow-lg"
              >
                {searchResults.map((city) => (
                  <button
                    key={city.id}
                    type="button"
                    role="option"
                    aria-selected={selectedCity.name === city.name && selectedCity.country === city.country}
                    onClick={() => {
                      onSelectCity(city);
                      setQuery('');
                      setShowDropdown(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-[#F0F7F2]"
                  >
                    <div>
                      <p className="font-semibold text-[#18181B]">{city.name}</p>
                      <p className="text-[11px] text-[#52525B]">
                        {[city.admin1, city.country].filter(Boolean).join(', ')}
                      </p>
                    </div>
                    <span className="font-mono text-[10px] text-[#52525B]">
                      {city.latitude.toFixed(1)}, {city.longitude.toFixed(1)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Preset Cities */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preset cities">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-[#52525B]">
              <MapPin className="h-3.5 w-3.5 text-[#1E5631]" aria-hidden="true" />
              Cities:
            </span>
            {PRESET_CITIES.map((city) => {
              const active = selectedCity.name === city.name && selectedCity.country === city.country;
              return (
                <button
                  key={city.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectCity(city)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-[#1E5631] bg-[#F0F7F2] text-[#1E5631]'
                      : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#D4D4D8] hover:text-[#18181B]'
                  }`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Customize Household Toggle */}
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

      {/* Inline Household Tags Summary */}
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

      {/* Collapsible Inline Household Filters */}
      {showFilters && (
        <div
          id="household-inline-filters"
          className="mt-4 grid grid-cols-1 gap-4 border-t border-[#E4E4E7] pt-4 md:grid-cols-2 xl:grid-cols-4"
        >
          {/* Family Vulnerabilities */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#18181B]">Family Needs</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Family vulnerabilities">
              {FAMILY_MEMBERS_OPTIONS.map((opt) => {
                const selected = profile.family.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleFamilyMember(opt.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                      selected
                        ? 'border-[#1E5631] bg-[#F0F7F2] text-[#1E5631]'
                        : 'border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Housing Type */}
          <div>
            <label htmlFor="housing-select" className="mb-2 block text-xs font-semibold text-[#18181B]">
              Home Type
            </label>
            <select
              id="housing-select"
              value={profile.housing}
              onChange={(e) => onChangeProfile({ ...profile, housing: e.target.value })}
              className="w-full rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#18181B] outline-none focus:border-[#1E5631]"
            >
              {HOUSING_TYPES.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.label}
                </option>
              ))}
            </select>
          </div>

          {/* Commute & Cooking Fuel */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-1">
            <div>
              <label htmlFor="commute-select" className="mb-1 block text-xs font-semibold text-[#18181B]">
                Daily Commute
              </label>
              <select
                id="commute-select"
                value={profile.commute}
                onChange={(e) => onChangeProfile({ ...profile, commute: e.target.value })}
                className="w-full rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#18181B] outline-none focus:border-[#1E5631]"
              >
                {COMMUTE_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cooking-fuel-select" className="mb-1 block text-xs font-semibold text-[#18181B]">
                Cooking Fuel
              </label>
              <select
                id="cooking-fuel-select"
                value={profile.cookingFuel}
                onChange={(e) => onChangeProfile({ ...profile, cookingFuel: e.target.value })}
                className="w-full rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#18181B] outline-none focus:border-[#1E5631]"
              >
                {COOKING_FUELS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Budget Tier */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[#18181B]">Home Budget</p>
            <div className="grid grid-cols-1 gap-1.5" role="group" aria-label="Budget tier">
              {BUDGET_TIERS.map((tier) => {
                const active = profile.budget === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeProfile({ ...profile, budget: tier.id })}
                    className={`rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition ${
                      active
                        ? 'border-[#1E5631] bg-[#F0F7F2] text-[#1E5631]'
                        : 'border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B]'
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
