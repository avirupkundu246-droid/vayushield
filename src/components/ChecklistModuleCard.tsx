import type { ReactElement, ReactNode } from 'react';
import { SURFACE_CARD_CLASS } from '../constants/uiClasses';
import type { IaqHack, RoutineSlot, SustainableSwap } from '../types/vayuTypes';
import ChecklistItemCard from './ChecklistItemCard';

export type ChecklistModuleCardProps = (
  | { variant: 'routine'; items: RoutineSlot[] }
  | { variant: 'iaq'; items: IaqHack[] }
  | { variant: 'swap'; items: SustainableSwap[] }
) & {
  icon: ReactNode;
  title: string;
  subtitle: string;
  prefix: string;
  completedTaskIds: string[];
  onToggleTask?: (taskId: string) => void;
};

/**
 * Renders one of the 3 checklist modules (Daily Routine, Indoor Air Hacks, Sustainable Swaps).
 */
export default function ChecklistModuleCard(props: ChecklistModuleCardProps): ReactElement {
  const { icon, title, subtitle, prefix, completedTaskIds, onToggleTask } = props;

  return (
    <article className={`flex flex-col ${SURFACE_CARD_CLASS}`}>
      <div className="mb-4 flex items-center gap-2.5 border-b border-[#F4F4F5] pb-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0F7F2] text-[#1E5631]">
          {icon}
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#18181B]">{title}</h3>
          <p className="text-xs text-[#52525B]">{subtitle}</p>
        </div>
      </div>
      <div className="flex-1 space-y-3">
        {props.variant === 'routine' &&
          props.items.map((item, idx) => (
            <ChecklistItemCard
              key={`${item.title}-${idx}`}
              taskId={`${prefix}-${idx}`}
              title={item.title}
              done={completedTaskIds.includes(`${prefix}-${idx}`)}
              onToggle={onToggleTask}
              variant="routine"
              item={item}
            />
          ))}
        {props.variant === 'iaq' &&
          props.items.map((item, idx) => (
            <ChecklistItemCard
              key={`${item.title}-${idx}`}
              taskId={`${prefix}-${idx}`}
              title={item.title}
              done={completedTaskIds.includes(`${prefix}-${idx}`)}
              onToggle={onToggleTask}
              variant="iaq"
              item={item}
            />
          ))}
        {props.variant === 'swap' &&
          props.items.map((item, idx) => (
            <ChecklistItemCard
              key={`${item.swapTitle}-${idx}`}
              taskId={`${prefix}-${idx}`}
              title={item.swapTitle}
              done={completedTaskIds.includes(`${prefix}-${idx}`)}
              onToggle={onToggleTask}
              variant="swap"
              item={item}
            />
          ))}
      </div>
    </article>
  );
}
