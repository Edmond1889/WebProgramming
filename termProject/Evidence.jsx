import {tasks} from './data'
import {programs, selectedProgram} from './criteria'

export default function Evidence({prefs,change}) {
  const task=tasks[prefs.task]
  if(!task) return null
  const available=Object.entries(programs).filter(([,p])=>p.task===prefs.task)
  const selected=selectedProgram(prefs)
  const reference=selected || available[0][1]
  return <section className="evidencePanel" aria-labelledby="evidenceHeading">
    <div className="evidenceHeading"><div><h2 id="evidenceHeading">{task.label} 확인 기준</h2><div className="criteriaTags"><b>메모리 {task.ram}GB 이상</b>{task.minStorage && <b>SSD {task.minStorage}GB 이상</b>}{prefs.task==='design' && <><b>FHD 이상</b><b>sRGB 또는 넓은 P3 색역</b></>}{task.graphics && <b>외장 그래픽</b>}</div></div>
      <label>사용할 프로그램 (선택)<select aria-label="사용할 프로그램" value={selected?prefs.program:''} onChange={e=>change(e.target.value)}><option value="">프로그램 미지정</option>{available.map(([id,p])=><option key={id} value={id}>{p.label}</option>)}</select></label></div>
    <div className="evidenceColumns"><div><small>노트핏 내부 기준</small><p>{task.summary}</p><p className="evidenceLimit">동시 작업을 고려한 기준입니다. 실제 처리 속도·배터리·게임 프레임은 별도 확인이 필요합니다.</p></div>
      <div><small>공식 문서 참고 · {reference.label}</small><p>{reference.summary}</p><a href={reference.url} target="_blank" rel="noreferrer">공식 요구 사양 ↗</a><span className="evidenceDate">확인일 {reference.checked}</span></div></div>
    {selected && <div className="programCoverage"><b>메모리와 OS 종류만 자동 대조합니다.</b><p>일치해도 전체 실행 조건을 충족한 것은 아닙니다. 추가 확인 항목은 각 제품의 상세 화면에서 안내합니다.</p></div>}
  </section>
}
