import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { VerifyResponse } from '@face-ai/shared'
import { ERROR_MAP } from '../lib/errors'
import { Camera } from './Camera'

const { detect, fetchMock } = vi.hoisted(() => ({ detect: vi.fn(), fetchMock: vi.fn() }))

vi.mock('../env', () => ({
  env: {
    VITE_API_URL: 'http://api.test',
    VITE_USE_MOCK_API: false,
    VITE_REQUIRE_BLINK: false,
  },
}))
vi.mock('../hooks/useCamera', () => {
  const camera = { stream: {}, error: null, retry: () => {} }
  return { useCamera: () => camera }
})
vi.mock('../hooks/useHuman', () => {
  const human = { human: { detect }, isLoading: false, error: null }
  return { useHuman: () => human }
})

const face = { age: 35, real: 0.9, live: 0.9, score: 0.9 }
const aprovado: VerifyResponse = {
  decisao: 'aprovado',
  faixa_etaria: '22+',
  jwt: 'jwt',
  motivo: null,
  tamper_detected: false,
}

function apiError(status: number, body: string) {
  return new Response(body, { status })
}

async function capture(onResponse = vi.fn()) {
  render(<Camera sessionId="s" local="demo" onResponse={onResponse} />)
  await userEvent.click(await screen.findByRole('button', { name: /tirar foto/i }))
  return onResponse
}

describe('Camera: falha na captura', () => {
  beforeEach(() => {
    detect.mockReset().mockResolvedValue({ face: [face] })
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      scale: () => {},
      drawImage: () => {},
    } as never)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) => cb(new Blob(['x'])))
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it.each([
    ['nenhum rosto', [], ERROR_MAP.NO_FACE],
    ['dois rostos', [face, face], ERROR_MAP.MULTIPLE_FACES],
  ])('%s no aparelho', async (_, faces, message) => {
    detect.mockResolvedValue({ face: faces })
    await capture()
    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    [422, '{"error":"no_face"}', ERROR_MAP.NO_FACE],
    [429, '{"error":"rate_limit","retryAfter":60}', ERROR_MAP.RATE_LIMIT],
    [500, 'Internal Server Error', ERROR_MAP.INTERNAL],
  ])('resposta %i da API', async (status, body, message) => {
    fetchMock.mockResolvedValue(apiError(status, body))
    await capture()
    expect(await screen.findByText(message)).toBeInTheDocument()
  })

  it('sem conexão, e a nova tentativa limpa a mensagem e segue', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const onResponse = await capture()
    expect(await screen.findByText(ERROR_MAP.NetworkError)).toBeInTheDocument()

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(aprovado)))
    await userEvent.click(screen.getByRole('button', { name: /tirar foto/i }))
    await vi.waitFor(() => expect(onResponse).toHaveBeenCalledWith(aprovado))
    expect(screen.queryByText(ERROR_MAP.NetworkError)).not.toBeInTheDocument()
  })
})
