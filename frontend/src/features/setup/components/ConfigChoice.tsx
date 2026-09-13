export function ConfigChoice({ label, value, options, onChange }: { label: string; value: number; options: number[]; onChange: (value: number) => void }) {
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
            onClick={() => onChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}
