import type { Scope } from "../api";

type Props = { value: Scope; onChange: (scope: Scope) => void };

const OPTIONS: { value: Scope; label: string }[] = [
  { value: "mine", label: "As minhas" },
  { value: "household", label: "Da casa" },
];

export function ScopeSwitch({ value, onChange }: Props) {
  return (
    <div className="segmented" role="tablist" aria-label="Que despesas mostrar">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          className={value === option.value ? "active" : ""}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
