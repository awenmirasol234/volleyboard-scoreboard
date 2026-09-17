export function ConfigChoice({ label, value, options, labels, onChange }: { label: string; value: string | number; options: Array<string | number>; labels?: Record<string, string>; onChange: (value: never) => void }) {
  return (
    <div className="config-field">
      <label>{label}</label>
      <div className="config-options">
        {options.map((option) => (
          <button
            key={option}
            className={value === option ? 'is-active' : ''}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option as never)}
          >
            {labels?.[String(option)] ?? option}
          </button>
        ))}
      </div>
    </div>
  );
}
