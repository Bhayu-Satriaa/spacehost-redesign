import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, Circle } from 'lucide-react'
import { API_BASE_URL, apiFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { CodeTabs } from '../components/CodeTabs'
import { CopyBar } from '../components/CopyBar'

export function QuickStartPage() {
  const { isAuthenticated } = useAuth()
  const { tr } = useI18n()

  const keysQuery = useQuery({
    queryKey: ['keys', 'preview'],
    queryFn: () => apiFetch<{ keys?: unknown[]; data?: unknown[]; total?: number }>('/keys?limit=1'),
    enabled: isAuthenticated,
  })
  const logsQuery = useQuery({
    queryKey: ['usage-logs', 'check'],
    queryFn: () => apiFetch<{ logs?: unknown[]; data?: unknown[] }>('/usage/logs?limit=1'),
    enabled: isAuthenticated,
  })

  const hasKey = (keysQuery.data?.total ?? keysQuery.data?.keys?.length ?? keysQuery.data?.data?.length ?? 0) > 0
  const hasRequest = (logsQuery.data?.logs?.length ?? logsQuery.data?.data?.length ?? 0) > 0

  const checks = [
    {
      done: isAuthenticated,
      title: tr('01. Masuk ke akun SpaceHost', '01. Sign in to SpaceHost'),
      desc: tr('Buat akun gratis atau masuk dengan akun existing Anda.', 'Create a free account or sign in to an existing one.'),
      to: '/login',
      cta: tr('Masuk', 'Sign In'),
    },
    {
      done: hasKey,
      title: tr('02. Buat API key pertama', '02. Generate your first API key'),
      desc: tr('Kunci akses untuk aplikasi, SDK, atau coding agent Anda.', 'Scoped credential for your app, SDK, or coding agent.'),
      to: '/keys',
      cta: tr('Buka API Keys', 'Open API Keys'),
    },
    {
      done: hasRequest,
      title: tr('03. Kirim request pertama', '03. Send your first request'),
      desc: tr('Gunakan curl, OpenAI SDK, atau coba langsung di Playground.', 'Use curl, the OpenAI SDK, or try Playground.'),
      to: '/playground',
      cta: tr('Buka Playground', 'Open Playground'),
    },
  ]

  return (
    <div className="stack-xl">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">ONBOARDING // QUICKSTART</div>
          <h1 className="page-title">Quickstart</h1>
          <p className="page-desc">
            {tr(
              'Checklist 3 langkah untuk menghubungkan aplikasi Anda ke SpaceHost AI Gateway.',
              'Three-step checklist to connect your app to the SpaceHost AI Gateway.',
            )}
          </p>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">{tr('Status Setup', 'Setup Progress')}</div>
        <div>
          {checks.map((c, idx) => (
            <div
              key={c.title}
              className="row-between"
              style={{
                padding: '1rem 1.15rem',
                borderBottom: idx < checks.length - 1 ? '1px solid var(--border)' : 0,
              }}
            >
              <div className="row" style={{ gap: '0.75rem', alignItems: 'flex-start' }}>
                {c.done ? (
                  <CheckCircle2 size={18} style={{ color: 'var(--status-ok)', marginTop: 2 }} />
                ) : (
                  <Circle size={18} style={{ color: 'var(--text-faint)', marginTop: 2 }} />
                )}
                <div>
                  <div className="mono" style={{ fontSize: 'var(--fs-ui)', fontWeight: 600 }}>
                    {c.title}
                  </div>
                  <div className="muted" style={{ fontSize: 'var(--fs-meta)' }}>
                    {c.desc}
                  </div>
                </div>
              </div>
              {!c.done && (
                <Link to={c.to} className="btn btn-secondary btn-sm">
                  {c.cta}
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="stack-sm">
        <h2 style={{ fontSize: 'var(--fs-h2)' }}>{tr('Konfigurasi Endpoint', 'Endpoint Configuration')}</h2>
        <CopyBar prefix="BASE URL" value={API_BASE_URL} />
        <CopyBar prefix="MODELS  " value={`${API_BASE_URL}/models`} />
      </div>

      <CodeTabs
        title="first-call"
        tabs={[
          {
            id: 'curl',
            label: 'curl',
            code: `curl ${API_BASE_URL}/chat/completions \\
  -H "Authorization: Bearer $SPACEHOST_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "qwen3.8-flash",
    "messages": [{"role": "user", "content": "Hello SpaceHost!"}]
  }'`,
          },
          {
            id: 'js',
            label: 'TypeScript',
            code: `import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: "${API_BASE_URL}",
  apiKey: process.env.SPACEHOST_API_KEY,
});

const stream = await openai.chat.completions.create({
  model: "qwen3.8-flash",
  stream: true,
  messages: [{ role: "user", content: "Buatkan fungsi debounce singkat." }],
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}`,
          },
          {
            id: 'py',
            label: 'Python',
            code: `from openai import OpenAI
import os

client = OpenAI(
    base_url="${API_BASE_URL}",
    api_key=os.environ["SPACEHOST_API_KEY"],
)

resp = client.chat.completions.create(
    model="qwen3.8-flash",
    messages=[{"role": "user", "content": "Ringkas konsep REST vs GraphQL."}],
)
print(resp.choices[0].message.content)`,
          },
        ]}
      />
    </div>
  )
}
