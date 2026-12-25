import type { $Transition, VariantType } from 'motion-v';

/** Fast, crisp spring for tabs, segmented pills, active rings, and small controls. */
export const pillSpring: $Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 38,
  mass: 0.8,
};

/** Snappy, restrained spring for floating buttons, badges, tooltips, and micro popups. */
export const crispSpring: $Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 36,
  mass: 0.85,
};

/** Critically damped spring for larger surfaces, accordions, and pull-to-refresh rebound. */
export const sheetSpring: $Transition = {
  type: 'spring',
  stiffness: 390,
  damping: 35,
  mass: 0.9,
};

/** Apple-like exponential ease-out: fast start, smooth settle, zero bounce. */
export const crispEase = [0.22, 1, 0.36, 1] as const;

export const tactilePress: VariantType = {
  scale: 0.97,
  transition: { duration: 0.1, ease: crispEase },
};

export const iconPress: VariantType = {
  scale: 0.92,
  transition: { duration: 0.1, ease: crispEase },
};
