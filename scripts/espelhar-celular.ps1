<#
.SYNOPSIS
  Espelha a tela do celular Android no notebook (usando scrcpy) para apresentar o app.

.DESCRIPTION
  - Instala o scrcpy (que ja vem com o adb) via winget, se ainda nao estiver instalado.
  - Verifica se o celular esta conectado e autorizado.
  - Abre a janela de espelhamento, ja com os toques visiveis e a tela do celular sempre ligada.

  Antes de rodar, no celular:
    1. Configuracoes > Sobre o telefone > toque 7x em "Numero da versao" (ativa o modo desenvolvedor).
    2. Configuracoes > Opcoes do desenvolvedor > ative "Depuracao USB".
    3. Conecte o cabo USB e aceite o aviso "Permitir depuracao USB?".

.PARAMETER Wifi
  Depois da primeira conexao por USB, passa a espelhar via Wi-Fi (celular e notebook na mesma rede).
  Pode tirar o cabo assim que a janela abrir.

.PARAMETER AbrirApp
  Abre o Olho no Bolso automaticamente no celular ao iniciar o espelhamento.

.PARAMETER Gravar
  Grava a apresentacao em um arquivo .mp4 na pasta "gravacoes".

.EXAMPLE
  .\scripts\espelhar-celular.ps1
  .\scripts\espelhar-celular.ps1 -AbrirApp
  .\scripts\espelhar-celular.ps1 -Wifi -AbrirApp -Gravar
#>
param(
    [switch]$Wifi,
    [switch]$AbrirApp,
    [switch]$Gravar
)

$ErrorActionPreference = 'Stop'
$PacoteApp = 'com.mariabarbosavs7.olhonobolso'

function Write-Etapa($texto) { Write-Host "`n==> $texto" -ForegroundColor Cyan }
function Write-Erro($texto)  { Write-Host "`n[ERRO] $texto" -ForegroundColor Red }

function Update-CaminhoSessao {
    # Recarrega o PATH (o winget altera o PATH, mas a sessao atual nao enxerga sozinha)
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' +
                [Environment]::GetEnvironmentVariable('Path', 'User') + ';' +
                (Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links')
}

# 1. Garante que o scrcpy esta instalado
Update-CaminhoSessao
if (-not (Get-Command scrcpy -ErrorAction SilentlyContinue)) {
    Write-Etapa 'scrcpy nao encontrado. Instalando via winget (so na primeira vez)...'
    winget install --id Genymobile.scrcpy --exact --accept-source-agreements --accept-package-agreements
    Update-CaminhoSessao
    if (-not (Get-Command scrcpy -ErrorAction SilentlyContinue)) {
        Write-Erro 'O scrcpy foi instalado, mas ainda nao aparece no PATH. Feche e abra o terminal e rode o script de novo.'
        exit 1
    }
}

# 2. Verifica o celular conectado
Write-Etapa 'Procurando o celular...'
adb start-server | Out-Null
$dispositivos = adb devices | Select-Object -Skip 1 | Where-Object { $_.Trim() -ne '' }

if (-not $dispositivos) {
    Write-Erro 'Nenhum celular encontrado. Confira o cabo USB e se a "Depuracao USB" esta ativa.'
    exit 1
}
if ($dispositivos -match 'unauthorized') {
    Write-Erro 'O celular nao autorizou este notebook. Desbloqueie a tela e aceite "Permitir depuracao USB?".'
    exit 1
}
Write-Host "Celular conectado: $(($dispositivos | Select-Object -First 1) -replace '\s+device$', '')"

# 3. Monta as opcoes do scrcpy
$opcoes = @(
    '--window-title=Olho no Bolso',
    '--show-touches',   # mostra as bolinhas dos toques (bom para a plateia acompanhar)
    '--stay-awake',     # nao deixa a tela do celular apagar durante a apresentacao
    '--max-size=1600'   # tamanho confortavel para notebook
)

if ($Wifi) {
    Write-Etapa 'Ativando o espelhamento via Wi-Fi...'
    $opcoes += '--tcpip'
    Write-Host 'Quando a janela abrir, ja pode desconectar o cabo USB.'
} else {
    $opcoes += '--select-usb'
}

if ($AbrirApp) {
    $instalado = adb shell pm list packages $PacoteApp
    if ($instalado -match $PacoteApp) {
        $opcoes += "--start-app=$PacoteApp"
    } else {
        Write-Host "Aviso: o app ($PacoteApp) nao esta instalado no celular. Instale o APK primeiro." -ForegroundColor Yellow
    }
}

if ($Gravar) {
    $pasta = Join-Path (Split-Path $PSScriptRoot -Parent) 'gravacoes'
    New-Item -ItemType Directory -Force $pasta | Out-Null
    $arquivo = Join-Path $pasta ("apresentacao-{0:yyyy-MM-dd_HH-mm}.mp4" -f (Get-Date))
    $opcoes += "--record=$arquivo"
    Write-Host "Gravando em: $arquivo"
}

# 4. Abre o espelhamento
Write-Etapa 'Abrindo o espelhamento (feche a janela para encerrar)...'
Write-Host 'Atalhos: Alt+F = tela cheia | Alt+O = apagar a tela do celular | Alt+R = girar' -ForegroundColor DarkGray
scrcpy @opcoes
