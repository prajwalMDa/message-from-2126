export interface CharterOption {
  id: string
  tier: 'Convenience' | 'Balanced' | 'Sacrifice'
  score: 0 | 1 | 2
  label: string
  consequence: string
}

export interface CharterClause {
  id: string
  code: string
  title: string
  prompt: string
  options: CharterOption[]
}

export interface SkyTierInfo {
  tier: 'Brass Sky' | 'Hazy Sky' | 'Clear Sky'
  accent: string
  closing: string
}

export declare const CHARTER_TITLE: string
export declare const CHARTER_INTRO: string
export declare const CHARTER_CLAUSES: CharterClause[]
export declare function computeSkyScore(choices: Record<string, string>): number
export declare function getSkyTierInfo(skyScore: number): SkyTierInfo
