$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add('http://localhost:8000/')
$listener.Prefixes.Add('http://127.0.0.1:8000/')
$listener.Start()
Write-Host 'Server ready at http://localhost:8000'
while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response
    $absolutePath = $request.Url.AbsolutePath.TrimStart('/')
    $filePath = if ([string]::IsNullOrWhiteSpace($absolutePath)) { Join-Path $PWD 'index.html' } else { Join-Path $PWD $absolutePath }
    if (-not (Test-Path $filePath)) { $filePath = Join-Path $PWD 'index.html' }
    $buffer = [System.IO.File]::ReadAllBytes($filePath)
    $contentType = 'text/html'
    if ($filePath.EndsWith('.css')) { $contentType = 'text/css' }
    elseif ($filePath.EndsWith('.js')) { $contentType = 'application/javascript' }
    elseif ($filePath.EndsWith('.png')) { $contentType = 'image/png' }
    elseif ($filePath.EndsWith('.jpg') -or $filePath.EndsWith('.jpeg')) { $contentType = 'image/jpeg' }
    $response.ContentType = $contentType
    $response.ContentLength64 = $buffer.Length
    $response.OutputStream.Write($buffer, 0, $buffer.Length)
    $response.Close()
}
