import { apiGet, apiPost, apiPut, apiDelete } from './client'

export interface InsurancePolicy {
  id: number
  provider: string
  policyNumber: string
  type: 'work_accident' | 'liability' | 'health' | 'other'
  startDate: string
  endDate: string
  premium: number
  paymentFrequency: 'monthly' | 'quarterly' | 'annual'
  status: 'active' | 'expired' | 'pending_renewal'
  coverageDetails?: string
  notes?: string
  documentUrl?: string
  createdAt: string
  updatedAt: string
}

export interface InsurancePayment {
  id: number
  policyId: number
  amount: number
  dueDate: string
  paidAt?: string
  status: 'pending' | 'paid' | 'overdue'
}

export interface CreatePolicyData {
  provider: string
  policyNumber: string
  type: InsurancePolicy['type']
  startDate: string
  endDate: string
  premium: number
  paymentFrequency: InsurancePolicy['paymentFrequency']
  coverageDetails?: string
  notes?: string
}

export function getInsurancePolicies(): Promise<InsurancePolicy[]> {
  return apiGet<InsurancePolicy[]>('/insurance')
}

export function getInsurancePolicy(id: number): Promise<InsurancePolicy> {
  return apiGet<InsurancePolicy>(`/insurance/${id}`)
}

export function createInsurancePolicy(data: CreatePolicyData): Promise<InsurancePolicy> {
  return apiPost<InsurancePolicy>('/insurance', data)
}

export function updateInsurancePolicy(id: number, data: Partial<CreatePolicyData>): Promise<InsurancePolicy> {
  return apiPut<InsurancePolicy>(`/insurance/${id}`, data)
}

export function deleteInsurancePolicy(id: number): Promise<void> {
  return apiDelete(`/insurance/${id}`)
}

export function getInsurancePayments(policyId: number): Promise<InsurancePayment[]> {
  return apiGet<InsurancePayment[]>(`/insurance/${policyId}/payments`)
}

export function markInsurancePaymentPaid(policyId: number, paymentId: number): Promise<InsurancePayment> {
  return apiPut<InsurancePayment>(`/insurance/${policyId}/payments/${paymentId}/pay`, {})
}
