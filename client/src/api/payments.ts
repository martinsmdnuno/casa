import { apiGet, apiPost, apiPut } from './client'

export interface Payment {
  id: number
  sessionId: number
  amount: number
  status: 'pending' | 'paid'
  method?: 'cash' | 'transfer' | 'mbway' | 'other'
  paidAt?: string
  dueDate: string
  notes?: string
  sessionDate: string
  clientName: string
  workerName: string
  createdAt: string
}

export interface PaymentSummary {
  month: string
  totalPending: number
  totalPaid: number
  totalAmount: number
  pendingCount: number
  paidCount: number
  payments: Payment[]
}

export interface MarkPaidData {
  method: 'cash' | 'transfer' | 'mbway' | 'other'
  paidAt?: string
  notes?: string
}

export function getPayments(month: string): Promise<PaymentSummary> {
  return apiGet<PaymentSummary>(`/payments?month=${month}`)
}

export function getPayment(id: number): Promise<Payment> {
  return apiGet<Payment>(`/payments/${id}`)
}

export function markAsPaid(id: number, data: MarkPaidData): Promise<Payment> {
  return apiPut<Payment>(`/payments/${id}/pay`, data)
}

export function markMultipleAsPaid(ids: number[], data: MarkPaidData): Promise<Payment[]> {
  return apiPost<Payment[]>('/payments/batch-pay', { ids, ...data })
}

export function getPaymentHistory(startMonth: string, endMonth: string): Promise<PaymentSummary[]> {
  return apiGet<PaymentSummary[]>(`/payments/history?start=${startMonth}&end=${endMonth}`)
}
