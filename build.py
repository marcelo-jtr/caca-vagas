"""Gera o aplicativo e o instalador do Caça-Vagas.

    .venv\\Scripts\\python build.py

Resultado:
  dist\\CacaVagas\\CacaVagas.exe            aplicativo (pasta)
  dist\\CacaVagas-Portatil-<versão>.zip     versão portátil: descompactar e abrir, sem instalar
  dist\\CacaVagas-Instalador-<versão>.exe   instalador (Menu Iniciar, atalho, desinstalação)
"""

import os
import shutil
import subprocess
import sys
import zipfile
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


LEIA_ME = """Caça-Vagas {versao} - versão portátil
=========================================

COMO USAR
1. Descompacte este ZIP inteiro (botão direito > Extrair Tudo...) numa pasta
   sua, por exemplo Documentos. Não abra o programa de dentro do ZIP: ele
   precisa da pasta _internal ao lado.
2. Abra a pasta Caca-Vagas e dê dois cliques em CacaVagas.exe.
   Dica: botão direito em CacaVagas.exe > Enviar para > Área de trabalho
   (criar atalho).
3. Se aparecer "O Windows protegeu o computador", clique em
   "Mais informações" > "Executar assim mesmo" (o programa não tem
   assinatura digital paga).

REQUISITOS
- Windows 10 ou 11, 64 bits, com WebView2 (já vem com o Edge).
- Uma conta Claude, gratuita ou paga.
- Modo automático: Claude Code instalado e logado (vem nos planos pagos;
  no gratuito o app tenta e, se não der, oferece o modo pelo chat).
- Modo pelo chat do claude.ai: não precisa do Claude Code e funciona em
  qualquer plano, inclusive o gratuito. Ao abrir, o app confere tudo.

SEM GASTO ADICIONAL
Nenhum custo além do seu plano, qualquer que seja (inclusive o gratuito):
contas cobradas por uso (chave de API, Claude Console) são bloqueadas e a
busca para se o limite do plano acabar. Para garantir, deixe o "uso extra"
pago desativado em claude.ai.

ONDE FICAM SEUS DADOS
Vagas, currículos enviados e configurações ficam em
%LOCALAPPDATA%\\CacaVagas (cole isso na barra do Explorador de Arquivos).

REMOVER
Apague a pasta Caca-Vagas. Para apagar também seus dados, apague a pasta
%LOCALAPPDATA%\\CacaVagas.

Mais informações: https://github.com/marcelo-jtr/caca-vagas
"""


def gerar_zip(versao: str) -> Path:
    """Compacta dist\\CacaVagas numa pasta Caca-Vagas\\ dentro do ZIP, com um LEIA-ME."""
    origem = RAIZ / "dist" / "CacaVagas"
    destino = RAIZ / "dist" / f"CacaVagas-Portatil-{versao}.zip"
    destino.unlink(missing_ok=True)
    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for arq in sorted(origem.rglob("*")):
            if arq.is_file():
                z.write(arq, Path("Caca-Vagas") / arq.relative_to(origem))
        texto = LEIA_ME.format(versao=versao).replace("\n", "\r\n")
        z.writestr("Caca-Vagas/LEIA-ME.txt", "\ufeff" + texto)
    print(f"\nZIP portátil: {destino.relative_to(RAIZ)} ({destino.stat().st_size // 1024 // 1024} MB)")
    return destino


def main() -> None:
    sys.path.insert(0, str(RAIZ))
    from desktop import VERSAO

    rodar(PY, "-m", "pip", "install", "-q", "-r", "requirements.txt", "-r", "requirements-build.txt")
    if not (RAIZ / "assets" / "icone.ico").exists():
        rodar(PY, "build_tools/gerar_icone.py")
    rodar(PY, "-m", "PyInstaller", "CacaVagas.spec", "--noconfirm", "--log-level", "WARN")
    gerar_zip(VERSAO)

    iscc = achar_iscc()
    if not iscc:
        print("\nInno Setup não encontrado: gerei só a pasta dist\\CacaVagas e o ZIP portátil.\n"
              "Para o instalador: winget install JRSoftware.InnoSetup")
        return
    rodar(iscc, "/Q", f"/DVersao={VERSAO}", "instalador.iss")
    print(f"\nPronto:\n  dist\\CacaVagas\\CacaVagas.exe\n  dist\\CacaVagas-Portatil-{VERSAO}.zip"
          f"\n  dist\\CacaVagas-Instalador-{VERSAO}.exe")


if __name__ == "__main__":
    main()
