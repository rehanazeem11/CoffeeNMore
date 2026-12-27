import type { DietaryType } from '../types/cafe';

const DIETARY_STYLES: Record<
  DietaryType,
  { border: string; fill: string; label: string }
> = {
  veg: {
    border: 'border-sage',
    fill: 'bg-sage',
    label: 'Vegetarian',
  },
  egg: {
    border: 'border-egg',
    fill: 'bg-egg',
    label: 'Contains Egg',
  },
  'non-veg': {
    border: 'border-meat',
    fill: 'bg-meat',
    label: 'Non-Vegetarian',
  },
};

export function DietaryBadge({ dietary }: { dietary: DietaryType }) {
  const style = DIETARY_STYLES[dietary];
  return (
    <span
      title={style.label}
      aria-label={style.label}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] ${style.border} bg-white/80`}
    >
      <span className={`h-2 w-2 rounded-full ${style.fill}`} />
    </span>
  );
}
