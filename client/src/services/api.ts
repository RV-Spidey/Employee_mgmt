export type Employee = {
  id: string
  firstName: string
  lastName: string
  email: string
  department: string
  salary: number | string
  createdAt: string
  updatedAt: string
}

export type EmployeeCreate = Omit<Employee, 'id' | 'createdAt' | 'updatedAt' | 'salary'> & { salary: number }
export type EmployeeUpdate = Partial<EmployeeCreate>

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || res.statusText)
  }
  return res.json()
}

export const api = {
  listEmployees: () => request<Employee[]>('/employees'),
  getEmployee: (id: string) => request<Employee>(`/employees/${id}`),
  createEmployee: (data: EmployeeCreate) => request<Employee>('/employees', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployee: (id: string, data: EmployeeUpdate) => request<Employee>(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEmployee: (id: string) => request<void>(`/employees/${id}`, { method: 'DELETE' }),
}



