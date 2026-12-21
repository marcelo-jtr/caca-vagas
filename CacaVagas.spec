# -*- mode: python ; coding: utf-8 -*-
# Gera dist\CacaVagas\ (aplicativo de janela). Use:  .venv\Scripts\python build.py
# O Claude Code NÃO vai junto: o app usa o que está instalado no computador.

from PyInstaller.utils.hooks import collect_submodules
from PyInstaller.utils.win32.versioninfo import (FixedFileInfo, StringFileInfo, StringStruct, StringTable,
                                                 VarFileInfo, VarStruct, VSVersionInfo)

VERSAO = (1, 0, 2, 0)
versao_txt = ".".join(map(str, VERSAO[:3]))
info_versao = VSVersionInfo(
    ffi=FixedFileInfo(filevers=VERSAO, prodvers=VERSAO),
    kids=[StringFileInfo([StringTable("041604B0", [
        StringStruct("CompanyName", "Caça-Vagas"),
        StringStruct("FileDescription", "Caça-Vagas — headhunter com IA"),
        StringStruct("FileVersion", versao_txt),
        StringStruct("InternalName", "CacaVagas"),
        StringStruct("OriginalFilename", "CacaVagas.exe"),
        StringStruct("ProductName", "Caça-Vagas"),
        StringStruct("ProductVersion", versao_txt)])]),
        VarFileInfo([VarStruct("Translation", [0x0416, 1200])])],
)

a = Analysis(
    ["desktop.py"],
    pathex=[],
    datas=[("static", "static"), ("assets/icone.ico", "assets")],
    hiddenimports=collect_submodules("claude_agent_sdk") + ["python_multipart", "multipart", "app"],
    excludes=["tkinter", "pytest", "IPython", "PyInstaller"],
    noarchive=False,
)

# remove o claude.exe que o SDK traz embutido (~320 MB)
def _fora(toc):
    return [e for e in toc if "claude_agent_sdk/_bundled" not in e[0].replace("\\", "/")]

a.datas = _fora(a.datas)
a.binaries = _fora(a.binaries)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="CacaVagas",
    icon="assets/icone.ico",
    version=info_versao,
    console=False,         # aplicativo de janela: sem console
    upx=False,
)

coll = COLLECT(exe, a.binaries, a.datas, name="CacaVagas", upx=False)
