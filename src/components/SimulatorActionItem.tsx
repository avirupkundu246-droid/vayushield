import { Check } from 'lucide-react';
import type { ReactElement } from 'react';
import type { SimulatorAction } from '../types/vayuTypes';

export interface SimulatorActionItemProps {
  action: SimulatorAction;
  active: boolean;
  sliderVal: number;
  onToggle: (id: string) => void;
  onChangeSlider: (id: string, value: number) => void;
}

/**
 * Single interactive habit toggle card with optional numeric range slider.
 */
export default function SimulatorActionItem({
  action,
  active,
  sliderVal,
  onToggle,
  onChangeSlider,
}: SimulatorActionItemProps): ReactElement {
  const rowClass = active
    ? 'border-[#1E5631]/40 bg-[#F0F7F2]'
    : 'border-[#E4E4E7] bg-[#FAF9F6] hover:border-[#D4D4D8]';
  const boxClass = active
    ? 'border-[#1E5631] bg-[#1E5631] text-white'
    : 'border-[#D4D4D8] bg-white text-transparent hover:border-[#1E5631]';

  return (
    <div className={`rounded-xl border p-3.5 transition ${rowClass}`}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onToggle(action.id)}
          aria-pressed={active}
          aria-label={`Toggle ${action.title}`}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${boxClass}`}
        >
          <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
        </button>

        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onToggle(action.id)}
              className="text-left text-xs font-semibold text-[#18181B]"
            >
              {action.title}
            </button>
            <span className="rounded-full border border-[#E4E4E7] bg-white px-2 py-0.5 text-[10px] font-medium text-[#52525B]">
              {action.category}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#52525B]">{action.description}</p>

          {action.hasSlider && active && (
            <div className="mt-3 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <label htmlFor={`slider-${action.id}`} className="font-medium text-[#52525B]">
                  {action.sliderLabel}
                </label>
                <span className="font-mono font-semibold text-[#1E5631]">
                  {sliderVal} {action.sliderUnit}
                </span>
              </div>
              <input
                id={`slider-${action.id}`}
                type="range"
                min={action.sliderMin}
                max={action.sliderMax}
                step={action.sliderStep}
                value={sliderVal}
                aria-describedby={`slider-desc-${action.id}`}
                onChange={(e) => onChangeSlider(action.id, Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[#1E5631]"
              />
              <span id={`slider-desc-${action.id}`} className="sr-only">
                Adjust {action.sliderLabel} between {action.sliderMin} and {action.sliderMax}{' '}
                {action.sliderUnit}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
