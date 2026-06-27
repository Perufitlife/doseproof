# DoseProof — primer build de iOS (configura credenciales 1 vez + compila en la nube).
# Uso: abre PowerShell en C:\Users\renzo\Dev\doseproof y corre:  ./build-ios.ps1
# Carga el EXPO_TOKEN y la ASC API key desde tus backups para que NO te pida login de Apple.

$ErrorActionPreference = "Stop"

# 1) EXPO_TOKEN desde el backup
$expoEnv = "C:\Users\renzo\Backups\env\expo.env"
$tokenLine = Select-String -Path $expoEnv -Pattern "^EXPO_TOKEN=" | Select-Object -First 1
$env:EXPO_TOKEN = ($tokenLine.Line -replace "^EXPO_TOKEN=", "").Trim()

# 2) ASC API key (para credenciales SIN password/2FA de Apple)
$env:EXPO_ASC_API_KEY_PATH = "C:/Users/renzo/Backups/env/AuthKey_5YM3H7CSY7.p8"
$env:EXPO_ASC_KEY_ID       = "5YM3H7CSY7"
$env:EXPO_ASC_ISSUER_ID    = "c57a090e-79c6-4b25-88db-6ce524f99480"
$env:EXPO_APPLE_TEAM_ID    = "G2W46MS54A"

Write-Host "Cuenta Expo:" -NoNewline
npx eas-cli whoami

Write-Host "`n>>> Iniciando build de produccion iOS. Responde los prompts con ENTER/Yes." -ForegroundColor Cyan
Write-Host ">>> Si pregunta como generar credenciales, elige la opcion de App Store Connect API Key / 'Yes'." -ForegroundColor Cyan
Write-Host ">>> Tarda ~20-30 min en la nube; puedes cerrar al ver 'Build details: https://expo.dev/...'`n" -ForegroundColor Cyan

npx eas-cli build -p ios --profile production
