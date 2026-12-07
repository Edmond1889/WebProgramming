// Official documents are references for named programs, not performance benchmarks.
export const programs = {
  office2024: {
    task:'office', label:'Office 2024 (Word·PowerPoint)', ram:4, ramKind:'최소', systems:['Windows 11','macOS'],
    url:'https://support.microsoft.com/en-us/office/system-requirements/office-suites-for-individuals-and-families',
    checked:'2026-12-07', summary:'Office 2024는 메모리 4GB를 명시합니다. 노트핏의 8GB 기준은 강의·브라우저 동시 사용을 고려한 내부 기준입니다.',
    unresolved:['CPU 세부 조건과 지원되는 OS 버전','설치 후 남는 실제 디스크 공간','사용할 Office 기능·라이선스와 Mac 버전의 차이']
  },
  vscode: {
    task:'web', label:'Visual Studio Code', ram:1, ramKind:'권장', systems:['Windows 11','macOS'],
    url:'https://code.visualstudio.com/docs/supporting/requirements', checked:'2026-12-07',
    summary:'VS Code 자체의 권장 메모리는 1GB입니다. 노트핏의 16GB는 개발 서버·브라우저 동시 작업을 고려한 내부 기준입니다.',
    unresolved:['CPU 세부 조건과 지원되는 OS 버전','확장 기능·개발 서버·프로젝트 규모에 따른 사용량','Docker·가상 머신 등 추가 개발 도구의 별도 요구 조건']
  },
  photoshop: {
    task:'design', label:'Photoshop 데스크톱 27.x', ram:8, ramKind:'최소', systems:['Windows 11','macOS'],
    url:'https://helpx.adobe.com/photoshop/desktop/get-started/technical-requirements-installation/adobe-photoshop-on-desktop-technical-requirements.html', checked:'2026-12-07',
    summary:'Photoshop 27.x의 메모리는 최소 8GB·권장 16GB입니다. SSD 512GB와 색역 조건은 노트핏이 추가한 편집용 기준입니다.',
    unresolved:['CPU 명령어·지원 OS 세부 버전','GPU의 DirectX·Metal 지원, 그래픽 메모리와 드라이버','설치·임시 작업용 실제 빈 공간 (권장 여유 공간 100GB)']
  },
  valorant: {
    task:'gaming', label:'VALORANT', ram:4, ramKind:'최소', systems:['Windows 11'],
    url:'https://support.riotgames.com/en-us/valorant/support-tools/minimum-recommended-pc-specs', checked:'2026-12-07',
    summary:'VALORANT는 메모리 4GB와 지원 Windows PC를 요구합니다. 외장 그래픽·16GB는 노트핏의 일반 3D 게임 기준이며 해당 게임의 최소 조건과 다릅니다.',
    unresolved:['CPU의 SSE 4.2 또는 AVX 지원 (ARM 미지원)','Windows 11의 TPM 2.0·UEFI Secure Boot 설정','DirectX 11·그래픽 메모리·목표 옵션에서의 실제 프레임']
  }
}

export function selectedProgram(prefs) {
  const program = programs[prefs.program]
  return program?.task===prefs.task ? program : null
}

export function programChecks(p, prefs) {
  const program = selectedProgram(prefs)
  if (!program) return []
  return [
    {kind:'program',label:program.label+' · 메모리',ok:p.ram>=program.ram,
      reason:'공식 '+program.ramKind+' 메모리 '+program.ram+'GB와 이 구성의 '+p.ram+'GB를 대조했습니다. 나머지 실행 조건은 별도 확인이 필요합니다.'},
    {kind:'program',label:program.label+' · OS 종류',ok:p.os==='미포함'?null:program.systems.includes(p.os),
      reason:p.os==='미포함'?'기본 운영체제가 없습니다. 지원 운영체제 설치 여부와 비용을 먼저 확인하십시오.':
        '판매 구성은 '+p.os+'이며, 공식 지원 OS 종류는 '+program.systems.join(' / ')+ '입니다. 세부 버전과 CPU·GPU 조건까지 확인한 것은 아닙니다.'}
  ]
}
