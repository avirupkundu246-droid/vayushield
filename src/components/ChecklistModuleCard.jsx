import ChecklistItemCard from './ChecklistItemCard';

/**
 * Renders one of the 3 checklist modules (Daily Routine, Indoor Air Hacks, Sustainable Swaps).
 *
 * @param {{icon: import('react').ReactNode, title: string, subtitle: string, items: any[], variant: 'routine' | 'iaq' | 'swap', prefix: string, completedTaskIds: string[], onToggleTask?: (taskId: string) => void}} props - Module card props.
 * @returns {import('react').ReactElement} Checklist module article.
 */
export default function ChecklistModuleCard({
  icon,
  title,
  subtitle,
  items,
  variant,
  prefix,
  completedTaskIds,
  onToggleTask,
}) {
  return (
    <article className="flex flex-col rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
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
        {(items || []).map((item, idx) => {
          const itemTitle = variant === 'swap' ? item.swapTitle : item.title;
          const taskId = `${prefix}-${idx}`;
          return (
            <ChecklistItemCard
              key={`${itemTitle}-${idx}`}
              taskId={taskId}
              title={itemTitle}
              done={completedTaskIds.includes(taskId)}
              onToggle={onToggleTask}
              variant={variant}
              item={item}
            />
          );
        })}
      </div>
    </article>
  );
}
