interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  label: string;
  stateLabel?: string;
  disabled?: boolean;
  title?: string;
  testId?: string;
  compact?: boolean;
}

/**
 * Reusable accessible binary switch with unmistakable ON/OFF visual differentiation
 * (color + border + sliding knob position + state label) across Light and Dark themes.
 */
export function ToggleSwitch({
  checked,
  onChange,
  label,
  stateLabel,
  disabled = false,
  title,
  testId,
  compact = false,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      title={title}
      data-testid={testId}
      data-state={checked ? 'on' : 'off'}
      className={`vcs-toggle ${checked ? 'is-on' : 'is-off'}${compact ? ' is-compact' : ''}`}
      onClick={() => {
        if (disabled) return;
        onChange();
      }}
    >
      <span className="vcs-toggle-track" aria-hidden="true">
        <span className="vcs-toggle-knob" />
      </span>
      <span className="vcs-toggle-label">{label}</span>
      {stateLabel && <span className="vcs-toggle-state">{stateLabel}</span>}
    </button>
  );
}
