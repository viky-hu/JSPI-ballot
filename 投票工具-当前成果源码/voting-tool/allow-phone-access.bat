@echo off
setlocal
title Allow campus phones to access the voting tool

net session >nul 2>&1
if %errorlevel% equ 0 goto elevated

echo Requesting administrator permission...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
exit /b

:elevated
echo Adding Windows Firewall rule for TCP port 3000...
netsh advfirewall firewall delete rule name="CampusVotingTool-3000" >nul 2>&1
netsh advfirewall firewall add rule name="CampusVotingTool-3000" dir=in action=allow protocol=TCP localport=3000 profile=any enable=yes description="Allow campus phones to access the local voting tool"
if errorlevel 1 (
  echo.
  echo FAILED: please right-click this file and choose Run as administrator.
) else (
  echo.
  echo SUCCESS: TCP port 3000 is now allowed.
  echo Keep the phone and this computer on the same campus Wi-Fi, then retry.
)
echo.
echo This window will close automatically in 15 seconds.
timeout /t 15 >nul
