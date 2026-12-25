import { describe, it, expect } from 'vitest'
import { mapErrorToMessage, ERROR_MAP } from './errors'

describe('ERROR_MAP', () => {
  it('mapeia códigos de câmera para mensagens em PT-BR', () => {
    expect(ERROR_MAP.NotAllowedError).toMatch(/permissão.*câmera/i)
    expect(ERROR_MAP.NotFoundError).toMatch(/câmera.*não encontrada/i)
  })

  it('mapeia códigos de liveness para mensagens em PT-BR', () => {
    expect(ERROR_MAP.LIVENESS_FAIL).toMatch(/presença/i)
    expect(ERROR_MAP.ANTISPOOF_FAIL).toMatch(/foto.*tela/i)
  })

  it('tem código UNKNOWN como fallback', () => {
    expect(ERROR_MAP.UNKNOWN).toBeTruthy()
  })
})

describe('mapErrorToMessage', () => {
  it('mapeia erro com .name conhecido', () => {
    const err = new Error('boom')
    err.name = 'NotAllowedError'
    expect(mapErrorToMessage(err)).toBe(ERROR_MAP.NotAllowedError)
  })

  it('mapeia código string conhecido', () => {
    expect(mapErrorToMessage('LIVENESS_FAIL')).toBe(ERROR_MAP.LIVENESS_FAIL)
  })

  it.each([
    'invalid_payload',
    'photo_too_large',
    'photo_wrong_type',
    'no_face',
    'multiple_faces',
    'liveness_fail',
    'antispoof_fail',
    'rate_limit',
    'invalid_jwt',
    'jwt_expired',
    'jwt_decision_mismatch',
    'session_mismatch',
    'internal',
  ])('mapeia o código %s da API', (code) => {
    const err = Object.assign(new Error('verify_failed'), { name: code })
    expect(mapErrorToMessage(err)).toBe(ERROR_MAP[code.toUpperCase()])
    expect(mapErrorToMessage(err)).not.toBe(ERROR_MAP.UNKNOWN)
  })

  it('mapeia código que vem no message', () => {
    expect(mapErrorToMessage(new Error('NO_FACE'))).toBe(ERROR_MAP.NO_FACE)
  })

  it('usa o fallback pedido quando não conhece o erro', () => {
    expect(mapErrorToMessage(new Error('toBlob failed'), 'INTERNAL')).toBe(ERROR_MAP.INTERNAL)
  })

  it('retorna mensagem UNKNOWN se código desconhecido', () => {
    expect(mapErrorToMessage('xyz_inexistente')).toBe(ERROR_MAP.UNKNOWN)
  })

  it('retorna mensagem UNKNOWN se receber null/undefined', () => {
    expect(mapErrorToMessage(null)).toBe(ERROR_MAP.UNKNOWN)
    expect(mapErrorToMessage(undefined)).toBe(ERROR_MAP.UNKNOWN)
  })
})
