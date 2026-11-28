import { Loader2, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { API_CONSTANTS } from '../constants/airQualityConstants';
import { searchCities } from '../services/airQuality';
import { sanitizeUserText } from '../utils/sanitize';

/**
 * Debounced Open-Meteo city search input with accessible autocomplete listbox.
 *
 * @param {{selectedCity: import('../types/vayuTypes').CityInfo, onSelectCity: (city: import('../types/vayuTypes').CityInfo) => void}} props - Component props.
 * @returns {import('react').ReactElement} City search box and dropdown.
 */
export default function CitySearchInput({ selectedCity, onSelectCity }) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(
    /** @type {import('../types/vayuTypes').CityInfo[]} */ ([])
  );
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    const trimmed = sanitizeUserText(query, API_CONSTANTS.maxSearchQueryLength);
    if (trimmed.length < API_CONSTANTS.minSearchChars) return undefined;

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
        const errObj = /** @type {any} */ (err);
        if (errObj?.name !== 'AbortError' && !controller.signal.aborted) setSearchResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, API_CONSTANTS.searchDebounceMs);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  /** @param {import('react').ChangeEvent<HTMLInputElement>} e */
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    if (
      sanitizeUserText(val, API_CONSTANTS.maxSearchQueryLength).length <
      API_CONSTANTS.minSearchChars
    ) {
      setSearchResults([]);
      setShowDropdown(false);
    }
  };

  return (
    <div className="relative w-full sm:max-w-xs">
      <label htmlFor="city-search-input" className="sr-only">
        Search city for live air quality
      </label>
      <div className="flex items-center rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3 py-2 focus-within:border-[#1E5631] focus-within:bg-white">
        <Search className="mr-2 h-4 w-4 shrink-0 text-[#52525B]" aria-hidden="true" />
        <input
          id="city-search-input"
          type="text"
          value={query}
          maxLength={API_CONSTANTS.maxSearchQueryLength}
          aria-describedby="city-search-hint"
          aria-expanded={showDropdown && searchResults.length > 0}
          onChange={handleSearchChange}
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
      <span id="city-search-hint" className="sr-only">
        Type at least two characters to search global cities via Open-Meteo Geocoding.
      </span>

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
              aria-selected={
                selectedCity.name === city.name && selectedCity.country === city.country
              }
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
  );
}
