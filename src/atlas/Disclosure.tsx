import { useId, useState, type ReactNode } from 'react';

interface DisclosureProps {
  summary: ReactNode;
  /** Controlled when given; otherwise the component keeps its own state. */
  open?: boolean;
  onToggle?: (open: boolean) => void;
  children: ReactNode;
}

/** A button that shows or hides a region (`aria-expanded`, `aria-controls`). */
export function Disclosure({ summary, open: controlled, onToggle, children }: DisclosureProps) {
  const [inner, setInner] = useState(false);
  const regionId = useId();
  const open = controlled ?? inner;
  const toggle = () => {
    if (controlled === undefined) setInner(!open);
    onToggle?.(!open);
  };
  return (
    <div className="my-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={regionId}
        onClick={toggle}
        className="flex min-h-[47px] w-full items-center justify-between rounded-atlas-button border border-(--atlas-outline) bg-transparent px-[14px] py-[10px] font-bold text-inherit"
      >
        {summary}
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      <div id={regionId} hidden={!open}>
        {open ? children : null}
      </div>
    </div>
  );
}
