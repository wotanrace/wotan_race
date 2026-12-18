param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^[a-fA-F0-9]{32}$')]
  [string]$AccountId,

  [Parameter(Mandatory = $true)]
  [ValidatePattern('^[a-zA-Z0-9_-]{1,55}$')]
  [string]$WorkerName
)

$ErrorActionPreference = 'Stop'

function Read-SecretText([string]$Prompt) {
  $secure = Read-Host $Prompt -AsSecureString
  return [Net.NetworkCredential]::new('', $secure).Password
}

function Get-HttpStatus($ErrorRecord) {
  try { return [int]$ErrorRecord.Exception.Response.StatusCode } catch { return 0 }
}

$apiToken = Read-SecretText 'Cloudflare API token (Workers Scripts Write)'
$pushToken = Read-SecretText 'Existing Wotan Bayview PUSH_TOKEN (same value used by the host extension)'
$widgetKey = Read-SecretText 'Existing Wotan Bayview WIDGET_KEY (same value as the primary Worker)'

$workerPath = Join-Path $PSScriptRoot '..\bayview-live-worker.js'
if (-not (Test-Path -LiteralPath $workerPath)) { throw 'bayview-live-worker.js was not found beside this package.' }
$source = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $workerPath))
$metadata = @{
  main_module = 'bayview-live-worker.js'
  compatibility_date = '2026-12-14'
  compatibility_flags = @('nodejs_compat')
  observability = @{ enabled = $true }
  bindings = @(
    @{ type = 'durable_object_namespace'; name = 'BAYVIEW_LIVE'; class_name = 'BayviewLive' },
    @{ type = 'plain_text'; name = 'ROTATION_ROLE'; text = 'shard' },
    @{ type = 'plain_text'; name = 'ROTATION_PEERS'; text = '' }
  )
  migrations = @{ new_tag = 'v1'; new_sqlite_classes = @('BayviewLive') }
} | ConvertTo-Json -Depth 12 -Compress

$crlf = [string][char]13 + [char]10
$boundary = '----WotanRotation' + [Guid]::NewGuid().ToString('N')
$stream = [IO.MemoryStream]::new()
$writer = [IO.StreamWriter]::new($stream, [Text.UTF8Encoding]::new($false), 1024, $true)
$writer.Write('--' + $boundary + $crlf + 'Content-Disposition: form-data; name="metadata"' + $crlf + 'Content-Type: application/json' + $crlf + $crlf + $metadata + $crlf)
$writer.Write('--' + $boundary + $crlf + 'Content-Disposition: form-data; name="bayview-live-worker.js"; filename="bayview-live-worker.js"' + $crlf + 'Content-Type: application/javascript+module' + $crlf + $crlf)
$writer.Flush()
$sourceBytes = [Text.UTF8Encoding]::new($false).GetBytes($source)
$stream.Write($sourceBytes, 0, $sourceBytes.Length)
$writer.Write($crlf + '--' + $boundary + '--' + $crlf)
$writer.Flush()
$stream.Position = 0

$headers = @{ Authorization = 'Bearer ' + $apiToken }
$upload = [Net.Http.StreamContent]::new($stream)
$upload.Headers.ContentType = [Net.Http.Headers.MediaTypeHeaderValue]::Parse('multipart/form-data; boundary=' + $boundary)
$client = [Net.Http.HttpClient]::new()
try {
  $response = $client.PutAsync("https://api.cloudflare.com/client/v4/accounts/$AccountId/workers/scripts/$WorkerName/content", $upload).GetAwaiter().GetResult()
  if (-not $response.IsSuccessStatusCode) { throw "Worker upload failed (HTTP $([int]$response.StatusCode)); no secret was printed." }

  foreach ($secret in @(
    @{ name = 'PUSH_TOKEN'; text = $pushToken; type = 'secret_text' },
    @{ name = 'WIDGET_KEY'; text = $widgetKey; type = 'secret_text' }
  )) {
    $secretJson = $secret | ConvertTo-Json -Compress
    try {
      $null = Invoke-RestMethod -Method Put -Uri "https://api.cloudflare.com/client/v4/accounts/$AccountId/workers/scripts/$WorkerName/secrets" -Headers $headers -ContentType 'application/json' -Body $secretJson
    } catch {
      throw "Could not set Worker secret $($secret.name) (HTTP $(Get-HttpStatus $_)); no secret was printed."
    }
  }

  $base = $null
  try {
    $sub = Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/accounts/$AccountId/workers/subdomain" -Headers $headers
    if ($sub.result.subdomain) { $base = "https://$WorkerName.$($sub.result.subdomain).workers.dev" }
  } catch {}
  if ($base) { "DEPLOYED: $base" } else { "DEPLOYED: $WorkerName. Abra Workers & Pages > $WorkerName para copiar a URL workers.dev." }
} finally {
  $client.Dispose()
  $stream.Dispose()
  $apiToken = $null
  $pushToken = $null
  $widgetKey = $null
  $secretJson = $null
}
