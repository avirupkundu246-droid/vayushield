import { Check, Leaf, TrendingDown } from 'lucide-react';
import type { ReactElement } from 'react';
import type { IaqHack, RoutineSlot, SustainableSwap } from '../types/vayuTypes';

const ROUTINE_BADGES: Record<string, { label: string; className: string }> = {
  avoid: { label: 'Stay Indoors', className: 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]' },
  caution: { label: 'Mask Advised', className: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]' },
  safe: { label: 'Better Window', className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]' },
};

export type ChecklistItemCardProps =
  | {
    taskId: string;
    title: string;
    done: boolean;
    onToggle?: (taskId: string) => void;
    variant: 'routine';
    item: RoutineSlot;
  }
  | {
    taskId: string;
    title: string;
    done: boolean;
    onToggle?: (taskId: string) => void;
    variant: 'iaq';
    item: IaqHack;
  }
  | {
    taskId: string;
    title: string;
    done: boolean;
    onToggle?: (taskId: string) => void;
    variant: 'swap';
    item: SustainableSwap;
  };

function RoutineItemBody({
  item,
  titleClass,
}: {
  item: RoutineSlot;
  titleClass: string;
}): ReactElement {
  const badge = ROUTINE_BADGES[item.status] || ROUTINE_BADGES.caution;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold text-[#18181B]">{item.timeBlock}</span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
        >
          {badge.label}
        </span>
      </div>
      <p className={`mt-1.5 text-xs font-semibold ${titleClass}`}>{item.title}</p>
      <p className="mt-1 text-xs leading-relaxed text-[#52525B]">{item.guidance}</p>
      <p className="mt-2 text-[11px] font-medium text-[#1E5631]">For: {item.targetGroup}</p>
    </>
  );
}

function IaqItemBody({ item, titleClass }: { item: IaqHack; titleClass: string }): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <h4 className={`text-xs font-bold ${titleClass}`}>{item.title}</h4>
        <span className="shrink-0 rounded-md border border-[#E4E4E7] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#18181B]">
          {item.estimatedCost}
        </span>
      </div>
      <p className="mt-1 text-[11px] font-semibold text-[#1E5631]">{item.effectiveness}</p>
      <ol className="mt-2.5 space-y-1.5">
        {item.steps.map((step, sIdx) => (
          <li key={sIdx} className="flex items-start gap-2 text-xs leading-relaxed text-[#52525B]">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#E4E4E7] bg-white font-mono text-[10px] font-bold text-[#18181B]">
              {sIdx + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

function SwapItemBody({
  item,
  titleClass,
}: {
  item: SustainableSwap;
  titleClass: string;
}): ReactElement {
  return (
    <>
      <span className="rounded-full border border-[#E4E4E7] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#1E5631]">
        {item.category}
      </span>
      <h4 className={`mt-1.5 text-xs font-bold ${titleClass}`}>{item.swapTitle}</h4>
      <p className="mt-1 text-xs leading-relaxed text-[#52525B]">{item.actionDetail}</p>
      <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        <div className="flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#18181B]">
          <TrendingDown className="h-3.5 w-3.5 shrink-0 text-[#1E5631]" aria-hidden="true" />
          <span>{item.pm25Impact}</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-1.5 text-[11px] font-medium text-[#065F46]">
          <Leaf className="h-3.5 w-3.5 shrink-0 text-[#065F46]" aria-hidden="true" />
          <span>{item.co2Impact}</span>
        </div>
      </div>
    </>
  );
}

function renderChecklistBody(props: ChecklistItemCardProps, titleClass: string): ReactElement {
  if (props.variant === 'routine') {
    return <RoutineItemBody item={props.item} titleClass={titleClass} />;
  }
  if (props.variant === 'iaq') {
    return <IaqItemBody item={props.item} titleClass={titleClass} />;
  }
  return <SwapItemBody item={props.item} titleClass={titleClass} />;
}

/**
 * Reusable interactive checklist row for Daily Routine, Indoor Air Hacks, and Sustainable Swaps.
 */
export default function ChecklistItemCard(props: ChecklistItemCardProps): ReactElement {
  const { taskId, title, done, onToggle } = props;
  const containerClass = done ? 'border-[#BBF7D0] bg-[#F0F7F2]' : 'border-[#E4E4E7] bg-[#FAF9F6]';
  const checkboxClass = done
    ? 'border-[#1E5631] bg-[#1E5631] text-white'
    : 'border-[#D4D4D8] bg-white text-transparent hover:border-[#1E5631]';
  const titleClass = done ? 'text-[#1E5631] line-through' : 'text-[#18181B]';

  return (
    <div className={`rounded-xl border p-3.5 transition ${containerClass}`}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={`Mark ${title} as completed`}
          onClick={() => onToggle?.(taskId)}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${checkboxClass}`}
        >
          <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">{renderChecklistBody(props, titleClass)}</div>
      </div>
    </div>
  );
}
