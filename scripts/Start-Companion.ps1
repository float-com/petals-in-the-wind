[CmdletBinding()]
param(
    [ValidateRange(0, 65535)] [int] $Port = 0,
    [ValidateRange(0, 65535)] [int] $ApiPort = 0,
    [ValidatePattern('^hutao(-local-[a-z0-9][a-z0-9-]{0,40})?$')] [string] $ProjectName = 'hutao',
    [switch] $CheckOnly,
    [switch] $Offline,
    [switch] $Full,
    [switch] $NoOpen
)

# Run in a fresh PowerShell process. Never print Compose's resolved configuration,
# provider settings, request headers or raw Docker errors.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$composeArgs = @('compose', '--project-name', $ProjectName, '-f', 'compose.yaml', '--profile', 'desktop')
$failure = 'Cannot open the project directory.'

function Invoke-CompanionDocker {
    # Windows PowerShell 5.1 treats Docker's normal progress on stderr as
    # error records. Check the process exit code inside this function only.
    $ErrorActionPreference = 'Continue'
    $output = & docker @args 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'Docker command failed' }
    return $output
}

function Test-CompanionPort([int] $Number, [string] $Service, [int] $Internal) {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Number)
    try {
        $listener.ExclusiveAddressUse = $true
        $listener.Start()
        return $true
    } catch {
        $published = Invoke-CompanionDocker @composeArgs port $Service $Internal
        return ($published -eq "127.0.0.1:$Number")
    } finally {
        $listener.Stop()
    }
}

function Read-CompanionJson([string] $Url) {
    $request = [System.Net.HttpWebRequest]::Create($Url)
    $request.Proxy = $null
    $request.AllowAutoRedirect = $false
    $request.Timeout = 5000
    $request.Headers.Add('X-Hutao-Archive', 'local')
    $response = $request.GetResponse()
    try {
        $reader = [System.IO.StreamReader]::new($response.GetResponseStream())
        try { return ($reader.ReadToEnd() | ConvertFrom-Json) }
        finally { $reader.Dispose() }
    } finally { $response.Dispose() }
}

function Open-CompanionWindow([string] $Url) {
    $browsers = @(
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
    )
    foreach ($browser in $browsers) {
        if (Test-Path -LiteralPath $browser -PathType Leaf) {
            $size = if ($Full) { '1200,820' } else { '410,660' }
            Start-Process -FilePath $browser -ArgumentList @("--app=$Url", "--window-size=$size") -WindowStyle Normal
            return
        }
    }
    Start-Process -FilePath $Url -WindowStyle Normal
}

