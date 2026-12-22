Option Explicit

Dim fso, shell, scriptDir, urlFile, panelUrl
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
urlFile = scriptDir & "\runtime-url.txt"

Function ReadPanelUrl()
  If fso.FileExists(urlFile) Then
    On Error Resume Next
    Dim ts, txt
    Set ts = fso.OpenTextFile(urlFile, 1)
    txt = Trim(ts.ReadLine)
    ts.Close
    On Error GoTo 0
    If Len(txt) > 0 Then
      ReadPanelUrl = txt
      Exit Function
    End If
  End If
  ReadPanelUrl = "http://127.0.0.1:19488"
End Function

Function IsPanelAlive(baseUrl)
  On Error Resume Next
  Dim http
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 500, 500, 500, 500
  http.Open "GET", baseUrl & "/api/health", False
  http.Send
  If Err.Number = 0 And http.Status = 200 Then
    IsPanelAlive = True
  Else
    IsPanelAlive = False
  End If
  Err.Clear
  On Error GoTo 0
End Function

panelUrl = ReadPanelUrl()

If Not IsPanelAlive(panelUrl) Then
  shell.CurrentDirectory = scriptDir
  Dim nodeExe, defaultNode
  nodeExe = "node"
  defaultNode = shell.ExpandEnvironmentStrings("%ProgramFiles%\nodejs\node.exe")
  If fso.FileExists(defaultNode) Then
    nodeExe = """" & defaultNode & """"
  End If
  shell.Run nodeExe & " """ & scriptDir & "\src\server.mjs""", 0, False
  Dim i
  For i = 1 To 24
    WScript.Sleep 250
    panelUrl = ReadPanelUrl()
    If IsPanelAlive(panelUrl) Then Exit For
  Next
End If

Dim browsers, b, launched
browsers = Array( _
  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"), _
  shell.ExpandEnvironmentStrings("%ProgramFiles%\Google\Chrome\Application\chrome.exe"), _
  shell.ExpandEnvironmentStrings("%LocalAppData%\Google\Chrome\Application\chrome.exe") _
)

launched = False
For Each b In browsers
  If fso.FileExists(b) Then
    shell.Run """" & b & """ --app=" & panelUrl & " --window-size=1240,860", 1, False
    launched = True
    Exit For
  End If
Next

If Not launched Then
  shell.Run panelUrl, 1, False
End If
