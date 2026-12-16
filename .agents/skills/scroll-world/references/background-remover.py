#!/usr/bin/env python3
"""
background-remover.py - Herramienta de remoción de fondo a costo $0.
Soporta remoción neuronal con rembg (si está instalado) o fallback con Pillow.
"""

import sys
import os
import argparse

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

def remove_background_rembg(input_path, output_path, model_name="u2netp"):
    try:
        from rembg import remove, new_session
        print(f"[INFO] Inicializando sesión rembg con modelo ligero '{model_name}' (~4.7 MB)...")
        session = new_session(model_name)
        with open(input_path, 'rb') as f_in:
            with open(output_path, 'wb') as f_out:
                input_data = f_in.read()
                output_data = remove(input_data, session=session)
                f_out.write(output_data)
        print(f"[OK] Fondo removido exitosamente con rembg ({model_name}): {output_path}")
        return True
    except ImportError:
        print("[INFO] 'rembg' no instalado en este entorno Python. Usando fallback de Pillow.")
        return False
    except Exception as e:
        print(f"[WARN] Error con rembg: {e}. Usando fallback.")
        return False

def remove_background_pillow(input_path, output_path, tolerance=30):
    """
    Fallback usando Pillow: detecta color de fondo en esquinas y vuelve transparente.
    """
    img = Image.open(input_path).convert("RGBA")
    datas = img.getdata()

    # Muestrear las 4 esquinas para determinar el color de fondo predominante
    w, h = img.size
    corners = [
        img.getpixel((0, 0)),
        img.getpixel((w - 1, 0)),
        img.getpixel((0, h - 1)),
        img.getpixel((w - 1, h - 1))
    ]
    # Color promedio de esquinas
    bg_r = sum(c[0] for c in corners) // 4
    bg_g = sum(c[1] for c in corners) // 4
    bg_b = sum(c[2] for c in corners) // 4

    new_data = []
    for item in datas:
        r, g, b, a = item
        # Distancia euclidiana al color de fondo
        dist = ((r - bg_r)**2 + (g - bg_g)**2 + (b - bg_b)**2) ** 0.5
        if dist < tolerance:
            # Hacer transparente suave
            alpha = int((dist / tolerance) * 255) if dist > (tolerance * 0.5) else 0
            new_data.append((r, g, b, alpha))
        else:
            new_data.append((r, g, b, a))

    img.putdata(new_data)
    img.save(output_path, "PNG")
    print(f"[OK] Fondo procesado con Pillow (tolerancia {tolerance}): {output_path}")

def main():
    parser = argparse.ArgumentParser(description="Remueve el fondo de una imagen a costo $0.")
    parser.add_argument("--input", "-i", required=True, help="Ruta de la imagen de entrada")
    parser.add_argument("--output", "-o", required=True, help="Ruta de la imagen de salida (PNG)")
    parser.add_argument("--tolerance", "-t", type=int, default=35, help="Tolerancia para fallback de Pillow")
    args = parser.parse_args()

    if not os.path.exists(args.input):
        print(f"[ERROR] Archivo no encontrado: {args.input}", file=sys.stderr)
        sys.exit(1)

    # Intentar rembg primero, fallback a Pillow
    if not remove_background_rembg(args.input, args.output):
        remove_background_pillow(args.input, args.output, args.tolerance)

if __name__ == "__main__":
    main()
