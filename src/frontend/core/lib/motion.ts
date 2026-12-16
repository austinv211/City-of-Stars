/**
 * The shared transition kit (decision 0032; stage 2 demo pick: standard
 * timing). Add-ons get these through `@/addons/sdk`, so every add-on moves
 * the same way. With reduced motion, use `reduced` instead: a short fade
 * with no movement.
 */
export const EASE = [0.2, 0.8, 0.2, 1] as const;

export const transitions = {
  /** Panels, cards, notices arriving. */
  enter: { duration: 0.2, ease: EASE },
  /** One form becoming another. */
  transform: { duration: 0.6, ease: EASE },
  /** A rest scene, in all. */
  rest: { duration: 1.8, ease: EASE },
  /** Every preset, when the device asks for reduced motion. */
  reduced: { duration: 0.12, ease: "linear" as const },
};

export const enterFrom = { opacity: 0, y: 14 };
export const enterTo = { opacity: 1, y: 0 };
