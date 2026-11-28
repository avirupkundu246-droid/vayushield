import {
  Building2,
  Car,
  Flame,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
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

export default function HouseholdProfiler({
  selectedCity,
  onSelectCity,
  profile,
  onChangeProfile,
  onGeneratePlan,
  isGenerating,
  cooldownSeconds = 0,
}) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    const trimmed = sanitizeUserText(query, 100);
    if (trimmed.length < 2) {
      return;
    }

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

  return (
    <aside
      aria-label="Hyper-local city and household profiler"
      className="flex flex-col gap-5 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 shadow-xl backdrop-blur-md lg:p-5"
    >
      {/* City Search & Quick Presets */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            Hyper-Local City
          </span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-400">
            Open-Meteo Live
          </span>
        </div>

        <div className="relative">
          <div className="flex items-center rounded-xl border border-slate-700/90 bg-slate-950/90 px-3 py-2 focus-within:border-emerald-500/80 focus-within:ring-2 focus-within:ring-emerald-500/20">
            <Search className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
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
              className="w-full bg-transparent text-sm text-white placeholder-slate-400 outline-none"
            />
            {searching && (
              <Loader2
                aria-label="Searching cities"
                role="status"
                className="ml-2 h-4 w-4 animate-spin text-emerald-400"
              />
            )}
          </div>

          {showDropdown && searchResults.length > 0 && (
            <div
              role="listbox"
              aria-label="City search results"
              className="absolute z-30 mt-1.5 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-1 shadow-2xl"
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
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition hover:bg-slate-800"
                >
                  <div>
                    <p className="font-medium text-white">{city.name}</p>
                    <p className="text-[11px] text-slate-400">
                      {[city.admin1, city.country].filter(Boolean).join(', ')}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {city.latitude.toFixed(1)}, {city.longitude.toFixed(1)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* High-Smog Presets */}
        <div className="mt-2.5 flex flex-wrap gap-1.5" role="group" aria-label="High-smog preset cities">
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
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-slate-800/80" />

      {/* Family Composition */}
      <div>
        <span className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
          <Users className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          Family Vulnerabilities
        </span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Family vulnerabilities">
          {FAMILY_MEMBERS_OPTIONS.map((opt) => {
            const selected = profile.family.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleFamilyMember(opt.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  selected
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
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
        <span className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
          <Building2 className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          Housing Type
        </span>
        <div className="space-y-1.5" role="group" aria-label="Housing type">
          {HOUSING_TYPES.map((item) => {
            const active = profile.housing === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeProfile({ ...profile, housing: item.id })}
                className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? 'border-sky-500/50 bg-sky-500/10 text-white'
                    : 'border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <p className="text-xs font-semibold">{item.label}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">{item.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Commute & Cooking Fuel */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <div>
          <label
            htmlFor="commute-select"
            className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase"
          >
            <Car className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
            Primary Commute
          </label>
          <select
            id="commute-select"
            value={profile.commute}
            onChange={(e) => onChangeProfile({ ...profile, commute: e.target.value })}
            className="w-full rounded-xl border border-slate-700/90 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-100 outline-none focus:border-emerald-500"
          >
            {COMMUTE_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cooking-fuel-select"
            className="mb-1.5 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase"
          >
            <Flame className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
            Cooking Fuel
          </label>
          <select
            id="cooking-fuel-select"
            value={profile.cookingFuel}
            onChange={(e) => onChangeProfile({ ...profile, cookingFuel: e.target.value })}
            className="w-full rounded-xl border border-slate-700/90 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-100 outline-none focus:border-emerald-500"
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
        <span className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
          <Wallet className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
          Budget Tier for Hacks
        </span>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Budget tier">
          {BUDGET_TIERS.map((tier) => {
            const active = profile.budget === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeProfile({ ...profile, budget: tier.id })}
                title={tier.hint}
                className={`rounded-xl border px-2 py-2 text-center text-[11px] font-semibold transition ${
                  active
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Generate CTA */}
      <button
        type="button"
        onClick={onGeneratePlan}
        disabled={isGenerating || cooldownSeconds > 0}
        className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isGenerating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Generating Tailored Plan...
          </>
        ) : cooldownSeconds > 0 ? (
          <>
            <Sparkles className="h-4 w-4" />
            Retry in {cooldownSeconds}s
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Generate Personalized AI Plan
          </>
        )}
      </button>
    </aside>
  );
}
