import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { VerifyResponse } from '@face-ai/shared'
import { ERROR_MAP } from './lib/errors'
import { App } from './App'

const { verifyDeclaration } = vi.hoisted(() => ({ verifyDeclaration: vi.fn() }))

vi.mock('./services/api', () => ({ verifyDeclaration }))
vi.mock('./hooks/useHuman', () => ({ prefetchHuman: () => {} }))
vi.mock('./pages/Camera', () => ({
  Camera: ({ onResponse }: { onResponse: (r: VerifyResponse) => void }) => (
    <button
      onClick={() =>
        onResponse({
          decisao: 'requer_declaracao',
          faixa_etaria: '16-21',
          jwt: 'jwt',
          motivo: null,
          tamper_detected: false,
        })
      }
    >
      fotografar
    </button>
  ),
}))

const confirmada = {
  decisao: 'aprovado_com_declaracao',
  jwt: 'jwt-2',
  timestamp_declaracao: '2026-12-24T12:00:00.000Z',
}

async function click(name: RegExp) {
  await userEvent.click(await screen.findByRole('button', { name }))
}

async function declarar() {
  await click(/fotografar/)
  await userEvent.click(await screen.findByRole('checkbox'))
  await click(/confirmar declaração/i)
}

describe('App: declaração de maioridade', () => {
  beforeEach(async () => {
    verifyDeclaration.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)
    await click(/aceitar e continuar/i)
    await click(/continuar/i)
  })
  afterEach(() => vi.restoreAllMocks())

  it('falha no pedido mostra o erro e deixa tentar de novo, sem virar recusa', async () => {
    verifyDeclaration.mockRejectedValueOnce(
      Object.assign(new Error('network_error'), { name: 'NetworkError' }),
    )
    await declarar()
    expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_MAP.NetworkError)
    expect(screen.queryByText(/obrigado pela visita/i)).not.toBeInTheDocument()

    verifyDeclaration.mockResolvedValueOnce(confirmada)
    await click(/tentar de novo/i)
    expect(
      await screen.findByRole('heading', { name: /aprovada com declaração/i }),
    ).toBeInTheDocument()
  })

  it('uma segunda verificação também consegue confirmar', async () => {
    verifyDeclaration.mockResolvedValue(confirmada)
    await declarar()
    await click(/nova verificação/i)
    await declarar()
    expect(
      await screen.findByRole('heading', { name: /aprovada com declaração/i }),
    ).toBeInTheDocument()
    expect(verifyDeclaration).toHaveBeenCalledTimes(2)
  })
})
