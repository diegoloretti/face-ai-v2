// Códigos em maiúsculas; a API manda os mesmos em minúsculas (apps/api/src/lib/errors.ts)
// e mapErrorToMessage aceita os dois.
export const ERROR_MAP: Record<string, string> = {
  NotAllowedError: 'Permissão da câmera negada. Habilite nas configurações do navegador.',
  NotFoundError: 'Câmera não encontrada no dispositivo.',
  NotReadableError: 'Câmera está em uso por outro aplicativo.',
  OverconstrainedError: 'Câmera incompatível com os requisitos.',
  NetworkError: 'Sem conexão. Verifique sua internet.',
  TimeoutError: 'Tempo esgotado. Tente novamente.',
  LIVENESS_FAIL: 'Não conseguimos confirmar sua presença. Tente em um ambiente bem iluminado.',
  ANTISPOOF_FAIL: 'Detectamos uso de foto ou tela. Use sua imagem ao vivo.',
  NO_FACE: 'Nenhum rosto detectado. Centralize seu rosto no oval.',
  MULTIPLE_FACES: 'Mais de uma pessoa detectada. Fique sozinho na frente da câmera.',
  RATE_LIMIT: 'Muitas tentativas. Tente novamente em alguns minutos.',
  PHOTO_TOO_LARGE: 'A foto ficou grande demais. Tire outra.',
  PHOTO_WRONG_TYPE: 'Formato de foto não aceito. Tente em outro navegador.',
  INVALID_JWT: 'Sua verificação expirou. Recarregue a página e comece de novo.',
  JWT_EXPIRED: 'Sua verificação expirou. Recarregue a página e comece de novo.',
  JWT_DECISION_MISMATCH: 'Sua verificação não vale mais. Recarregue a página e comece de novo.',
  SESSION_MISMATCH: 'Sua verificação não vale mais. Recarregue a página e comece de novo.',
  INVALID_PAYLOAD: 'Dados inválidos. Recarregue a página.',
  INTERNAL: 'Erro temporário. Tente novamente.',
  UNKNOWN: 'Verifique a câmera e as permissões do navegador.',
}

// O código vem no `name` (API, câmera) ou no `message` (extractClientFeatures).
// `fallback`: UNKNOWN fala da câmera; fora dela, use INTERNAL.
export function mapErrorToMessage(
  err: unknown,
  fallback: 'UNKNOWN' | 'INTERNAL' = 'UNKNOWN',
): string {
  const codes = err instanceof Error ? [err.name, err.message] : [err]
  for (const code of codes) {
    if (typeof code !== 'string') continue
    const message = ERROR_MAP[code] ?? ERROR_MAP[code.toUpperCase()]
    if (message) return message
  }
  return ERROR_MAP[fallback]
}
