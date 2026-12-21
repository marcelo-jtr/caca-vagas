"""Gera o aplicativo e o instalador do Caça-Vagas.

    .venv\\Scripts\\python build.py

Resultado:
  dist\\CacaVagas\\CacaVagas.exe            aplicativo (pasta portátil)
  dist\\CacaVagas-Instalador-<versão>.exe   instalador (Menu Iniciar, atalho, desinstalação)
"""

import os
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
PY = sys.executable


def rodar(*cmd: str) -> None:
    print("\n>", " ".join(cmd), flush=True)
    subprocess.run(cmd, check=True, cwd=RAIZ)


def achar_iscc() -> str | None:
    for c in (Path(os.environ.get("LOCALAPPDATA", "")) / "Programs/Inno Setup 6/ISCC.exe",
              Path(r"C:\Program Files (x86)\Inno Setup 6\ISCC.exe"), Path(r"C:\Program Files\Inno Setup 6\ISCC.exe")):
        if c.exists():
            return str(c)
    return shutil.which("iscc")


def main() -> None:
    sys.path.insert(0, str(RAIZ))
    from desktop import VERSAO

    rodar(PY, "-m", "pip", "install", "-q", "-r", "requirements.txt", "-r", "requirements-build.txt")
    if not (RAIZ / "assets" / "icone.ico").exists():
        rodar(PY, "build_tools/gerar_icone.py")
    rodar(PY, "-m", "PyInstaller", "CacaVagas.spec", "--noconfirm", "--log-level", "WARN")

    iscc = achar_iscc()
    if not iscc:
        print("\nInno Setup não encontrado: gerei só a pasta dist\\CacaVagas.\n"
              "Para o instalador: winget install JRSoftware.InnoSetup")
        return
    rodar(iscc, "/Q", f"/DVersao={VERSAO}", "instalador.iss")
    print(f"\nPronto:\n  dist\\CacaVagas\\CacaVagas.exe\n  dist\\CacaVagas-Instalador-{VERSAO}.exe")


if __name__ == "__main__":
    main()
