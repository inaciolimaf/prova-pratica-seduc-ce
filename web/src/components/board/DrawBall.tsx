/** A draw ball: the number of a 2018 theme (the ten themes were drawn by number). `drawn` fills it in marker. */
export function DrawBall({
  number,
  drawn = false,
  label,
}: {
  number: number;
  drawn?: boolean;
  label?: string;
}) {
  return (
    <span
      className={`ball ${drawn ? "ball-drop" : ""}`}
      data-drawn={drawn ? "" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {number}
    </span>
  );
}
