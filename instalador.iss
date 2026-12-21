; Instalador do Caça-Vagas (Inno Setup 6). Gerado por:  .venv\Scripts\python build.py
#define Nome "Caça-Vagas"
#ifndef Versao
  #define Versao "1.0.0"
#endif

[Setup]
AppId={{6F1C2B9E-5A47-4C1D-9E3B-CA5A0A6E7A11}
AppName={#Nome}
AppVersion={#Versao}
AppVerName={#Nome} {#Versao}
AppPublisher={#Nome}
DefaultDirName={localappdata}\Programs\Caca-Vagas
DefaultGroupName={#Nome}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=dist
OutputBaseFilename=CacaVagas-Instalador-{#Versao}
SetupIconFile=assets\icone.ico
UninstallDisplayIcon={app}\CacaVagas.exe
UninstallDisplayName={#Nome}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
AppMutex=CacaVagasInstanciaUnica
CloseApplications=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible

[Languages]
Name: "pt"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "atalho"; Description: "Criar atalho na Área de Trabalho"; GroupDescription: "Atalhos:"

[Files]
Source: "dist\CacaVagas\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{userprograms}\{#Nome}"; Filename: "{app}\CacaVagas.exe"
Name: "{userdesktop}\{#Nome}"; Filename: "{app}\CacaVagas.exe"; Tasks: atalho

[Run]
Filename: "{app}\CacaVagas.exe"; Description: "Abrir o {#Nome} agora"; Flags: nowait postinstall skipifsilent

[Code]
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var Pasta: String;
begin
  if CurUninstallStep = usPostUninstall then
  begin
    Pasta := ExpandConstant('{localappdata}\CacaVagas');
    if DirExists(Pasta) and (SuppressibleMsgBox(
        'Apagar também seus dados (currículos enviados, vagas encontradas e configurações)?' + #13#10 +
        Pasta, mbConfirmation, MB_YESNO, IDNO) = IDYES) then
      DelTree(Pasta, True, True, True);
  end;
end;
