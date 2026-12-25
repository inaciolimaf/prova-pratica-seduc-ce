/** A marker line across the board between two parts: a rule, not a box. */
export function Line({ weight = "light" }: { weight?: "light" | "strong" }) {
  return <hr className="board-line" data-weight={weight} />;
}
