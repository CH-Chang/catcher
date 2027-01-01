interface SwitchProps {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}

export const Switch = ({ label, checked, disabled, onChange }: SwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={onChange}
    className="group grid h-11 w-14 shrink-0 place-items-center rounded-full disabled:opacity-50"
  >
    <span className="flex h-7 w-12 items-center rounded-full bg-muted/50 p-1 transition-colors duration-300 group-hover:bg-muted group-aria-checked:bg-accent">
      <span className="h-5 w-5 rounded-full bg-white shadow transition-all duration-400 ease-glide group-active:w-6 group-aria-checked:translate-x-5 group-active:group-aria-checked:translate-x-4" />
    </span>
  </button>
);
