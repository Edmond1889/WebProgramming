export const weightLimitLabel = prefs => `${prefs.weightLimit ?? 1.5}kg ${prefs.weightExclusive ? '미만' : '이하'}`
export const screenLimitLabel = prefs => prefs.screenMax != null
  ? `${prefs.screenMax}형 ${prefs.screenExclusive ? '미만' : '이하'}`
  : `${prefs.screenMin ?? 15}형 ${prefs.screenExclusive ? '초과' : '이상'}`
export const storageLimitLabel = prefs => `SSD ${prefs.storageMin ?? 512}GB 이상`
export const budgetLimitLabel = prefs => `${prefs.budget}만원${prefs.budgetExclusive ? ' 미만' : ' 이하'}`
export const withinWeight = (weight, prefs) => prefs.weightExclusive ? weight < (prefs.weightLimit ?? 1.5) : weight <= (prefs.weightLimit ?? 1.5)
export const withinScreen = (screen, prefs) => prefs.screenMax != null
  ? prefs.screenExclusive ? screen < prefs.screenMax : screen <= prefs.screenMax
  : prefs.screenExclusive ? screen > (prefs.screenMin ?? 15) : screen >= (prefs.screenMin ?? 15)
