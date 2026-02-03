import { ConditionType } from "@/types/character";

interface ConditionBadgeProps {
  condition: ConditionType;
  size?: "sm" | "md";
  onRemove?: () => void;
}

const CONDITION_COLORS: Record<ConditionType, string> = {
  blinded: "bg-gray-600 text-white",
  charmed: "bg-pink-500 text-white",
  deafened: "bg-gray-500 text-white",
  exhaustion: "bg-amber-600 text-white",
  frightened: "bg-purple-500 text-white",
  grappled: "bg-yellow-600 text-white",
  incapacitated: "bg-red-700 text-white",
  invisible: "bg-blue-300 text-gray-800",
  paralyzed: "bg-yellow-500 text-gray-800",
  petrified: "bg-stone-500 text-white",
  poisoned: "bg-green-600 text-white",
  prone: "bg-orange-500 text-white",
  restrained: "bg-amber-500 text-white",
  stunned: "bg-yellow-400 text-gray-800",
  unconscious: "bg-red-900 text-white",
};

const CONDITION_LABELS: Record<ConditionType, string> = {
  blinded: "Cegado",
  charmed: "Encantado",
  deafened: "Ensordecido",
  exhaustion: "Agotado",
  frightened: "Asustado",
  grappled: "Agarrado",
  incapacitated: "Incapacitado",
  invisible: "Invisible",
  paralyzed: "Paralizado",
  petrified: "Petrificado",
  poisoned: "Envenenado",
  prone: "Derribado",
  restrained: "Inmovilizado",
  stunned: "Aturdido",
  unconscious: "Inconsciente",
};

export function ConditionBadge({
  condition,
  size = "md",
  onRemove,
}: ConditionBadgeProps) {
  const colorClass = CONDITION_COLORS[condition] || "bg-gray-400 text-white";
  const label = CONDITION_LABELS[condition] || condition;

  const sizeClass =
    size === "sm" ? "px-1 py-0.5 text-[10px]" : "px-2 py-0.5 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${colorClass} ${sizeClass}`}
    >
      {size === "sm" ? label.slice(0, 3) : label}
      {onRemove && (
        <button
          onClick={onRemove}
          className="ml-0.5 hover:opacity-70"
          aria-label={`Eliminar ${label}`}
        >
          ×
        </button>
      )}
    </span>
  );
}
