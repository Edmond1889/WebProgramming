import {journeys} from './journeys.js'
import {laptops,evaluate,won} from './data.js'

export default function ScenarioGallery({start}){
 return <section className="scenarioGallery" aria-labelledby="scenarioHeading"><div className="scenarioHeading"><div><span className="eyebrow">START WITH YOUR DAY</span><h2 id="scenarioHeading">이런 노트북을 찾고 계십니까?</h2></div><p>예시 조건으로 시작한 뒤 자유롭게 수정할 수 있습니다.</p></div>
 <div className="scenarioGrid">{journeys.map(j=>{
  const candidates=laptops.filter(p=>evaluate(p,j.prefs).status==='추천')
  const price=candidates.length?Math.min(...candidates.map(p=>p.price)):null
  const preview=candidates.find(p=>p.price===price)
  return <button key={j.id} className="scenarioCard" aria-label={j.title+' 예시로 시작'} onClick={()=>start(j)}><span className="scenarioVisual"><img src={import.meta.env.BASE_URL+(preview?.image?.src||j.image)} alt="" width="320" height="200"/><b>{j.tag}</b></span><span className="scenarioCopy"><strong>{j.title}</strong><span>{j.description}</span><small>{candidates.length?`${candidates.length}종의 후보 · ${won(price)}부터`:'조건 조정으로 후보를 찾아보십시오.'}</small><em>이 조건으로 찾아보기 <span aria-hidden="true">↗</span></em></span></button>
 })}</div></section>
}
