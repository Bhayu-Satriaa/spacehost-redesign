import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, LifeBuoy, Plus } from 'lucide-react'
import { apiFetch, apiPost } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDateTime } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { useToast } from '../lib/toast'
import type { SupportMessage, SupportTicket } from '../lib/types'
import { EmptyState } from '../components/EmptyState'
import { Modal } from '../components/Modal'

export function SupportPage() {
  const { isAuthenticated } = useAuth()
  const { lang, tr } = useI18n()
  const toast = useToast()
  const qc = useQueryClient()
  const navigate = useNavigate()

  const [status, setStatus] = useState('open')
  const [modalOpen, setModalOpen] = useState(false)
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [category, setCategory] = useState('general')
  const [priority, setPriority] = useState('normal')

  const ticketsQuery = useQuery({
    queryKey: ['my-tickets', status],
    queryFn: () => apiFetch<{ items?: SupportTicket[]; tickets?: SupportTicket[]; data?: SupportTicket[] }>(`/support/tickets?status=${status}&limit=20&offset=0`),
    enabled: isAuthenticated,
  })

  const createTicket = useMutation({
    mutationFn: () =>
      apiPost<{ ticket: SupportTicket }>('/support/tickets', {
        subject: subject.trim(),
        message: message.trim(),
        category,
        priority,
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['my-tickets'] })
      setModalOpen(false)
      setSubject('')
      setMessage('')
      toast.ok(tr('Tiket dibuat', 'Ticket created'))
      if (res.ticket?.id) navigate(`/support/tickets/${res.ticket.id}`)
    },
    onError: (e) => toast.err(tr('Gagal membuat tiket', 'Failed to create ticket'), e instanceof Error ? e.message : ''),
  })

  const tickets = ticketsQuery.data?.items ?? ticketsQuery.data?.tickets ?? ticketsQuery.data?.data ?? []

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">HELP // SUPPORT</div>
          <h1 className="page-title">{tr('Bantuan & Tiket', 'Support & Tickets')}</h1>
          <p className="page-desc">
            {tr(
              'Kirim pertanyaan teknis, laporan billing, atau permintaan integrasi ke tim SpaceHost.',
              'Send technical questions, billing inquiries, or integration requests to the SpaceHost team.',
            )}
          </p>
        </div>
        {isAuthenticated && (
          <div className="page-actions">
            <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
              <Plus size={14} />
              <span>{tr('Tiket Baru', 'New Ticket')}</span>
            </button>
          </div>
        )}
      </div>

      {!isAuthenticated ? (
        <EmptyState
          icon={<LifeBuoy size={24} />}
          title={tr('Login untuk membuka tiket support', 'Sign in to open support tickets')}
          description={tr(
            'Untuk bantuan cepat, Anda juga dapat membaca dokumentasi API terlebih dahulu.',
            'Check the API Docs first, or sign in to message our support team directly.',
          )}
          action={
            <div className="row">
              <Link to="/docs" className="btn btn-secondary btn-sm">
                API Docs
              </Link>
              <Link to="/login?next=/support" className="btn btn-brand btn-sm">
                {tr('Masuk', 'Sign In')}
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <div className="chip-row">
            {(['open', 'closed', 'all'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`chip ${status === s ? 'active' : ''}`}
                onClick={() => setStatus(s)}
              >
                {s}
              </button>
            ))}
          </div>

          {tickets.length === 0 ? (
            <EmptyState
              icon={<LifeBuoy size={24} />}
              title={tr('Belum ada tiket', 'No tickets found')}
              description={tr('Klik "Tiket Baru" jika Anda membutuhkan bantuan.', 'Click "New Ticket" if you need assistance.')}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{tr('Subjek', 'Subject')}</th>
                    <th>{tr('Kategori', 'Category')}</th>
                    <th>{tr('Prioritas', 'Priority')}</th>
                    <th>Status</th>
                    <th className="num">{tr('Diperbarui', 'Updated')}</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <Link to={`/support/tickets/${t.id}`} className="text-link" style={{ fontWeight: 600 }}>
                          {t.subject}
                        </Link>
                      </td>
                      <td>
                        <span className="badge">{t.category}</span>
                      </td>
                      <td>
                        <span className={`badge ${t.priority === 'high' ? 'badge-warn' : ''}`}>{t.priority}</span>
                      </td>
                      <td>
                        <span className={`badge ${t.status === 'open' ? 'badge-ok' : ''}`}>{t.status}</span>
                      </td>
                      <td className="num muted">{formatDateTime(t.updated_at || t.created_at, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <Modal
        open={modalOpen}
        title={tr('Buat Tiket Support', 'Create Support Ticket')}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              {tr('Batal', 'Cancel')}
            </button>
            <button type="submit" form="new-ticket-form" className="btn btn-brand" disabled={createTicket.isPending}>
              {createTicket.isPending ? tr('Mengirim...', 'Sending...') : tr('Kirim Tiket', 'Submit Ticket')}
            </button>
          </>
        }
      >
        <form
          id="new-ticket-form"
          className="stack-md"
          onSubmit={(e: FormEvent) => {
            e.preventDefault()
            createTicket.mutate()
          }}
        >
          <div className="field">
            <label className="field-label" htmlFor="tk-subj">
              {tr('Subjek', 'Subject')}
            </label>
            <input id="tk-subj" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </div>
          <div className="grid-2">
            <div className="field">
              <label className="field-label" htmlFor="tk-cat">
                {tr('Kategori', 'Category')}
              </label>
              <select id="tk-cat" className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="general">General</option>
                <option value="billing">Billing</option>
                <option value="technical">Technical</option>
                <option value="account">Account</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="tk-pri">
                {tr('Prioritas', 'Priority')}
              </label>
              <select id="tk-pri" className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="tk-msg">
              {tr('Pesan', 'Message')}
            </label>
            <textarea id="tk-msg" className="textarea" value={message} onChange={(e) => setMessage(e.target.value)} required />
          </div>
        </form>
      </Modal>
    </div>
  )
}

export function SupportTicketDetailPage() {
  const { id } = useParams()
  const { lang, tr } = useI18n()
  const toast = useToast()
  const qc = useQueryClient()
  const [reply, setReply] = useState('')

  const detail = useQuery({
    queryKey: ['my-ticket', id],
    queryFn: () => apiFetch<{ ticket: SupportTicket; messages: SupportMessage[] }>(`/support/tickets/${id}`),
    enabled: Boolean(id),
  })

  const sendReply = useMutation({
    mutationFn: () => apiPost(`/support/tickets/${id}/messages`, { message: reply.trim() }),
    onSuccess: () => {
      setReply('')
      qc.invalidateQueries({ queryKey: ['my-ticket', id] })
      toast.ok(tr('Balasan terkirim', 'Reply sent'))
    },
    onError: (e) => toast.err(tr('Gagal mengirim', 'Failed to send'), e instanceof Error ? e.message : ''),
  })

  const closeTicket = useMutation({
    mutationFn: () => apiPost(`/support/tickets/${id}/close`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-ticket', id] })
      qc.invalidateQueries({ queryKey: ['my-tickets'] })
      toast.ok(tr('Tiket ditutup', 'Ticket closed'))
    },
  })

  const ticket = detail.data?.ticket
  const messages = detail.data?.messages ?? []

  return (
    <div className="stack-lg">
      <div className="row-between">
        <Link to="/support" className="btn btn-secondary btn-sm">
          <ArrowLeft size={13} />
          <span>{tr('Kembali', 'Back')}</span>
        </Link>
        {ticket && ticket.status !== 'closed' && (
          <button type="button" className="btn btn-danger btn-sm" onClick={() => closeTicket.mutate()}>
            {tr('Tutup Tiket', 'Close Ticket')}
          </button>
        )}
      </div>

      {ticket && (
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="page-eyebrow">TICKET #{ticket.id.slice(0, 8)}</div>
            <h1 className="page-title" style={{ fontSize: '1.4rem' }}>{ticket.subject}</h1>
          </div>
          <span className={`badge ${ticket.status === 'open' ? 'badge-ok' : ''}`}>{ticket.status}</span>
        </div>
      )}

      <div className="stack-md">
        {messages.map((m) => {
          const isStaff = m.sender_role === 'admin' || m.sender_role === 'staff'
          return (
            <div key={m.id} className={`ticket-msg ${isStaff ? 'ticket-msg--staff' : ''}`}>
              <div className="row-between mono" style={{ fontSize: 'var(--fs-2xs)', color: 'var(--text-weak)', marginBottom: '0.4rem' }}>
                <strong>{m.sender_name || (isStaff ? 'SpaceHost Support' : 'You')}</strong>
                <span>{formatDateTime(m.created_at, lang)}</span>
              </div>
              <div style={{ whiteSpace: 'pre-wrap', fontSize: 'var(--fs-ui)' }}>{m.message}</div>
            </div>
          )
        })}
      </div>

      {ticket && ticket.status !== 'closed' && (
        <form
          className="stack-sm"
          onSubmit={(e: FormEvent) => {
            e.preventDefault()
            if (reply.trim()) sendReply.mutate()
          }}
        >
          <textarea
            className="textarea"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={tr('Tulis balasan...', 'Write a reply...')}
            required
          />
          <div>
            <button type="submit" className="btn btn-brand" disabled={sendReply.isPending}>
              {tr('Kirim Balasan', 'Send Reply')}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
