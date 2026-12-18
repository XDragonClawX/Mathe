export interface DerivationSymbol {
  sym: string;
  meaning: string;
}

export interface PatternDerivation {
  keyEquation: string;
  principle: string;
  steps: string[];
  symbols: DerivationSymbol[];
}
