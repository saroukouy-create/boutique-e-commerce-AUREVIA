param(
  [switch]$ValidateOnly,
  [switch]$SkipDatabase
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location $projectRoot

function Invoke-ExternalStep {
  param(
    [Parameter(Mandatory = $true)][string]$Name,
    [Parameter(Mandatory = $true)][string]$Command,
    [Parameter(Mandatory = $true)][string[]]$Arguments
  )

  Write-Host "`n== $Name =="
  & $Command @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "$Name failed with exit code $LASTEXITCODE."
  }
}

function ConvertTo-PHPString {
  param([AllowEmptyString()][string]$Value)

  return "'" + $Value.Replace('\', '\\').Replace("'", "\'") + "'"
}

function ConvertFrom-SecurePrompt {
  param([Parameter(Mandatory = $true)][System.Security.SecureString]$Value)

  if ($Value.Length -eq 0) {
    return ''
  }

  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Value)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  }
}

function New-AdminToken {
  $bytes = New-Object byte[] 32
  $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $generator.GetBytes($bytes)
  } finally {
    $generator.Dispose()
  }
  return [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
}

function Assert-Prerequisites {
  foreach ($tool in @('php', 'npm', 'npx')) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
      throw "Required command not found: $tool"
    }
  }

  $phpModules = & php -m
  if ($LASTEXITCODE -ne 0) {
    throw 'PHP could not list its installed modules.'
  }
  foreach ($module in @('curl', 'mbstring', 'pdo_mysql')) {
    if ($phpModules -notcontains $module) {
      throw "PHP extension is required but missing: $module"
    }
  }

  if (-not (Test-Path (Join-Path $projectRoot 'node_modules'))) {
    Invoke-ExternalStep 'Restore locked npm dependencies' 'npm' @('ci')
  }
}

function Invoke-ProjectChecks {
  Invoke-ExternalStep 'Export the storefront catalog' 'npm' @('run', 'catalog:export')
  Invoke-ExternalStep 'Run frontend lint' 'npm' @('run', 'lint')
  Invoke-ExternalStep 'Run PHP API checks' 'npm' @('run', 'test:php')
  Invoke-ExternalStep 'Build the production storefront' 'npm' @('run', 'build')
  Invoke-ExternalStep 'Check the Astryx build' 'npx' @('astryx', 'doctor', '--built', 'dist')
}

Assert-Prerequisites
if ($ValidateOnly) {
  Invoke-ProjectChecks
  Write-Host "`nValidation finished. No configuration or database was changed."
  exit 0
}

$configPath = Join-Path $projectRoot 'config.local.php'
if (Test-Path $configPath) {
  $overwrite = Read-Host 'A private config.local.php already exists. Replace it? [y/N]'
  if ($overwrite -notmatch '^(y|yes)$') {
    Write-Host 'Setup cancelled; the existing private configuration was left unchanged.'
    exit 0
  }
}

$dbDsn = ''
$dbUser = ''
$dbPassword = ''
if (-not $SkipDatabase) {
  $databaseHost = Read-Host 'MySQL host (for local MySQL, use localhost)'
  if ($databaseHost -notmatch '^[A-Za-z0-9.-]+$') {
    throw 'The MySQL host may contain only letters, digits, dots, and hyphens.'
  }
  $databaseName = Read-Host 'MySQL database name'
  if ($databaseName -notmatch '^[A-Za-z0-9_-]+$') {
    throw 'The database name may contain only letters, digits, underscores, and hyphens.'
  }
  $databasePortText = Read-Host 'MySQL port [3306]'
  if ([string]::IsNullOrWhiteSpace($databasePortText)) {
    $databasePortText = '3306'
  }
  $databasePort = 0
  if (-not [int]::TryParse($databasePortText, [ref]$databasePort) -or $databasePort -lt 1 -or $databasePort -gt 65535) {
    throw 'The MySQL port must be an integer between 1 and 65535.'
  }
  $dbUser = Read-Host 'MySQL user'
  if ([string]::IsNullOrWhiteSpace($dbUser)) {
    throw 'A MySQL user is required.'
  }
  $dbPassword = ConvertFrom-SecurePrompt (Read-Host 'MySQL password (input is hidden)' -AsSecureString)
  $dbDsn = "mysql:host=$databaseHost;port=$databasePort;dbname=$databaseName;charset=utf8mb4"
}