Push-Location -LiteralPath $root
$oldPort = $env:HUTAO_DESKTOP_PORT
$oldApiPort = $env:HUTAO_API_PORT
try {
    Write-Host '[1/4] Checking local Docker Desktop, Linux containers and Compose...'
    $failure = 'Start Docker Desktop with Linux containers and wait for its engine to be ready.'
    $null = Get-Command docker -CommandType Application
    $endpoint = Invoke-CompanionDocker context inspect --format '{{.Endpoints.docker.Host}}'
    $failure = 'Select a local Docker Desktop context. The launcher will not deploy to a remote engine.'
    $pipe = '^npipe:/{2,4}\./pipe/[a-zA-Z0-9_.-]+$'
    if ($endpoint -notmatch $pipe -or ($env:DOCKER_HOST -and $env:DOCKER_HOST -notmatch $pipe)) { throw 'remote' }
    $failure = 'Start Docker Desktop with Linux containers and enable its Compose plugin.'
    $platform = Invoke-CompanionDocker info --format '{{.OSType}}'
    if ($platform -ne 'linux') { throw 'engine' }
    Invoke-CompanionDocker compose version | Out-Null

    Write-Host '[2/4] Checking the local profile, PostgreSQL volume and loopback ports...'
    $failure = 'Check compose.yaml and the local .env file. Use HUTAO_MODE=local for this launcher.'
    if ($Port) { $env:HUTAO_DESKTOP_PORT = "$Port" }
    if ($ApiPort) { $env:HUTAO_API_PORT = "$ApiPort" }
    $config = Invoke-CompanionDocker @composeArgs config --format json | Out-String | ConvertFrom-Json
    if ($config.services.backend.environment.HUTAO_MODE -cne 'local' -or
        $config.volumes.hutao_data.name -ne "$($ProjectName)_hutao_data" -or
        $config.services.db.image -ne 'postgres:16-alpine' -or $config.services.db.ports) { throw 'config' }
    $web = $config.services.desktop.ports[0]
    $api = $config.services.backend.ports[0]
    $config = $null
    if ($web.host_ip -ne '127.0.0.1' -or $api.host_ip -ne '127.0.0.1') { throw 'binding' }
    $Port = [int] $web.published
    $ApiPort = [int] $api.published
    $failure = 'An existing Compose project has a different service or a running invite backend. Use a separate local project.'
    $services = @(Invoke-CompanionDocker @composeArgs ps -a --services)
    if (($services | Where-Object { $_ -notin 'db', 'backend', 'desktop' })) { throw 'project' }
    $running = @(Invoke-CompanionDocker @composeArgs ps --services --status running)
    if ($running -contains 'backend') {
        Invoke-CompanionDocker @composeArgs exec -T backend python -c 'from app.auth import invite_required; raise SystemExit(int(invite_required()))' | Out-Null
    }
    $failure = "Port $Port or $ApiPort is in use. Choose distinct free ports with -Port and -ApiPort."
    if ($Port -eq $ApiPort -or $Port -lt 1 -or $ApiPort -lt 1 -or
        -not (Test-CompanionPort $Port 'desktop' 8080) -or
        -not (Test-CompanionPort $ApiPort 'backend' 8000)) { throw 'ports' }
    if ($CheckOnly) {
        Write-Host "Ready to start $ProjectName on 127.0.0.1 (web $Port, API $ApiPort). No containers changed."
        return
    }

    Write-Host '[3/4] Starting PostgreSQL and the app. First build downloads the images and dependencies...'
    $failure = 'Compose could not start the game. Check Docker, disk space and network access. No volume was removed.'
    $options = @('up', '-d', '--wait', '--wait-timeout', '240')
    if ($Offline) { $options += @('--no-build', '--pull', 'never') } else { $options += '--build' }
    Invoke-CompanionDocker @composeArgs @options | Out-Null
    Write-Host '[4/4] Verifying PostgreSQL, database migrations and local game...'
    $failure = 'PostgreSQL is unavailable or the database migration did not reach head. Keep the data volumes.'
    Invoke-CompanionDocker @composeArgs exec -T db pg_isready -h 127.0.0.1 -U hutao -d hutao | Out-Null
    # The backend entrypoint runs alembic upgrade head before it listens.
    $current = Invoke-CompanionDocker @composeArgs exec -T backend alembic current
    if (-not ($current -match '\(head\)')) { throw 'migration' }
    $failure = 'The local frontend, database health check or game mode check failed.'
    $base = "http://127.0.0.1:$Port"
    $health = Read-CompanionJson "$base/api/health"
    $access = Read-CompanionJson "$base/api/auth/status"
    $save = Read-CompanionJson "$base/api/save/status"
    if ($health.status -ne 'ok' -or $access.required -ne $false -or -not $save.version) { throw 'health' }
    $url = if ($Full) { "$base/" } else { "$base/#mini" }
    Write-Host "Petals in the Wind $($save.version) is ready at $url"
    if (-not $NoOpen) {
        $failure = "Could not open the browser. The game is running at $url"
        Open-CompanionWindow $url
    }
} catch {
    Write-Host $failure -ForegroundColor Red
    exit 1
} finally {
    $env:HUTAO_DESKTOP_PORT = $oldPort
    $env:HUTAO_API_PORT = $oldApiPort
    Pop-Location
}
