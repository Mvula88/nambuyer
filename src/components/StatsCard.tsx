interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  color: "blue" | "yellow" | "green" | "purple";
}

const colorMap = {
  blue: "bg-brand-50 text-brand-700",
  yellow: "bg-amber-50 text-amber-700",
  green: "bg-brand-50 text-brand-700",
  purple: "bg-stone-100 text-stone-700",
};

export default function StatsCard({
  title,
  value,
  subtitle,
  color,
}: StatsCardProps) {
  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4 sm:p-5 shadow-sm min-w-0">
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${colorMap[color]}`}
      >
        <span className="text-lg font-bold">#</span>
      </div>
      <p className="text-xs text-stone-500 uppercase tracking-wider">{title}</p>
      <p className="text-xl sm:text-2xl font-bold text-stone-900 mt-1 break-words">{value}</p>
      {subtitle && <p className="text-xs text-stone-400 mt-1">{subtitle}</p>}
    </div>
  );
}
