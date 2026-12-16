/**
 * Skips a scene over a portrait (Wild Forms, Crimson Thirst). The whole
 * portrait is the target, so it's big enough to tap.
 */
export function SkipButton({ onSkip }: { onSkip: () => void }) {
  return (
    <button
      type="button"
      aria-label="Skip"
      className="pointer-events-auto absolute inset-0 cursor-pointer bg-transparent"
      onClick={onSkip}
    />
  );
}
