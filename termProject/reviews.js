import candidates from './review-candidates.json' with {type:'json'}
import {reviewSignature,configurationSignature,latestReviewEvent} from './review-shared.js'

export {candidates,reviewSignature,configurationSignature,latestReviewEvent}
const emptyApprovals={version:1,events:[]}
export function approvedExperiences(p,prefs,approvals=emptyApprovals,items=candidates){
  if(!prefs.task || approvals?.version!==1 || !Array.isArray(approvals.events))return []
  return items.filter(c=>c.product===p.name && c.match!=='different-config' && c.tasks.includes(prefs.task)).flatMap(candidate=>{
    const event=latestReviewEvent(approvals,candidate.id)
    if(event?.action!=='approved' || event.signature!==reviewSignature(candidate) || event.configuration!==configurationSignature(p))return []
    return [{...candidate,reason:event.reason,caution:event.caution,approvedAt:event.decidedAt}]
  })
}
