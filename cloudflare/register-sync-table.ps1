$ErrorActionPreference = 'Stop'

$token = Read-Host 'Discord bot token'
if ([string]::IsNullOrWhiteSpace($token)) { throw 'Discord bot token is required.' }

$applicationId = '1581246039518744639'
$guildId = '1568238397317718148'
$endpoint = "https://discord.com/api/v10/applications/$applicationId/guilds/$guildId/commands"
$headers = @{
  Authorization = "Bot $($token.Trim())"
  'Content-Type' = 'application/json'
  'User-Agent' = 'WotanRaceRegistrationSync/1.0'
}
$command = @{
  name = 'sync_table'
  description = 'Force sync complete Discord registrations to the website tables'
  type = 1
  default_member_permissions = '8'
  dm_permission = $false
}
$body = $command | ConvertTo-Json -Compress

$existing = Invoke-RestMethod -Uri $endpoint -Headers $headers -Method Get
$current = @($existing | Where-Object { $_.name -eq 'sync_table' } | Select-Object -First 1)
if ($current.Count -gt 0) {
  $result = Invoke-RestMethod -Uri "$endpoint/$($current[0].id)" -Headers $headers -Method Patch -Body $body
  'Updated /sync_table in this server.'
} else {
  $result = Invoke-RestMethod -Uri $endpoint -Headers $headers -Method Post -Body $body
  'Registered /sync_table in this server.'
}
"Command ID: $($result.id)"
