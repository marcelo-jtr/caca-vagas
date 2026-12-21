"""Desenha assets/icone.ico (e icone.png) com Pillow: maleta com lupa, fundo azul do app."""
from pathlib import Path
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
N = 1024  # desenha grande e reduz (antisserrilhado)


def desenhar() -> Image.Image:
    img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # fundo: quadrado arredondado com degradê vertical
    fundo = Image.new("RGBA", (N, N))
    fd = ImageDraw.Draw(fundo)
    for y in range(N):
        t = y / N
        fd.line([(0, y), (N, y)], fill=(int(53 + (28 - 53) * t), int(110 + (66 - 110) * t), int(240 + (190 - 240) * t)))
    mascara = Image.new("L", (N, N), 0)
    ImageDraw.Draw(mascara).rounded_rectangle([40, 40, N - 40, N - 40], radius=220, fill=255)
    img.paste(fundo, (0, 0), mascara)

    branco = (255, 255, 255, 255)
    # maleta
    d.rounded_rectangle([190, 360, 720, 780], radius=60, fill=branco)
    d.rounded_rectangle([350, 270, 560, 380], radius=40, outline=branco, width=46)
    d.rectangle([190, 520, 720, 548], fill=(37, 87, 214, 255))
    d.rounded_rectangle([420, 500, 490, 575], radius=14, fill=branco)
    # lupa (anel com borda azul para destacar sobre a maleta)
    cx, cy, r = 680, 640, 170
    d.ellipse([cx - r - 34, cy - r - 34, cx + r + 34, cy + r + 34], fill=(28, 66, 190, 255))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=branco, width=58)
    d.ellipse([cx - r + 58, cy - r + 58, cx + r - 58, cy + r - 58], fill=(53, 110, 240, 255))
    d.line([(cx + 128, cy + 128), (cx + 250, cy + 250)], fill=(28, 66, 190, 255), width=120)
    d.line([(cx + 128, cy + 128), (cx + 245, cy + 245)], fill=branco, width=72)
    return img


if __name__ == "__main__":
    (RAIZ / "assets").mkdir(exist_ok=True)
    img = desenhar().resize((256, 256), Image.LANCZOS)
    img.save(RAIZ / "assets" / "icone.png")
    img.save(RAIZ / "assets" / "icone.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    print("ícone gerado em assets/")
