import {
  BUDGET_TIERS,
  COMMUTE_MODES,
  COOKING_FUELS,
  FAMILY_MEMBERS_OPTIONS,
  HOUSING_TYPES,
} from '../data/presets';

/**
 * Inline household filter selectors for family vulnerabilities, housing, commute, fuel, and budget.
 *
 * @param {{profile: import('../types/vayuTypes').HouseholdProfile, onChangeProfile: (next: import('../types/vayuTypes').HouseholdProfile) => void}} props - Component props.
 * @returns {import('react').ReactElement} Filter grid panel.
 */
export default function HouseholdFiltersPanel({ profile, onChangeProfile }) {
  /** @param {string} id */
  const toggleFamilyMember = (id) => {
    const exists = profile.family.includes(id);
    const next = exists ? profile.family.filter((item) => item !== id) : [...profile.family, id];
    onChangeProfile({ ...profile, family: next });
  };

  return (
    <div
      id="household-inline-filters"
      className="mt-4 grid grid-cols-1 gap-4 border-t border-[#E4E4E7] pt-4 md:grid-cols-2 xl:grid-cols-4"
    >
      <div>
        <p className="mb-2 text-xs font-semibold text-[#18181B]">Family Needs</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Family vulnerabilities">
          {FAMILY_MEMBERS_OPTIONS.map((opt) => {
            const selected = profile.family.includes(opt.id);
            const btnClass = selected
              ? 'border-[#1E5631] bg-[#F0F7F2] text-[#1E5631]'
              : 'border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B]';

            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleFamilyMember(opt.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${btnClass}`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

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

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-1">
        <div>
          <label
            htmlFor="commute-select"
            className="mb-1 block text-xs font-semibold text-[#18181B]"
          >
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
          <label
            htmlFor="cooking-fuel-select"
            className="mb-1 block text-xs font-semibold text-[#18181B]"
          >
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

      <div>
        <p className="mb-2 text-xs font-semibold text-[#18181B]">Home Budget</p>
        <div className="grid grid-cols-1 gap-1.5" role="group" aria-label="Budget tier">
          {BUDGET_TIERS.map((tier) => {
            const active = profile.budget === tier.id;
            const tierClass = active
              ? 'border-[#1E5631] bg-[#F0F7F2] text-[#1E5631]'
              : 'border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B]';

            return (
              <button
                key={tier.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeProfile({ ...profile, budget: tier.id })}
                className={`rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition ${tierClass}`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
