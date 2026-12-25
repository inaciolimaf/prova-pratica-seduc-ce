/**
 * Digits that roll to a new value: each character is keyed by its position and value, so only a digit that changed
 * mounts again and rolls in. The whole value stays readable as text for a screen reader.
 */
export function RollingNumber({ value }: { value: string }) {
  return (
    <span className="tabular inline-flex">
      {[...value].map((char, index) => (
        <span key={`${index}-${char}`} className="roll-digit">
          {char}
        </span>
      ))}
    </span>
  );
}
