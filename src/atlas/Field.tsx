import type { ReactNode } from 'react';
import type { NativeProps } from './types.ts';

interface FieldProps {
  label: ReactNode;
  /** The id of the control inside. Hint and error get `<htmlFor>-hint` and `<htmlFor>-error`. */
  htmlFor: string;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}

/** A label above a control, with an optional hint and error. Wire `aria-describedby` on the control to the ids above. */
export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div className="my-3">
      <label htmlFor={htmlFor} className="mb-[5px] block font-semibold">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`${htmlFor}-hint`} className="mt-1 text-[14px] opacity-[0.86]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1 text-[14px] font-bold">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const CONTROL =
  'block w-full min-h-[46px] rounded-atlas-field border border-atlas-field-line bg-atlas-milk p-[10px] text-atlas-ink';

export function TextInput({ type = 'text', ...rest }: NativeProps<'input'>) {
  return <input type={type} {...rest} className={CONTROL} />;
}

export function Select(props: NativeProps<'select'>) {
  return <select {...props} className={CONTROL} />;
}

export function TextArea(props: NativeProps<'textarea'>) {
  return <textarea {...props} className={`${CONTROL} resize-y`} />;
}
