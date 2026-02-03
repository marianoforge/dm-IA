import { CharacterStats } from "@/types/character";
import { getModifier } from "@/lib/dice";

interface StatBlockProps {
  stats: CharacterStats;
  onChange?: (stats: CharacterStats) => void;
  readonly?: boolean;
}

const STAT_NAMES: { key: keyof CharacterStats; label: string }[] = [
  { key: "str", label: "FUE" },
  { key: "dex", label: "DES" },
  { key: "con", label: "CON" },
  { key: "int", label: "INT" },
  { key: "wis", label: "SAB" },
  { key: "cha", label: "CAR" },
];

function formatModifier(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function StatBlock({
  stats,
  onChange,
  readonly = false,
}: StatBlockProps) {
  function handleChange(key: keyof CharacterStats, value: number) {
    if (onChange) {
      onChange({ ...stats, [key]: value });
    }
  }

  return (
    <div className="grid grid-cols-6 gap-2">
      {STAT_NAMES.map(({ key, label }) => {
        const value = stats[key];
        const modifier = getModifier(value);

        return (
          <div
            key={key}
            className="flex flex-col items-center rounded-lg border bg-gray-50 p-2"
          >
            <span className="text-xs font-medium text-gray-500">{label}</span>
            {readonly ? (
              <span className="text-lg font-bold">{value}</span>
            ) : (
              <input
                type="number"
                value={value}
                onChange={(e) =>
                  handleChange(key, parseInt(e.target.value) || 0)
                }
                className="w-12 rounded border bg-white p-1 text-center text-lg font-bold"
                min={1}
                max={30}
              />
            )}
            <span className="text-sm text-gray-600">
              {formatModifier(modifier)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
