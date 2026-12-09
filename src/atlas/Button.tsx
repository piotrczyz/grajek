import type { NativeProps } from './types.ts';

type Variant = 'primary' | 'outline';

const BASE =
  'flex min-h-[47px] w-full items-center justify-center rounded-atlas-button px-[14px] py-[10px] text-center font-bold no-underline hover:brightness-95';
const VARIANT: Record<Variant, string> = {
  primary: 'border-0 bg-(--atlas-btn-bg) text-(--atlas-btn-fg)',
  outline: 'border border-(--atlas-outline) bg-transparent text-inherit',
};

export function Button({
  variant = 'primary',
  type = 'button',
  ...rest
}: NativeProps<'button'> & { variant?: Variant }) {
  return <button type={type} {...rest} className={`${BASE} ${VARIANT[variant]}`} />;
}

export function LinkButton({ variant = 'primary', ...rest }: NativeProps<'a'> & { variant?: Variant }) {
  return <a {...rest} className={`${BASE} ${VARIANT[variant]}`} />;
}
