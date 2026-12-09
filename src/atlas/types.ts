import type { AriaAttributes, AriaRole, ComponentPropsWithoutRef, ElementType } from 'react';

/** Native props of an element without the style escape hatches: screens cannot restyle a component. */
export type NativeProps<T extends ElementType> = Omit<ComponentPropsWithoutRef<T>, 'className' | 'style'>;

/** The attributes every container component passes through: aria-*, role, id and a test id. */
export type Passthrough = AriaAttributes & { role?: AriaRole; id?: string; 'data-testid'?: string };
