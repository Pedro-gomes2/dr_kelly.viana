interface ProgressBarProps {
  value: number; // 0-100
  label?: string;
  color?: "green" | "blue" | "orange" | "red";
  showPercentage?: boolean;
}

export function ProgressBar({
  value,
  label,
  color = "blue",
  showPercentage = true,
}: ProgressBarProps) {
  const colorMap = {
    green: "bg-green-500",
    blue: "bg-blue-500",
    orange: "bg-orange-500",
    red: "bg-red-500",
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        {showPercentage && <span className="font-semibold">{value}%</span>}
      </div>
      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`h-full ${colorMap[color]} transition-all duration-300`}
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
    </div>
  );
}
