import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Send, Square, Trash2 } from 'lucide-react'
import { fetchPublicModels, streamPlaygroundChat } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatNano } from '../lib/format'
import { useI18n } from '../lib/i18n'

interface ChatMsg {
  id: string
  role: 'user' | 'assistant'
  content: string
  reasoning?: string
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number; cost_nano?: number }
}

export function PlaygroundPage() {
  const { isAuthenticated } = useAuth()
  const { tr } = useI18n()
  const [params] = useSearchParams()

  const modelsQuery = useQuery({
    queryKey: ['public-models'],
    queryFn: fetchPublicModels,
    staleTime: 300_000,
  })
  const models = modelsQuery.data ?? []

  const [model, setModel] = useState(params.get('model') || 'qwen3.8-flash')
  const [systemPrompt, setSystemPrompt] = useState('Kamu adalah asisten AI yang ringkas, akurat, dan membantu.')
  const [temperature, setTemperature] = useState(0.7)
  const [maxTokens, setMaxTokens] = useState(1024)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const requested = params.get('model')
    if (requested) setModel(requested)
  }, [params])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  const send = async () => {
    const prompt = input.trim()
    if (!prompt || streaming) return
    setError(null)
    setInput('')

    const userMsg: ChatMsg = { id: `u-${Date.now()}`, role: 'user', content: prompt }
    const assistantId = `a-${Date.now()}`
    const assistantMsg: ChatMsg = { id: assistantId, role: 'assistant', content: '', reasoning: '' }

    setMessages((prev) => [...prev, userMsg, assistantMsg])
    setStreaming(true)

    const ctrl = new AbortController()
    abortRef.current = ctrl

    try {
      const apiMessages = [
        ...(systemPrompt.trim() ? [{ role: 'system' as const, content: systemPrompt.trim() }] : []),
        ...[...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
      ]
      await streamPlaygroundChat(
        {
          model,
          messages: apiMessages,
          temperature,
          max_tokens: maxTokens,
        },
        ctrl.signal,
        {
          onDelta: (chunk) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + chunk } : m)),
            )
          },
          onReasoning: (r) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, reasoning: (m.reasoning ?? '') + r } : m)),
            )
          },
          onUsage: (u) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, usage: u } : m)),
            )
          },
        },
      )
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        const msg = err instanceof Error ? err.message : tr('Gagal memanggil Playground.', 'Playground request failed.')
        setError(msg)
        setMessages((prev) => prev.filter((m) => !(m.id === assistantId && !m.content && !m.reasoning)))
      }
    } finally {
      setStreaming(false)
      abortRef.current = null
    }
  }

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">TERMINAL // PLAYGROUND</div>
          <h1 className="page-title">Playground</h1>
          <p className="page-desc">
            {tr(
              'Uji respons streaming, reasoning content, dan pemakaian token langsung di browser.',
              'Test streamed responses, reasoning traces, and live token usage right in the browser.',
            )}
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setMessages([])
              setError(null)
            }}
            disabled={messages.length === 0 || streaming}
          >
            <Trash2 size={13} />
            <span>{tr('Bersihkan', 'Clear')}</span>
          </button>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="alert alert-warn row-between">
          <span>
            {tr(
              'Endpoint /api/playground/chat/completions memerlukan sesi login aktif.',
              'The /api/playground/chat/completions endpoint requires an active signed-in session.',
            )}
          </span>
          <Link to={`/login?next=${encodeURIComponent('/playground')}`} className="btn btn-brand btn-sm">
            {tr('Masuk', 'Sign In')}
          </Link>
        </div>
      )}

      {error && <div className="alert alert-err">{error}</div>}

      <div className="pg-layout">
        {/* Fixed-dark streaming terminal */}
        <div className="pg-terminal">
          <div className="console-band-head">
            <div className="row" style={{ gap: '0.5rem' }}>
              <span className="status-dot status-dot--brand" />
              <span style={{ color: 'var(--console-accent)' }}>{model}</span>
            </div>
            <span>{streaming ? tr('STREAMING...', 'STREAMING...') : tr('READY', 'READY')}</span>
          </div>

          <div className="pg-messages">
            {messages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '28rem', color: 'var(--console-text-muted)' }}>
                <div className="mono" style={{ fontSize: 'var(--fs-micro)', color: 'var(--console-accent)', marginBottom: '0.5rem' }}>
                  $ spacehost chat --model {model}
                </div>
                <p style={{ fontSize: 'var(--fs-meta)' }}>
                  {tr(
                    'Ketik prompt di bawah untuk memulai percakapan streaming. Gunakan Ctrl/Cmd + Enter untuk kirim.',
                    'Type a prompt below to start streaming. Press Ctrl/Cmd + Enter to send.',
                  )}
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`pg-msg ${m.role === 'user' ? 'pg-msg--user' : ''}`}>
                  <div className="pg-msg-role">
                    <strong>{m.role === 'user' ? 'USER' : model.toUpperCase()}</strong>
                    {m.usage && (
                      <span>
                        {m.usage.prompt_tokens ?? 0} in / {m.usage.completion_tokens ?? 0} out
                        {m.usage.cost_nano ? ` · ${formatNano(m.usage.cost_nano, 'usd')}` : ''}
                      </span>
                    )}
                  </div>
                  {m.reasoning && <div className="pg-msg-reasoning">{m.reasoning}</div>}
                  <div className="pg-msg-content">{m.content || (streaming ? '▌' : '')}</div>
                </div>
              ))
            )}
            <div ref={endRef} />
          </div>

          <div className="pg-composer">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault()
                  void send()
                }
              }}
              placeholder={tr('Tulis prompt Anda... (Ctrl+Enter untuk kirim)', 'Write your prompt... (Ctrl+Enter to send)')}
            />
            {streaming ? (
              <button
                type="button"
                className="btn btn-danger-solid"
                onClick={() => abortRef.current?.abort()}
                style={{ height: '2.8rem' }}
              >
                <Square size={14} />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-brand"
                onClick={() => void send()}
                disabled={!input.trim()}
                style={{ height: '2.8rem' }}
              >
                <Send size={14} />
                <span>{tr('Kirim', 'Send')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Right parameter panel */}
        <div className="panel">
          <div className="panel-head">{tr('Parameter', 'Parameters')}</div>
          <div className="panel-body stack-md">
            <div className="field">
              <label className="field-label" htmlFor="pg-model">
                Model
              </label>
              <select
                id="pg-model"
                className="select input-mono"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                {models.length > 0 ? (
                  models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id}
                    </option>
                  ))
                ) : (
                  <option value={model}>{model}</option>
                )}
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="pg-sys">
                System Prompt
              </label>
              <textarea
                id="pg-sys"
                className="textarea"
                style={{ minHeight: '5.5rem', fontSize: 'var(--fs-micro)' }}
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="pg-temp">
                <span>Temperature</span>
                <span className="tnum">{temperature.toFixed(1)}</span>
              </label>
              <input
                id="pg-temp"
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--brand)' }}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="pg-max">
                Max Tokens
              </label>
              <input
                id="pg-max"
                type="number"
                min="1"
                max="32768"
                className="input input-mono"
                value={maxTokens}
                onChange={(e) => setMaxTokens(Math.max(1, Number(e.target.value) || 256))}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
