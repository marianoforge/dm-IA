#!/usr/bin/env python3
"""
Script para arreglar el formato del SRD markdown mal convertido desde PDF.
Elimina bloques de código innecesarios y corrige headers.
"""

import re
import sys
from pathlib import Path


def fix_markdown(content: str) -> str:
    """Arregla el markdown mal formateado."""

    # Eliminar bloques de código innecesarios (líneas envueltas en ```)
    # Patrón: ```\ncontenido\n``` -> contenido
    content = re.sub(r"```\n([^`]+?)\n```", r"\1", content)

    # Eliminar ``` sueltos
    content = re.sub(r"^```$", "", content, flags=re.MULTILINE)

    # Arreglar headers mal formados (##### -> ## o ###)
    content = re.sub(r"^#####\s+", "## ", content, flags=re.MULTILINE)
    content = re.sub(r"^####\s+", "### ", content, flags=re.MULTILINE)

    # Eliminar líneas de página como "-- 1 of 364 --"
    content = re.sub(r"^--\s*\d+\s+of\s+\d+\s*--$", "", content, flags=re.MULTILINE)

    # Eliminar líneas tipo "System Reference Document 5.2.1\t\d+"
    content = re.sub(
        r"^System Reference Document 5\.2\.1\s*\d*$", "", content, flags=re.MULTILINE
    )

    # Convertir headers de secciones principales
    # Detectar líneas que son títulos (todo mayúsculas o patrones específicos)
    lines = content.split("\n")
    fixed_lines = []

    for i, line in enumerate(lines):
        stripped = line.strip()

        # Saltar líneas vacías múltiples
        if not stripped:
            if fixed_lines and fixed_lines[-1].strip() == "":
                continue
            fixed_lines.append(line)
            continue

        # Detectar títulos de sección (líneas cortas que parecen títulos)
        if (
            len(stripped) < 50
            and stripped[0].isupper()
            and not stripped.startswith("#")
            and not stripped.startswith("-")
            and not stripped.startswith("•")
            and not stripped.startswith("*")
            and not any(c in stripped for c in ["…", "...", "|"])
        ):

            # Si la siguiente línea tiene contenido, podría ser un título
            next_line = lines[i + 1].strip() if i + 1 < len(lines) else ""

            # Patrones de títulos principales
            main_sections = [
                "Playing the Game",
                "Combat",
                "Spellcasting",
                "Equipment",
                "Character Creation",
                "Classes",
                "Spells",
                "Monsters",
                "Magic Items",
                "Rules Glossary",
                "Conditions",
                "Actions",
                "Feats",
                "Character Origins",
                "Damage and Healing",
                "The Order of Combat",
                "Making an Attack",
                "Movement and Position",
            ]

            if stripped in main_sections:
                fixed_lines.append(f"\n## {stripped}\n")
                continue

            # Sub-secciones
            sub_sections = [
                "Ability Checks",
                "Saving Throws",
                "Attack Rolls",
                "Advantage/Disadvantage",
                "Proficiency",
                "Bonus Actions",
                "Reactions",
                "Critical Hits",
                "Damage Types",
                "Hit Points",
                "Ranged Attacks",
                "Melee Attacks",
                "Opportunity Attacks",
                "Two-Weapon Fighting",
                "Grappling",
                "Shoving",
            ]

            if stripped in sub_sections:
                fixed_lines.append(f"\n### {stripped}\n")
                continue

        fixed_lines.append(line)

    content = "\n".join(fixed_lines)

    # Limpiar espacios múltiples
    content = re.sub(r"\n{3,}", "\n\n", content)

    # Limpiar espacios al final de líneas
    content = re.sub(r"[ \t]+$", "", content, flags=re.MULTILINE)

    return content.strip()


def process_file(input_path: Path, output_path: Path = None):
    """Procesa un archivo markdown."""

    if output_path is None:
        output_path = input_path.with_stem(input_path.stem + "_fixed")

    print(f"📄 Leyendo: {input_path}")
    content = input_path.read_text(encoding="utf-8")

    print(f"🔧 Arreglando formato...")
    fixed_content = fix_markdown(content)

    print(f"💾 Guardando: {output_path}")
    output_path.write_text(fixed_content, encoding="utf-8")

    # Estadísticas
    original_lines = len(content.split("\n"))
    fixed_lines = len(fixed_content.split("\n"))

    print(f"✅ Completado!")
    print(f"   Líneas originales: {original_lines}")
    print(f"   Líneas arregladas: {fixed_lines}")


def main():
    # Ruta por defecto
    srd_dir = Path(__file__).parent.parent / "data" / "srd"
    input_file = srd_dir / "SRD_CC_v5.2.1.md"
    output_file = srd_dir / "srd-5.2-fixed.md"

    if len(sys.argv) > 1:
        input_file = Path(sys.argv[1])
    if len(sys.argv) > 2:
        output_file = Path(sys.argv[2])

    if not input_file.exists():
        print(f"❌ Archivo no encontrado: {input_file}")
        sys.exit(1)

    process_file(input_file, output_file)


if __name__ == "__main__":
    main()
