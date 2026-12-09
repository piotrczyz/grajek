import type { NativeProps } from './types.ts';

type HeroLinkProps = { title: string; caption: string } & (
  | { onClick: () => void; href?: undefined }
  | { href: string; onClick?: undefined }
);

const LOOK =
  'relative my-3 block w-full overflow-hidden rounded-art bg-(--accent) p-5 pt-[53px] text-left text-ink no-underline ui-rings';

/** The hero entry of the start screen: Art look with rings, rendered as a button (`onClick`) or a link (`href`). */
export function HeroLink({ title, caption, ...target }: HeroLinkProps & Pick<NativeProps<'a'>, 'aria-label'>) {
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
      <a href={target.href} className={LOOK}>
        {body}
      </a>
    );
  }
  return (
    <button type="button" onClick={target.onClick} className={LOOK}>
      {body}
    </button>
  );
}
