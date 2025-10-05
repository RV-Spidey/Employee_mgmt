import { useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { Employee, EmployeeCreate, EmployeeUpdate, api } from '../services/api'
import { z } from 'zod'

const employeeSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  department: z.string().min(1),
  salary: z.preprocess((v) => Number(v), z.number().nonnegative()),
})

export function App() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', department: '', salary: '' })
  const [query, setQuery] = useState('')
  const [sortKey, setSortKey] = useState<'name' | 'email' | 'department' | 'salary' | 'createdAt'>('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [departmentFilter, setDepartmentFilter] = useState<string>('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [toast, setToast] = useState<string | null>(null)

  const isEditing = useMemo(() => Boolean(editingId), [editingId])

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const data = await api.listEmployees()
      setEmployees(data)
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load employees')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
  }

  function onChangeQuery(e: React.ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value)
  }

  function toggleSort(next: typeof sortKey) {
    if (sortKey === next) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(next)
      setSortDir('asc')
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const parsed = employeeSchema.safeParse(form)
    if (!parsed.success) {
      setError('Please fill all fields correctly.')
      return
    }
    try {
      if (isEditing && editingId) {
        const payload: EmployeeUpdate = parsed.data
        await api.updateEmployee(editingId, payload)
        showToast('Employee updated')
      } else {
        const payload: EmployeeCreate = parsed.data
        await api.createEmployee(payload)
        showToast('Employee created')
      }
      setForm({ firstName: '', lastName: '', email: '', department: '', salary: '' })
      setEditingId(null)
      await load()
    } catch (e: any) {
      setError(e?.message ?? 'Save failed')
    }
  }

  function startEdit(emp: Employee) {
    setEditingId(emp.id)
    setForm({
      firstName: emp.firstName,
      lastName: emp.lastName,
      email: emp.email,
      department: emp.department,
      salary: String(emp.salary as unknown as number),
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm({ firstName: '', lastName: '', email: '', department: '', salary: '' })
  }

  async function onDelete(id: string) {
    if (!confirm('Delete this employee?')) return
    try {
      await api.deleteEmployee(id)
      showToast('Employee deleted')
      await load()
    } catch (e: any) {
      setError(e?.message ?? 'Delete failed')
    }
  }

  function showToast(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(null), 2000)
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let base = q
      ? employees.filter((e) =>
          [e.firstName, e.lastName, e.email, e.department]
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
      : employees
    if (departmentFilter) {
      base = base.filter((e) => e.department === departmentFilter)
    }
    const sorted = [...base].sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1
      if (sortKey === 'name') {
        const an = `${a.firstName} ${a.lastName}`.toLowerCase()
        const bn = `${b.firstName} ${b.lastName}`.toLowerCase()
        return an < bn ? -1 * dir : an > bn ? 1 * dir : 0
      }
      if (sortKey === 'email') return (a.email < b.email ? -1 : a.email > b.email ? 1 : 0) * dir
      if (sortKey === 'department') return (a.department < b.department ? -1 : a.department > b.department ? 1 : 0) * dir
      if (sortKey === 'salary') return ((Number(a.salary) || 0) - (Number(b.salary) || 0)) * dir
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir
    })
    return sorted
  }, [employees, query, departmentFilter, sortKey, sortDir])

  function formatCurrency(value: number | string) {
    const num = Number(value)
    if (!Number.isFinite(num)) return String(value)
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(num)
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative', overflow: 'hidden', background: 'radial-gradient(1200px 1200px at -10% -10%, #172055 0%, #0b1020 50%, #070a16 100%)', color: '#e6ecff' }}>
      <AnimatedBackground />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 20px', fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Inter, sans-serif', position: 'relative', zIndex: 1 }}>
        <header style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 12, alignItems: 'center', marginBottom: 18 }}>
          <h1 style={{ margin: 0, fontSize: 26, letterSpacing: 0.2, background: 'linear-gradient(90deg, #89a2ff, #52e0ff)', WebkitBackgroundClip: 'text', color: 'transparent', textShadow: '0 0 24px rgba(82,224,255,0.35)' }}>Employee Management</h1>
          <select
            value={departmentFilter}
            onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1); setSortKey('department'); setSortDir('asc') }}
            title="Filter by department"
            style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #2a355b', background: '#0f1633', color: '#e6ecff' }}
          >
            <option value="">All departments</option>
            {Array.from(new Set(employees.map((e) => e.department))).sort((a, b) => a.localeCompare(b)).map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <input
            value={query}
            onChange={(e) => { onChangeQuery(e); setPage(1) }}
            placeholder="Search name, email, department"
            style={{
              padding: '10px 12px',
              borderRadius: 8,
              border: '1px solid #2a355b',
              background: '#0f1633',
              color: '#e6ecff',
              width: 320,
              justifySelf: 'end'
            }}
          />
        </header>

        <section style={{ background: 'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.015))', border: '1px solid #1f2a4d', borderRadius: 16, padding: 18, boxShadow: '0 20px 60px rgba(0,0,40,0.55), inset 0 1px 0 rgba(255,255,255,0.02)', backdropFilter: 'blur(8px)' }}>
          <form onSubmit={onSubmit} style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(6, 1fr)', alignItems: 'end' }}>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#9fb0ff' }}>First name</span>
              <input required name="firstName" placeholder="John" value={form.firstName} onChange={onChange} style={fieldStyle} />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#9fb0ff' }}>Last name</span>
              <input required name="lastName" placeholder="Doe" value={form.lastName} onChange={onChange} style={fieldStyle} />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#9fb0ff' }}>Email</span>
              <input required type="email" name="email" placeholder="john@company.com" value={form.email} onChange={onChange} style={fieldStyle} />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#9fb0ff' }}>Department</span>
              <input required name="department" placeholder="Engineering" value={form.department} onChange={onChange} style={fieldStyle} />
            </label>
            <label style={{ display: 'grid', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#9fb0ff' }}>Salary</span>
              <input required name="salary" placeholder="50000" value={form.salary} onChange={onChange} style={fieldStyle} />
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" style={{ ...primaryButton, boxShadow: '0 10px 30px rgba(76,111,255,0.35), 0 0 0 1px rgba(76,111,255,0.4)'}}>{isEditing ? 'Update' : 'Add'}</button>
              {isEditing && (
                <button type="button" onClick={cancelEdit} style={{ ...secondaryButton, boxShadow: '0 6px 20px rgba(0,0,0,0.35)'}}>Cancel</button>
              )}
            </div>
          </form>

          {error && <p style={{ color: '#ff6b6b', marginTop: 12 }}>{error}</p>}
        </section>

        <section style={{ marginTop: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto auto', gap: 12, alignItems: 'center', marginBottom: 8 }}>
            <h2 style={{ margin: 0, fontSize: 18, color: '#cdd8ff' }}>Employees</h2>
            <div style={{ justifySelf: 'end' }}>
              <button onClick={() => downloadCsv(filtered)} style={{ ...chipButton, boxShadow: '0 0 0 1px rgba(110,130,255,0.4)' }}>Export CSV</button>
            </div>
            <div style={{ justifySelf: 'end' }}>
              <button onClick={() => downloadExcel(filtered)} style={{ ...chipButton, boxShadow: '0 0 0 1px rgba(110,255,180,0.4)' }}>Export Excel</button>
            </div>
            <div style={{ fontSize: 12, color: '#9fb0ff', justifySelf: 'end' }}>{filtered.length} result{filtered.length === 1 ? '' : 's'}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: '#9fb0ff', fontSize: 12 }}>Rows per page</span>
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }} style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid #2a355b', background: '#0f1633', color: '#e6ecff' }}>
                {[5, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#9fb0ff' }}>Loading…</div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#9fb0ff' }}>No employees found.</div>
          ) : (
            <div style={{ overflowX: 'auto', border: '1px solid #1f2a4d', borderRadius: 14, boxShadow: '0 12px 50px rgba(0,0,40,0.5)' }}>
              <table cellPadding={12} style={{ borderCollapse: 'collapse', width: '100%', background: 'rgba(10,16,40,0.4)' }}>
                <thead style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid #1f2a4d' }}>
                  <tr>
                    <Th onClick={() => toggleSort('name')} label="Name" active={sortKey === 'name'} dir={sortDir} />
                    <Th onClick={() => toggleSort('email')} label="Email" active={sortKey === 'email'} dir={sortDir} />
                    <Th onClick={() => toggleSort('department')} label="Department" active={sortKey === 'department'} dir={sortDir} />
                    <Th onClick={() => toggleSort('salary')} align="right" label="Salary" active={sortKey === 'salary'} dir={sortDir} />
                    <th align="left" style={{ color: '#9fb0ff', fontWeight: 500 }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginate(filtered, page, pageSize).map((e, i) => (
                    <tr key={e.id} style={{ borderTop: '1px solid #1f2a4d', background: i % 2 ? 'rgba(255,255,255,0.015)' : 'transparent' }}>
                      <td style={{ whiteSpace: 'nowrap' }}>{e.firstName} {e.lastName}</td>
                      <td style={{ color: '#cdd8ff' }}>{e.email}</td>
                      <td>{e.department}</td>
                      <td align="right" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(e.salary)}</td>
                      <td>
                        <button onClick={() => startEdit(e)} style={{ ...chipButton, boxShadow: '0 0 0 1px rgba(42,53,91,0.6)', marginRight: 8 }}>Edit</button>
                        <button onClick={() => onDelete(e.id)} style={{ ...dangerButton, boxShadow: '0 0 0 1px rgba(91,42,42,0.6)'}}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={page} setPage={setPage} total={filtered.length} pageSize={pageSize} />
        </section>
      </div>

      {toast && (
        <div style={{ position: 'fixed', right: 16, bottom: 16, background: 'linear-gradient(180deg, rgba(31,199,140,0.95), rgba(31,199,140,0.75))', color: 'white', padding: '10px 14px', borderRadius: 12, boxShadow: '0 14px 36px rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.2)' }}>
          {toast}
        </div>
      )}
    </div>
  )
}

const fieldStyle: React.CSSProperties = {
  padding: '10px 12px',
  borderRadius: 8,
  border: '1px solid #2a355b',
  background: '#0f1633',
  color: '#e6ecff',
}

const primaryButton: React.CSSProperties = {
  padding: '10px 14px',
  borderRadius: 8,
  border: '1px solid rgba(59,89,255,0.6)',
  background: 'linear-gradient(180deg, #5b7cff, #3654ff)',
  color: 'white',
  cursor: 'pointer',
}

const secondaryButton: React.CSSProperties = {
  padding: '10px 14px',
  borderRadius: 8,
  border: '1px solid #2a355b',
  background: 'transparent',
  color: '#cdd8ff',
  cursor: 'pointer',
}

const chipButton: React.CSSProperties = {
  padding: '6px 10px',
  borderRadius: 20,
  border: '1px solid rgba(110,130,255,0.35)',
  background: 'linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.03))',
  color: '#e6ecff',
  cursor: 'pointer',
}

const dangerButton: React.CSSProperties = {
  padding: '6px 10px',
  borderRadius: 20,
  border: '1px solid rgba(255,90,90,0.5)',
  background: 'linear-gradient(180deg, rgba(255,90,90,0.3), rgba(255,90,90,0.14))',
  color: '#ffc7c7',
  cursor: 'pointer',
}

function Th(props: { label: string; onClick: () => void; align?: 'left' | 'right'; active: boolean; dir: 'asc' | 'desc' }) {
  const { label, onClick, align = 'left', active, dir } = props
  return (
    <th
      align={align}
      onClick={onClick}
      style={{ cursor: 'pointer', color: active ? '#ffffff' : '#9fb0ff', userSelect: 'none', fontWeight: 600 }}
      title="Click to sort"
    >
      {label} {active ? (dir === 'asc' ? '▲' : '▼') : ''}
    </th>
  )
}

function AnimatedBackground() {
  const gradient: React.CSSProperties = {
    position: 'absolute', inset: -200, zIndex: 0,
    background: 'conic-gradient(from 0deg, rgba(88,86,214,0.15), rgba(46,171,255,0.15), rgba(255,99,164,0.12), rgba(88,86,214,0.15))',
    filter: 'blur(80px)',
    animation: 'spin 30s linear infinite',
    pointerEvents: 'none'
  }
  const grid: React.CSSProperties = {
    position: 'absolute', inset: 0, zIndex: 0,
    backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
    backgroundSize: '60px 60px, 60px 60px',
    maskImage: 'radial-gradient(ellipse at center, black 40%, transparent 70%)',
    pointerEvents: 'none'
  }
  return (
    <div aria-hidden="true">
      <div style={gradient} />
      <div style={grid} />
      <style>{`@keyframes spin{to{transform:rotate(1turn)}}`}</style>
    </div>
  )
}

function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize
  return items.slice(start, start + pageSize)
}

function Pagination(props: { page: number; setPage: (p: number) => void; total: number; pageSize: number }) {
  const { page, setPage, total, pageSize } = props
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const canPrev = page > 1
  const canNext = page < totalPages
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'flex-end', marginTop: 12, color: '#9fb0ff' }}>
      <span style={{ fontSize: 12 }}>Page {page} of {totalPages}</span>
      <button onClick={() => canPrev && setPage(page - 1)} disabled={!canPrev} style={{ ...chipButton, opacity: canPrev ? 1 : 0.5 }}>Prev</button>
      <button onClick={() => canNext && setPage(page + 1)} disabled={!canNext} style={{ ...chipButton, opacity: canNext ? 1 : 0.5 }}>Next</button>
    </div>
  )
}

