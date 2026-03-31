import { Wifi, Settings, Clock, HelpCircle } from "lucide-react";

interface SummaryCardsProps {
  summary: {
    networkErrors: number;
    configErrors: number;
    dependencyErrors: number;
    unknownErrors: number;
  };
}

const cards = [
  {
    key: "networkErrors" as const,
    label: "Network Errors",
    icon: Wifi,
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
    dot: "bg-red-500",
  },
  {
    key: "configErrors" as const,
    label: "Config Errors",
    icon: Settings,
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/20",
    dot: "bg-orange-500",
  },
  {
    key: "dependencyErrors" as const,
    label: "Dependency Issues",
    icon: Clock,
    color: "text-yellow-400",
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/20",
    dot: "bg-yellow-500",
  },
  {
    key: "unknownErrors" as const,
    label: "Unknown",
    icon: HelpCircle,
    color: "text-gray-400",
    bg: "bg-gray-500/10",
    border: "border-gray-500/20",
    dot: "bg-gray-500",
  },
];

export function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map(({ key, label, icon: Icon, color, bg, border, dot }) => (
        <div
          key={key}
          className={`${bg} border ${border} rounded-xl p-4 flex flex-col gap-2`}
        >
          <div className="flex items-center justify-between">
            <Icon className={`w-4 h-4 ${color}`} />
            {summary[key] > 0 && (
              <span className={`w-2 h-2 rounded-full ${dot} animate-pulse`} />
            )}
          </div>
          <div className={`text-3xl font-bold ${color} font-mono`}>
            {summary[key]}
          </div>
          <div className="text-xs text-gray-500">{label}</div>
        </div>
      ))}
    </div>
  );
}
