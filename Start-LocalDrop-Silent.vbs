Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
serverDir = scriptDir & "\localdrop-server"

Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "cmd /c cd /d """ & serverDir & """ && npm start", 0, False