class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorMessages: Record<number, string> = {
      400: 'Pedido inválido. Verifique os dados introduzidos.',
      401: 'Sessão expirada. Por favor, inicie sessão novamente.',
      403: 'Não tem permissão para realizar esta ação.',
      404: 'Recurso não encontrado.',
      409: 'Conflito com dados existentes.',
      422: 'Dados inválidos. Verifique os campos preenchidos.',
      500: 'Erro interno do servidor. Tente novamente mais tarde.',
    }

    let message = errorMessages[response.status] || 'Ocorreu um erro inesperado.'

    try {
      const body = await response.json()
      if (body.error) {
        message = body.error
      }
    } catch {
      // use default message
    }

    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json()
}

export async function apiGet<T>(url: string): Promise<T> {
  const response = await fetch(`/api${url}`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      'Accept': 'application/json',
    },
  })
  return handleResponse<T>(response)
}

export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${url}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  return handleResponse<T>(response)
}

export async function apiPut<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(`/api${url}`, {
    method: 'PUT',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify(body),
  })
  return handleResponse<T>(response)
}

export async function apiDelete(url: string): Promise<void> {
  const response = await fetch(`/api${url}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: {
      'Accept': 'application/json',
    },
  })
  return handleResponse<void>(response)
}

export { ApiError }
