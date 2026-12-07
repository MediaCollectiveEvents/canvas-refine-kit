type Segment = { id: string; percent: number; color: string };

export default function StackedPercentageBar({ segments, label, className = '' }: {
  segments: Segment[];
  label: string;
  className?: string;
}) {
  return <div role="img" aria-label={label} className={`flex h-7 overflow-hidden rounded-lg bg-white/5 ${className}`}>
    {segments.filter(segment => segment.percent > 0).map(segment => (
      <div key={segment.id} aria-hidden="true" style={{ width: `${segment.percent}%`, backgroundColor: segment.color }} className="border-r border-[#122630] last:border-r-0" />
    ))}
  </div>;
}
