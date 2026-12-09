export const reviewSignature=candidate=>JSON.stringify(candidate)
export const configurationSignature=p=>JSON.stringify({name:p.name,chip:p.chip,ram:p.ram,ssd:p.ssd,os:p.os,graphics:p.graphics,screen:p.screen,display:p.display})
export function latestReviewEvent(approvals,id){return approvals?.events?.findLast(event=>event.candidateId===id)}
