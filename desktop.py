"""Caça-Vagas como aplicativo de desktop: janela própria (WebView2), sem navegador nem console.

Sobe o servidor interno (app.py) numa porta livre só deste computador, abre a janela e, ao fechá-la,
encerra tudo. Rodar em desenvolvimento:  .venv\\Scripts\\python desktop.py
"""

from __future__ import annotations

import ctypes
import os
import socket
import subprocess
import sys
import threading
import time
import traceback
import webbrowser
from pathlib import Path
from urllib.parse import urlsplit

NOME = "Caça-Vagas"
VERSAO = "1.0.0"
MUTEX = "CacaVagasInstanciaUnica"          # o instalador usa o mesmo nome para saber se o app está aberto
EMPACOTADO = getattr(sys, "frozen", False)
RECURSOS = Path(getattr(sys, "_MEIPASS", Path(__file__).parent))
PASTA_APP = Path(os.environ.get("LOCALAPPDATA", Path.home())) / "CacaVagas"
PASTA_APP.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------- preparação do processo

def preparar_log() -> None:
    """Sem console, stdout/stderr não existem: manda tudo para um arquivo de log."""
    if EMPACOTADO or sys.stdout is None:
        log = open(PASTA_APP / "caca-vagas.log", "a", encoding="utf-8", buffering=1)
        log.write(f"\n===== {time.strftime('%Y-%m-%d %H:%M:%S')} · {NOME} {VERSAO} =====\n")
        sys.stdout = sys.stderr = log


def sem_janelas_de_console() -> None:
    """O Claude Code é um programa de console: sem isto, cada análise abriria uma janela preta."""
    if os.name != "nt":
        return
    original = subprocess.Popen.__init__

    def init(self, *args, **kw):
        if not kw.get("creationflags"):
            kw["creationflags"] = subprocess.CREATE_NO_WINDOW
        original(self, *args, **kw)

    subprocess.Popen.__init__ = init


def instancia_unica() -> bool:
    """True se esta é a única instância; senão traz a janela existente para a frente."""
    if os.name != "nt":
        return True
    k32 = ctypes.windll.kernel32
    instancia_unica.handle = k32.CreateMutexW(None, False, MUTEX)   # mantém a referência viva
    if k32.GetLastError() != 183:      # ERROR_ALREADY_EXISTS
        return True
    u32 = ctypes.windll.user32
    hwnd = u32.FindWindowW(None, NOME)
    if hwnd:
        u32.ShowWindow(hwnd, 9)        # SW_RESTORE
        u32.SetForegroundWindow(hwnd)
    return False


def avisar(msg: str) -> None:
    if os.name == "nt":
        ctypes.windll.user32.MessageBoxW(None, msg, NOME, 0x10)
    else:
        print(msg)


def porta_livre() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


# ---------------------------------------------------------------- ponte JavaScript -> Python

class Api:
    """Funções que a página chama como window.pywebview.api.<nome>(...).

    Atributos com "_" não são expostos (o pywebview percorre os públicos e entraria em recursão na janela).
    """

    def __init__(self) -> None:
        self._janela = None

    def salvar_csv(self, nome: str, texto: str) -> str | None:
        import webview
        escolha = self._janela.create_file_dialog(
            webview.FileDialog.SAVE, directory=str(Path.home() / "Documents"),
            save_filename=nome, file_types=("Planilha CSV (*.csv)",))
        if not escolha:
            return None
        destino = Path(escolha if isinstance(escolha, str) else escolha[0])
        if destino.suffix.lower() != ".csv":
            destino = destino.with_suffix(".csv")
        destino.write_text("\ufeff" + texto, encoding="utf-8")   # BOM: o Excel lê os acentos certo
        return str(destino)

    def abrir_externo(self, url: str) -> bool:
        if urlsplit(url).scheme.lower() not in ("http", "https", "vscode"):
            return False
        if os.name == "nt":
            os.startfile(url)
        else:
            webbrowser.open(url)
        return True


# ---------------------------------------------------------------- principal

def main() -> None:
    preparar_log()
    if not instancia_unica():
        return
    sem_janelas_de_console()

    import uvicorn
    import webview

    from app import app as servidor_app

    porta = porta_livre()
    config = uvicorn.Config(servidor_app, host="127.0.0.1", port=porta, log_level="warning",
                            loop="asyncio", http="h11", ws="none", lifespan="off", log_config=None)
    servidor = uvicorn.Server(config)
    threading.Thread(target=servidor.run, name="servidor", daemon=True).start()
    for _ in range(200):
        if servidor.started:
            break
        time.sleep(0.05)
    else:
        raise RuntimeError("O servidor interno não iniciou.")

    api = Api()
    api._janela = webview.create_window(
        NOME, f"http://127.0.0.1:{porta}/", js_api=api, width=1440, height=920, min_size=(980, 640),
        text_select=True, zoomable=True, background_color="#111418")
    webview.start(private_mode=False, storage_path=str(PASTA_APP / "webview"),
                  icon=str(RECURSOS / "assets" / "icone.ico"), debug=not EMPACOTADO and bool(os.environ.get("DEBUG")))

    # janela fechada: encerra o servidor (e as buscas em andamento)
    servidor.should_exit = True
    time.sleep(0.5)
    os._exit(0)


if __name__ == "__main__":
    try:
        main()
    except Exception:  # noqa: BLE001 - sem console, mostra o erro numa caixa de mensagem
        traceback.print_exc()
        avisar(f"O {NOME} não conseguiu abrir.\n\n{traceback.format_exc(limit=3)}\n"
               f"Detalhes em {PASTA_APP / 'caca-vagas.log'}")
        sys.exit(1)