$stripeSecret = ConvertFrom-SecurePrompt (Read-Host 'Stripe test secret key (optional; hidden input)' -AsSecureString)
if ($stripeSecret -and -not $stripeSecret.StartsWith('sk_test_', [StringComparison]::Ordinal)) {
  throw 'Local setup accepts only Stripe test keys beginning with sk_test_.'
}
$stripeWebhook = ConvertFrom-SecurePrompt (Read-Host 'Stripe webhook secret (optional; hidden input)' -AsSecureString)
if ($stripeWebhook -and -not $stripeWebhook.StartsWith('whsec_', [StringComparison]::Ordinal)) {
  throw 'The Stripe webhook secret must begin with whsec_.'
}

$shippingText = Read-Host 'Shipping fee in cents (optional; blank keeps checkout disabled)'
$shippingFee = 'null'
if (-not [string]::IsNullOrWhiteSpace($shippingText)) {
  $fee = 0
  if (-not [int]::TryParse($shippingText, [ref]$fee) -or $fee -lt 0 -or $fee -gt 100000) {
    throw 'Shipping fee must be an integer from 0 to 100000 cents.'
  }
  $shippingFee = [string]$fee
}
$shippingLabel = Read-Host 'Shipping label [Livraison standard]'
if ([string]::IsNullOrWhiteSpace($shippingLabel)) {
  $shippingLabel = 'Livraison standard'
}
$termsUrl = Read-Host 'Local terms URL (optional; leave blank until published)'
$privacyUrl = Read-Host 'Local privacy URL (optional; leave blank until published)'
$adminToken = New-AdminToken

$source = @"
<?php

return [
    'db_dsn' => $(ConvertTo-PHPString $dbDsn),
    'db_user' => $(ConvertTo-PHPString $dbUser),
    'db_password' => $(ConvertTo-PHPString $dbPassword),
    'stripe_secret_key' => $(ConvertTo-PHPString $stripeSecret),
    'stripe_webhook_secret' => $(ConvertTo-PHPString $stripeWebhook),
    'store_url' => 'http://localhost:5173',
    'allow_http_localhost' => true,
    'allowed_origins' => ['http://localhost:5173'],
    'checkout_enabled' => false,
    'terms_url' => $(ConvertTo-PHPString $termsUrl),
    'privacy_url' => $(ConvertTo-PHPString $privacyUrl),
    'shipping_fee_cents' => $shippingFee,
    'shipping_label' => $(ConvertTo-PHPString $shippingLabel),
    'admin_token' => $(ConvertTo-PHPString $adminToken),
];
"@

$temporaryConfig = "$configPath.tmp"
$utf8WithoutBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($temporaryConfig, $source, $utf8WithoutBom)
Move-Item -LiteralPath $temporaryConfig -Destination $configPath -Force
Write-Host "`nPrivate configuration saved outside the public directory and ignored by Git."
Write-Host 'Checkout remains disabled; this wizard never activates live payments.'

if ($SkipDatabase) {
  Write-Host 'Database initialization skipped. Import public\api\schema.sql when a MySQL connection is available.'
} else {
  Invoke-ExternalStep 'Export the product catalog' 'npm' @('run', 'catalog:export')
  Invoke-ExternalStep 'Create tables and zero-stock inventory rows' 'php' @('scripts/setup-database.php')
}

Invoke-ProjectChecks
Write-Host "`nLocal setup finished. The admin token is stored privately in config.local.php."
Write-Host 'To print it only in your local terminal, use the retrieval command documented in README.md.'
