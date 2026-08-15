!macro NSIS_HOOK_POSTINSTALL
  DetailPrint "Auto3D：正在预加载运行时（缩短首次打开等待）..."
  ExecWait '"$INSTDIR\auto3d.exe" --warmup' $0
  ${If} $0 != 0
    DetailPrint "Auto3D：预加载未完成（$0），首次打开可能稍慢"
  ${Else}
    DetailPrint "Auto3D：预加载完成"
  ${EndIf}
!macroend
