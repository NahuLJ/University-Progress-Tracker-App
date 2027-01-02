!include "common.nsh"
!include "extractAppPackage.nsh"

# Plantilla portable propia: el splash nativo (BgImage) queda visible mientras
# extrae y arranca Electron, y se destruye cuando el splash HTML avisa que ya
# está pintado (archivo en APP_SPLASH_READY_FILE) o al vencer el timeout.
# electron-builder usa este archivo vía scripts/dist.cjs.

# https://github.com/electron-userland/electron-builder/issues/3972#issuecomment-505171582
CRCCheck off
WindowIcon Off
AutoCloseWindow True
RequestExecutionLevel ${REQUEST_EXECUTION_LEVEL}

Function .onInit
  !ifndef SPLASH_IMAGE
    SetSilent silent
  !endif

  # Mismo AUMID que Electron (ruta del .exe portable) para agrupar todo en
  # un solo icono de taskbar, incluso al fijar directo el .exe.
  System::Call 'shell32::SetCurrentProcessExplicitAppUserModelID(t "$EXEPATH")i .r0'

  !insertmacro check64BitAndSetRegView
FunctionEnd

Function .onGUIInit
  InitPluginsDir

  !ifdef SPLASH_IMAGE
    File /oname=$PLUGINSDIR\splash.bmp "${SPLASH_IMAGE}"
    BgImage::SetBg $PLUGINSDIR\splash.bmp
    BgImage::Redraw
  !endif
FunctionEnd

Section
  !ifdef SPLASH_IMAGE
    HideWindow
  !endif

  StrCpy $INSTDIR "$PLUGINSDIR\app"
  !ifdef UNPACK_DIR_NAME
    StrCpy $INSTDIR "$TEMP\${UNPACK_DIR_NAME}"
  !endif

  RMDir /r $INSTDIR
  SetOutPath $INSTDIR

  !ifdef APP_DIR_64
    !ifdef APP_DIR_ARM64
      !ifdef APP_DIR_32
        ${if} ${IsNativeARM64}
          File /r "${APP_DIR_ARM64}\*.*"
        ${elseif} ${RunningX64}
          File /r "${APP_DIR_64}\*.*"
        ${else}
          File /r "${APP_DIR_32}\*.*"
        ${endIf}
      !else
        ${if} ${IsNativeARM64}
          File /r "${APP_DIR_ARM64}\*.*"
        ${else}
          File /r "${APP_DIR_64}\*.*"
        {endIf}
      !endif
    !else
      !ifdef APP_DIR_32
        ${if} ${RunningX64}
          File /r "${APP_DIR_64}\*.*"
        ${else}
          File /r "${APP_DIR_32}\*.*"
        ${endIf}
      !else
        File /r "${APP_DIR_64}\*.*"
      !endif
    !endif
  !else
    !ifdef APP_DIR_32
      File /r "${APP_DIR_32}\*.*"
    !else
      !insertmacro extractEmbeddedAppPackage
    !endif
  !endif

  System::Call 'Kernel32::SetEnvironmentVariable(t, t)i ("PORTABLE_EXECUTABLE_DIR", "$EXEDIR").r0'
  System::Call 'Kernel32::SetEnvironmentVariable(t, t)i ("PORTABLE_EXECUTABLE_FILE", "$EXEPATH").r0'
  System::Call 'Kernel32::SetEnvironmentVariable(t, t)i ("PORTABLE_EXECUTABLE_APP_FILENAME", "${APP_FILENAME}").r0'
  ${StdUtils.GetAllParameters} $R0 0

  # Acceso en Inicio con el mismo AUMID que Electron (ruta del portable),
  # para fijar desde ahí en cualquier usuario sin depender de la carpeta temporal.
  CreateShortCut "$SMPROGRAMS\${PRODUCT_NAME}.lnk" "$EXEPATH" "" "$EXEPATH" 0 "" "" "${APP_DESCRIPTION}"
  ClearErrors
  WinShell::SetLnkAUMI "$SMPROGRAMS\${PRODUCT_NAME}.lnk" "$EXEPATH"
  System::Call 'Shell32::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'

  # Aviso desde Electron: el splash HTML ya está visible.
  Delete "$PLUGINSDIR\splash-ready"
  System::Call 'Kernel32::SetEnvironmentVariable(t, t)i ("APP_SPLASH_READY_FILE", "$PLUGINSDIR\splash-ready").r0'

  ${StdUtils.ExecShellWaitEx} $R9 $R8 "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "open" "$R0"
  StrCmp $R9 "ok" launch_ok

  !ifdef SPLASH_IMAGE
    BgImage::Destroy
  !endif
  SetErrorLevel 1
  Goto cleanup

launch_ok:
  # Esperar el aviso de Electron; timeout de 30 s (600 x 50 ms) por si falla.
  StrCpy $R1 0
  wait_splash_ready:
    IfFileExists "$PLUGINSDIR\splash-ready" splash_ready
    IntOp $R1 $R1 + 1
    IntCmp $R1 600 splash_ready wait_splash_more wait_splash_more
  wait_splash_more:
    Sleep 50
    Goto wait_splash_ready

splash_ready:
  Delete "$PLUGINSDIR\splash-ready"
  !ifdef SPLASH_IMAGE
    BgImage::Destroy
  !endif

  ${StdUtils.WaitForProcEx} $R2 $R8
  SetErrorLevel $R2

cleanup:
  SetOutPath $EXEDIR
  RMDir /r $INSTDIR
SectionEnd
