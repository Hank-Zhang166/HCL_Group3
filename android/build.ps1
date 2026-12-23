# PowerShell 7 on Windows. Builds only from checked-in assets and the blank template.
[CmdletBinding()]
param(
    [string]$Sdk = $env:ANDROID_HOME,
    [string]$Jdk = $env:JAVA_HOME,
    [switch]$Release,
    [string]$SigningDirectory
)
$ErrorActionPreference = 'Stop'
if (!$Sdk) { $Sdk = $env:ANDROID_SDK_ROOT }
if (!$Sdk -or !$Jdk) { throw 'Set ANDROID_HOME and JAVA_HOME or pass -Sdk and -Jdk.' }
$toolsDir = Join-Path $Sdk 'build-tools\35.0.0'
$androidJar = Join-Path $Sdk 'platforms\android-35\android.jar'
$root = Split-Path $PSScriptRoot
foreach ($item in @("$Jdk\bin\javac.exe","$toolsDir\aapt2.exe",$androidJar,"$root\docs\数据采集模板.xlsx")) {
    if (!(Test-Path -LiteralPath $item -PathType Leaf)) { throw "Missing build input: $item" }
}
function Invoke-CheckedTool([string]$exe, [string[]]$arguments) {
    & $exe @arguments
    if ($LASTEXITCODE -ne 0) { throw "$exe returned $LASTEXITCODE" }
}

# A contributor's build uses a dedicated local debug key. CI never needs the release key.
if ($Release) {
    if (!$SigningDirectory) { throw 'Release requires -SigningDirectory outside this repository.' }
    $keys = (Resolve-Path -LiteralPath $SigningDirectory).Path
    if ($keys -eq $root -or $keys.StartsWith("$root\",[StringComparison]::OrdinalIgnoreCase)) {
        throw 'Do not keep release signing material in the repository.'
    }
    $keystore = Join-Path $keys 'release.p12'
    $secret = Join-Path $keys 'signing.txt'
    foreach ($file in @($keystore,$secret)) {
        if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw 'Missing release.p12 or signing.txt.' }
    }
    $variant = 'release'
} else {
    $keys = Join-Path $HOME '.android\qingxianyike-debug'
    $keystore = Join-Path $keys 'debug.p12'
    $secret = Join-Path $keys 'debug.txt'
    $variant = 'debug'
    if (!(Test-Path -LiteralPath $keystore)) {
        New-Item -ItemType Directory -Path $keys -Force | Out-Null
        [IO.File]::WriteAllText($secret,[guid]::NewGuid().ToString('N'))
        Invoke-CheckedTool "$Jdk\bin\keytool.exe" @('-genkeypair','-alias','debug','-keystore',$keystore,'-storepass:file',$secret,'-keyalg','RSA','-keysize','2048','-validity','3650','-dname','CN=Qingxianyike Debug')
    }
}
$out = Join-Path $root 'build'
$work = Join-Path $out ([guid]::NewGuid().ToString('N'))
try {
    New-Item -ItemType Directory -Path "$work\classes","$work\dex" -Force | Out-Null
    Copy-Item -LiteralPath "$PSScriptRoot\res" -Destination "$work\res" -Recurse
    Copy-Item -LiteralPath "$PSScriptRoot\AndroidManifest.xml" -Destination "$work\AndroidManifest.xml"
    $manifest = Join-Path $work 'AndroidManifest.xml'
    if (!$Release) {
        $content = (Get-Content -Raw -Encoding UTF8 $manifest).Replace('<application ', '<application android:debuggable="true" ')
        $manifest = "$work\AndroidManifest.xml"
        [IO.File]::WriteAllText($manifest,$content)
    }
    Invoke-CheckedTool "$toolsDir\aapt2.exe" @('compile','--dir',"$work\res",'-o',"$work\res.zip")
    # Windows aapt2 may put backslashes into nested asset paths. Add subfolders with jar.
    New-Item -ItemType Directory -Path "$work\assets" | Out-Null
    Get-ChildItem -File -LiteralPath "$PSScriptRoot\assets" | Copy-Item -Destination "$work\assets"
    Copy-Item -LiteralPath "$root\docs\数据采集模板.xlsx" -Destination "$work\assets\template.xlsx"
    Invoke-CheckedTool "$toolsDir\aapt2.exe" @('link','-o',"$work\base.apk",'-I',$androidJar,'--manifest',$manifest,'-A',"$work\assets","$work\res.zip")
    $src = @(Get-ChildItem -File -Recurse -LiteralPath "$PSScriptRoot\src" -Filter '*.java' | ForEach-Object {$_.FullName})
    Invoke-CheckedTool "$Jdk\bin\javac.exe" (@('-encoding','UTF-8','-source','11','-target','11','-Xlint:-options','-classpath',$androidJar,'-d',"$work\classes")+$src)
    Invoke-CheckedTool "$Jdk\bin\jar.exe" @('cf',"$work\app.jar",'-C',"$work\classes",'.')
    Invoke-CheckedTool "$Jdk\bin\java.exe" @('-cp',"$toolsDir\lib\d8.jar",'com.android.tools.r8.D8','--release','--min-api','29','--lib',$androidJar,'--output',"$work\dex","$work\app.jar")
    Invoke-CheckedTool "$Jdk\bin\jar.exe" @('uf',"$work\base.apk",'-C',"$work\dex",'classes.dex','-C',$PSScriptRoot,'assets/catalog-media')
    Invoke-CheckedTool "$toolsDir\zipalign.exe" @('-f','4',"$work\base.apk","$work\aligned.apk")
    Invoke-CheckedTool "$Jdk\bin\java.exe" @('-jar',"$toolsDir\lib\apksigner.jar",'sign','--ks',$keystore,'--ks-pass',"file:$secret",'--v4-signing-enabled','false','--out',"$work\app.apk","$work\aligned.apk")
    Invoke-CheckedTool "$Jdk\bin\java.exe" @('-jar',"$toolsDir\lib\apksigner.jar",'verify','--verbose',"$work\app.apk")
    $dest = Join-Path $out "qingxianyike-$variant.apk"
    Copy-Item -LiteralPath "$work\app.apk" -Destination $dest -Force
    Write-Output $dest
} finally {
    $fullWork = [IO.Path]::GetFullPath($work)
    if ([IO.Path]::GetDirectoryName($fullWork) -eq [IO.Path]::GetFullPath($out) -and
        [IO.Path]::GetFileName($fullWork) -match '^[0-9a-f]{32}$' -and (Test-Path -LiteralPath $fullWork)) {
        Remove-Item -LiteralPath $fullWork -Recurse -Force
    }
}
