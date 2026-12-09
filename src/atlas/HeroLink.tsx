import type { NativeProps } from './types.ts';

type HeroLinkProps = { title: string; caption: string } & (
  | { onClick: () => void; href?: undefined }
  | { href: string; onClick?: undefined }
);

const LOOK =
  'relative my-3 block w-full overflow-hidden rounded-atlas-art bg-(--atlas-accent) p-5 pt-[53px] text-left text-atlas-ink no-underline atlas-rings';

/** The hero entry of the start screen: Art look with rings, rendered as a button (`onClick`) or a link (`href`). */
export function HeroLink({ title, caption, 'aria-label': ariaLabel, ...target }: HeroLinkProps & Pick<NativeProps<'a'>, 'aria-label'>) {
  const body = (
    <>
      <strong className="my-[7px] block text-[clamp(42px,12vw,75px)] leading-[1.05] font-extrabold tracking-[-0.075em]">
        {title}
      </strong>{' '}
      {caption}
    </>
  );
  if (target.href !== undefined) {
    return (
      <a href={target.href} aria-label={ariaLabel} className={LOOK}>
        {body}
      </a>
    );
  }
  return (
    <button type="button" aria-label={ariaLabel} onClick={target.onClick} className={LOOK}>
      {body}
    </button>
  );
}
