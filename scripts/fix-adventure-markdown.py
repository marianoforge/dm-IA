#!/usr/bin/env python3
"""
Script para arreglar markdown de aventuras convertidas desde PDF.
Elimina números de página, arregla headers, y limpia formato.
"""

import re
import sys
from pathlib import Path


def fix_adventure_markdown(content: str) -> str:
    """Arregla el markdown de una aventura."""

    lines = content.split("\n")
    fixed_lines = []

    for line in lines:
        stripped = line.strip()

        # Eliminar headers que son solo números de página (## 1, ## 2, etc.)
        if re.match(r"^##\s*\d+\s*$", stripped):
            continue

        # Eliminar líneas que son solo números (páginas sueltas)
        if re.match(r"^\d+$", stripped):
            continue

        # Arreglar headers con punto al final (## Lord Farstone. -> **Lord Farstone**)
        # Esto parece ser texto que se convirtió mal en header
        if re.match(r"^##\s+[A-Z][a-z]+.*\.$", stripped) and len(stripped) < 50:
            text = stripped.replace("## ", "").rstrip(".")
            fixed_lines.append(f"**{text}**")
            continue

        fixed_lines.append(line)

    content = "\n".join(fixed_lines)

    # Eliminar líneas vacías múltiples al inicio
    content = content.lstrip("\n")

    # Reducir más de 3 líneas vacías consecutivas a 2
    content = re.sub(r"\n{4,}", "\n\n\n", content)

    # Limpiar espacios al final de líneas
    content = re.sub(r"[ \t]+$", "", content, flags=re.MULTILINE)

    return content.strip()


def main():
    if len(sys.argv) < 2:
        print("Uso: python3 fix-adventure-markdown.py <input.md> [output.md]")
        sys.exit(1)

    input_path = Path(sys.argv[1])
    output_path = (
        Path(sys.argv[2])
        if len(sys.argv) > 2
        else input_path.with_stem(input_path.stem + "-fixed")
    )

    if not input_path.exists():
        print(f"❌ Archivo no encontrado: {input_path}")
        sys.exit(1)

    print(f"📄 Leyendo: {input_path}")
    content = input_path.read_text(encoding="utf-8")

    print(f"🔧 Arreglando formato...")
    fixed = fix_adventure_markdown(content)

    print(f"💾 Guardando: {output_path}")
    output_path.write_text(fixed, encoding="utf-8")

    original_lines = len(content.split("\n"))
    fixed_lines = len(fixed.split("\n"))

    print(f"✅ Completado!")
    print(f"   Líneas originales: {original_lines}")
    print(f"   Líneas arregladas: {fixed_lines}")


if __name__ == "__main__":
    main()
