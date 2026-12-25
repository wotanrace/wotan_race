$ErrorActionPreference = 'Stop'

$token = Read-Host 'Discord bot token'
if ([string]::IsNullOrWhiteSpace($token)) { throw 'Discord bot token is required.' }

$applicationId = '1581246039518744639'
$guildId = '1568238397317718148'
$endpoint = "https://discord.com/api/v10/applications/$applicationId/guilds/$guildId/commands"
$headers = @{
  Authorization = "Bot $($token.Trim())"
  'Content-Type' = 'application/json'
}
$commands = @(
  @{ name = 'list_goat_bayview'; description = 'Show current GOAT CUP Bayview registrations from the website table'; type = 1; dm_permission = $false },
  @{ name = 'list_goat_rockport'; description = 'Show current GOAT CUP Rockport registrations from the website table'; type = 1; dm_permission = $false },
  @{ name = 'list_global'; description = 'Show current registrations for all competitions'; type = 1; dm_permission = $false }
)

$existing = Invoke-RestMethod -Uri $endpoint -Headers $headers -UserAgent 'WotanRaceRegistrationLists/1.0' -Method Get
foreach ($command in $commands) {
  $body = $command | ConvertTo-Json -Compress
  $current = @($existing | Where-Object { $_.name -eq $command.name } | Select-Object -First 1)
  if ($current.Count -gt 0) {
    $result = Invoke-RestMethod -Uri "$endpoint/$($current[0].id)" -Headers $headers -UserAgent 'WotanRaceRegistrationLists/1.0' -Method Patch -Body $body
    "Updated /$($command.name)"
  } else {
    $result = Invoke-RestMethod -Uri $endpoint -Headers $headers -UserAgent 'WotanRaceRegistrationLists/1.0' -Method Post -Body $body
    "Registered /$($command.name)"
  }
  "Command ID: $($result.id)"
}
