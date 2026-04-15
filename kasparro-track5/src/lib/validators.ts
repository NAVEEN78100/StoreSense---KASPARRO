export interface ValidateAnalyzeInputSuccess {
  valid: true
  storeUrl: string
  storefrontToken: string
}

export interface ValidateAnalyzeInputFailure {
  valid: false
  error: string
}

export type ValidateAnalyzeInputResult =
  | ValidateAnalyzeInputSuccess
  | ValidateAnalyzeInputFailure

export function validateAnalyzeInput(body: unknown): ValidateAnalyzeInputResult {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Request body must be a JSON object' }
  }

  const b = body as Record<string, unknown>

  if (!b.storeUrl || typeof b.storeUrl !== 'string' || b.storeUrl.trim() === '') {
    return { valid: false, error: 'storeUrl must be a non-empty string' }
  }

  if (
    !b.storefrontToken ||
    typeof b.storefrontToken !== 'string' ||
    b.storefrontToken.trim().length < 10
  ) {
    return {
      valid: false,
      error: 'storefrontToken must be a string with at least 10 characters',
    }
  }

  return {
    valid: true,
    storeUrl: b.storeUrl.trim(),
    storefrontToken: b.storefrontToken.trim(),
  }
}
