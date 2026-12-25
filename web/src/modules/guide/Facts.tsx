/** The key numbers of a section: the figure in the display face (tabular), then what it means, a hairline between rows. */
export function Facts({ items }: { items: { value: string; label: string }[] }) {
  return (
    <dl className="guide-facts">
      {items.map((item) => (
        <div key={item.value} className="guide-facts-row">
          <dt className="guide-facts-figure">{item.value}</dt>
          <dd className="guide-facts-label">{item.label}</dd>
        </div>
      ))}
    </dl>
  );
}
