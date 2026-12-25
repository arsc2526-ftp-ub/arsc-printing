import { CheckCircleDuotone } from '@/components/icons';
import { getM3LayerVars, M3StateLayer } from '@/components/m3';

/** One row of mutually exclusive print options. */
export function Segmented<T extends string | number>({ label, options, value, onChange, disabled, help }: {
  label: string;
  options: readonly { id: NoInfer<T>; label: string }[];
  value: T;
  onChange: (value: NoInfer<T>) => void;
  disabled?: boolean;
  help?: string;
}) {
  return (
    <div>
      <span className="block text-labelLarge-emphasized mb-space2">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex min-h-12 gap-1 rounded-m bg-[var(--md-sys-color-surface-container-high)] p-1">
        {options.map((option) => {
          const active = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              onClick={() => onChange(option.id)}
              style={getM3LayerVars('secondaryContainer')}
              className={`m3-control flex min-h-11 flex-1 items-center justify-center gap-space2 rounded-s px-2 text-labelLarge transition-[background-color,color,box-shadow] duration-150 ${
                active
                  ? 'bg-[var(--md-sys-color-surface-container-lowest)] text-[var(--md-sys-color-primary)] font-bold shadow-elevation-1'
                  : 'text-[var(--md-sys-color-on-surface-variant)]'
              }`}
            >
              <M3StateLayer />
              {active && <CheckCircleDuotone className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
      {help && <p className="mt-space2 text-bodySmall text-[var(--md-sys-color-on-surface-variant)]">{help}</p>}
    </div>
  );
}