function toCsv(rows: Record<string, any>[]): string {
  if (rows.length === 0) return ''
  const headers = ['id','firstName','lastName','email','department','salary','createdAt','updatedAt']
  const esc = (v: any) => {
    const s = String(v ?? '')
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"'
    return s
  }
  const lines = [headers.join(',')]
  for (const r of rows) {
    lines.push(headers.map((h) => esc(r[h])).join(','))
  }
  return lines.join('\n')
}

function downloadCsv(employees: Employee[]) {
  const csv = toCsv(employees.map((e) => ({
    id: e.id,
    firstName: e.firstName,
    lastName: e.lastName,
    email: e.email,
    department: e.department,
    salary: Number(e.salary),
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  })))
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'employees.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function downloadExcel(employees: Employee[]) {
  // Prepare rows with JS Date objects for Excel date formatting
  const rows = employees.map((e) => ({
    id: e.id,
    firstName: e.firstName,
    lastName: e.lastName,
    email: e.email,
    department: e.department,
    salary: Number(e.salary),
    createdAt: new Date(e.createdAt),
    updatedAt: new Date(e.updatedAt),
  }))

  const worksheet = XLSX.utils.json_to_sheet(rows, { header: ['id','firstName','lastName','email','department','salary','createdAt','updatedAt'] })

  // Column widths (wch: approx characters)
  worksheet['!cols'] = [
    { wch: 36 }, // id
    { wch: 14 }, // firstName
    { wch: 14 }, // lastName
    { wch: 28 }, // email
    { wch: 16 }, // department
    { wch: 12 }, // salary
    { wch: 20 }, // createdAt
    { wch: 20 }, // updatedAt
  ]

  // Apply number/date formats
  const range = XLSX.utils.decode_range(worksheet['!ref']!)
  // Determine column indices
  const salaryCol = 5 // zero-based index: 0=id, 5=salary
  const createdCol = 6
  const updatedCol = 7
  for (let R = range.s.r + 1; R <= range.e.r; R++) { // skip header row
    // Salary as number with two decimals
    const sCell = worksheet[XLSX.utils.encode_cell({ r: R, c: salaryCol })]
    if (sCell) {
      sCell.t = 'n'
      // @ts-expect-error: z is allowed by SheetJS for cell format
      sCell.z = '#,##0.00'
    }
    // Dates
    const cCell = worksheet[XLSX.utils.encode_cell({ r: R, c: createdCol })]
    if (cCell) {
      cCell.t = 'd'
      // @ts-expect-error: z is allowed by SheetJS for cell format
      cCell.z = 'yyyy-mm-dd hh:mm'
    }
    const uCell = worksheet[XLSX.utils.encode_cell({ r: R, c: updatedCol })]
    if (uCell) {
      uCell.t = 'd'
      // @ts-expect-error: z is allowed by SheetJS for cell format
      uCell.z = 'yyyy-mm-dd hh:mm'
    }
  }

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Employees')
  const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  XLSX.writeFile(workbook, `employees-${ts}.xlsx`)
}



