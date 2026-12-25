import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Terminal } from 'lucide-react'
import { API_BASE_URL, fetchPublicModels } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { CodeTabs } from '../components/CodeTabs'
import { CopyBar } from '../components/CopyBar'
import { INTEGRATIONS } from '../data/integrations'

const CODE_EXAMPLES = [
  {
    id: 'curl',
    label: 'curl',
    code: `curl ${API_BASE_URL}/chat/completions \\
  -H "Authorization: Bearer sk-sh-YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "qwen3.8-flash",
    "messages": [
      { "role": "user", "content": "Jelaskan async/await secara singkat." }
    ]
  }'`,
  },
  {
    id: 'node',
    label: 'Node.js',
    code: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${API_BASE_URL}",
  apiKey: process.env.SPACEHOST_API_KEY,
});

const res = await client.chat.completions.create({
  model: "deepseek-v3",
  messages: [{ role: "user", content: "Halo dari SpaceHost!" }],
});

console.log(res.choices[0].message.content);`,
  },
  {
    id: 'python',
    label: 'Python',
    code: `from openai import OpenAI
import os

client = OpenAI(
    base_url="${API_BASE_URL}",
    api_key=os.environ["SPACEHOST_API_KEY"],
)

res = client.chat.completions.create(
    model="qwen3.8-max",
    messages=[{"role": "user", "content": "Halo dari SpaceHost!"}],
)

print(res.choices[0].message.content)`,
  },
  {
    id: 'opencode',
    label: 'opencode.json',
    code: `{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "spacehost": {
      "npm": "@ai-sdk/openai-compatible",
      "options": {
        "baseURL": "${API_BASE_URL}",
        "apiKey": "{env:SPACEHOST_API_KEY}"
      },
      "models": {
        "qwen3.8-max": { "name": "Qwen 3.8 Max" }
      }
    }
  }
}`,
  },
]

export function LandingPage() {
  const { isAuthenticated } = useAuth()
  const { tr } = useI18n()

  const modelsQuery = useQuery({
    queryKey: ['public-models'],
    queryFn: fetchPublicModels,
    staleTime: 300_000,
  })

  const models = modelsQuery.data ?? []

  const providers = useMemo(() => {
    const map = new Map<string, number>()
    for (const m of models) {
      const key = (m.owned_by || m.provider || 'other').toLowerCase()
      map.set(key, (map.get(key) ?? 0) + 1)
    }
    if (map.size === 0) {
      return [
        ['openai', 14],
        ['gemini', 8],
        ['anthropic', 4],
        ['deepseek', 4],
        ['alibaba', 3],
        ['xai', 1],
      ] as Array<[string, number]>
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [models])

  const freeCount = useMemo(
    () =>
      models.filter(
        (m) =>
          m.is_free ||
          (m.pricing && Number(m.pricing.prompt ?? 0) === 0 && Number(m.pricing.completion ?? 0) === 0),
      ).length,
    [models],
  )

  const featuredTools = INTEGRATIONS.slice(0, 8)

  return (
    <div style={{ padding: '0 clamp(1.25rem, 3vw, 2.75rem) 4rem' }}>
      {/* Hero */}
      <section className="hero">
        <div className="hero-eyebrow">
          <span className="status-dot status-dot--brand" />
          <span>{tr('GATEWAY API AI // INDONESIA', 'AI API GATEWAY // INDONESIA')}</span>
        </div>

        <h1 className="hero-title">
          {tr('Satu API key untuk ', 'One API key for ')}
          <span className="accent">{models.length ? `${models.length}+` : '50+'}</span>
          {tr(' model AI produksi.', ' production AI models.')}
        </h1>

        <p className="hero-copy">
          {tr(
            'Akses GPT, Claude, Gemini, DeepSeek, dan Qwen melalui satu endpoint yang kompatibel OpenAI. Bayar per token dengan QRIS, pantau penggunaan real-time, tanpa lock-in.',
            'Access GPT, Claude, Gemini, DeepSeek, and Qwen through a single OpenAI-compatible endpoint. Pay per token with QRIS, track usage in real time, zero lock-in.',
          )}
        </p>

        <div className="hero-actions">
          <Link to={isAuthenticated ? '/overview' : '/register'} className="btn btn-primary btn-lg">
            <span>{isAuthenticated ? tr('Buka Console', 'Open Console') : tr('Mulai Gratis', 'Start Free')}</span>
            <ArrowRight size={15} />
          </Link>
          <Link to="/models" className="btn btn-secondary btn-lg">
            {tr('Jelajahi Model & Harga', 'Browse Models & Pricing')}
          </Link>
        </div>

        <div className="hero-endpoint">
          <CopyBar prefix="BASE" value={API_BASE_URL} label="Salin Base URL" />
        </div>

        <div className="hero-stats-grid">
          <div className="hero-stat">
            <strong>{models.length || '55+'}</strong>
            <span>{tr('Model aktif', 'Active models')}</span>
          </div>
          <div className="hero-stat">
            <strong>{providers.length || '11'}</strong>
            <span>{tr('Provider upstream', 'Upstream providers')}</span>
          </div>
          <div className="hero-stat">
            <strong>{freeCount > 0 ? freeCount : 'QRIS'}</strong>
            <span>{freeCount > 0 ? tr('Model gratis tersedia', 'Free models available') : tr('Pembayaran lokal', 'Local payment')}</span>
          </div>
        </div>
      </section>

      {/* Provider Wall */}
      <section className="editorial-block">
        <div>
          <h2 className="editorial-label">{tr('Provider didukung', 'Supported providers')}</h2>
          <p className="editorial-sub">
            {tr(
              'Katalog tersinkron langsung dari gateway ai.spacehost.co.id.',
              'Catalog synced directly from the live ai.spacehost.co.id gateway.',
            )}
          </p>
        </div>
        <div className="logo-wall">
          {providers.map(([name, count]) => (
            <Link key={name} to={`/models?provider=${encodeURIComponent(name)}`} className="logo-tile">
              <span className="logo-tile-name">{name}</span>
              <span className="logo-tile-count">
                {count} {tr('model', count === 1 ? 'model' : 'models')}
              </span>
            </Link>
          ))}
          <Link to="/models" className="logo-tile dither-grid">
            <span className="logo-tile-name" style={{ color: 'var(--brand)', opacity: 1 }}>
              {tr('lihat semua →', 'view all →')}
            </span>
            <span className="logo-tile-count">{models.length || '55+'} {tr('model live', 'live models')}</span>
          </Link>
        </div>
      </section>

      {/* Editorial Features */}
      <section className="editorial-block">
        <div>
          <h2 className="editorial-label">{tr('Apa itu SpaceHost?', 'What is SpaceHost?')}</h2>
          <p className="editorial-sub">
            {tr(
              'Dirancang untuk developer Indonesia yang butuh routing AI cepat, transparan, dan mudah diintegrasikan.',
              'Built for Indonesian developers who need fast, transparent, drop-in AI routing.',
            )}
          </p>
        </div>
        <div className="feature-grid">
          {[
            {
              idx: '01',
              t: tr('Kompatibel OpenAI SDK', 'OpenAI SDK Compatible'),
              d: tr(
                'Cukup ubah base_url dan api_key di kode Python, TypeScript, Go, atau curl yang sudah ada.',
                'Simply swap base_url and api_key in your existing Python, TypeScript, Go, or curl code.',
              ),
            },
            {
              idx: '02',
              t: tr('Satu Key, Kontrol Granular', 'One Key, Granular Control'),
              d: tr(
                'Batasi model yang diizinkan, limit budget per periode, whitelist IP, RPM, dan kedaluwarsa per API key.',
                'Restrict allowed models, budget caps per period, IP allowlists, RPM, and expiry per API key.',
              ),
            },
            {
              idx: '03',
              t: tr('Harga Transparan per Token', 'Transparent Token Pricing'),
              d: tr(
                'Pantau biaya prompt, completion, dan cache token dalam USD maupun Rupiah secara real-time.',
                'Track prompt, completion, and cached token spend in USD or IDR in real time.',
              ),
            },
            {
              idx: '04',
              t: tr('Top Up Lokal via QRIS', 'Local Top-Up via QRIS'),
              d: tr(
                'Tidak perlu kartu kredit internasional. Isi saldo cepat mulai Rp10.000 dengan konfirmasi otomatis.',
                'No international credit card needed. Top up starting from Rp10,000 with automatic settlement.',
              ),
            },
            {
              idx: '05',
              t: tr('Reasoning & Vision Siap', 'Reasoning & Vision Ready'),
              d: tr(
                'Streaming SSE penuh untuk reasoning_content, multimodal vision, dan endpoint Zero Data Retention.',
                'Full SSE streaming for reasoning_content, multimodal vision, and Zero Data Retention endpoints.',
              ),
            },
            {
              idx: '06',
              t: tr('Teruji untuk Coding Agent', 'Built for Coding Agents'),
              d: tr(
                'Preset konfigurasi siap pakai untuk OpenCode, Claude Code, Codex CLI, Aider, Cursor, Continue, dan Zed.',
                'Ready-made configs for OpenCode, Claude Code, Codex CLI, Aider, Cursor, Continue, and Zed.',
              ),
            },
          ].map((f) => (
            <div key={f.idx} className="feature-item">
              <h3>
                <span className="idx">[{f.idx}]</span>
                <span>{f.t}</span>
              </h3>
              <p>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Get Started */}
      <section className="editorial-block">
        <div>
          <h2 className="editorial-label">{tr('Mulai cepat', 'Get started')}</h2>
          <p className="editorial-sub">
            {tr('Dari akun baru ke respons pertama dalam hitungan menit.', 'From zero to first streamed token in minutes.')}
          </p>
        </div>
        <div className="stack-lg">
          <div className="step-list">
            <div className="step-card">
              <span className="step-num">STEP 01</span>
              <h3>{tr('Buat akun', 'Create account')}</h3>
              <p>{tr('Daftar dengan email Anda dan cek kuota token gratis yang tersedia.', 'Register with your email and claim any available free token quota.')}</p>
            </div>
            <div className="step-card">
              <span className="step-num">STEP 02</span>
              <h3>{tr('Buat API key', 'Generate API key')}</h3>
              <p>{tr('Atur nama key, limit budget, dan daftar model yang boleh diakses.', 'Set a key name, budget limit, and optional model allowlist.')}</p>
            </div>
            <div className="step-card">
              <span className="step-num">STEP 03</span>
              <h3>{tr('Arahkan endpoint', 'Point your SDK')}</h3>
              <p>{tr('Gunakan base URL ai.spacehost.co.id/v1 di aplikasi atau agent CLI Anda.', 'Use ai.spacehost.co.id/v1 as the base URL in your app or CLI agent.')}</p>
            </div>
          </div>

          <CodeTabs title="quickstart" tabs={CODE_EXAMPLES} />
        </div>
      </section>

      {/* Integrations */}
      <section className="editorial-block">
        <div>
          <h2 className="editorial-label">{tr('Gunakan tool favorit', 'Bring your own tools')}</h2>
          <p className="editorial-sub">
            {tr(
              '15 panduan integrasi siap salin untuk CLI agent, IDE, dan automasi.',
              '15 copy-paste integration guides for CLI agents, IDEs, and workflows.',
            )}
          </p>
          <div style={{ marginTop: '0.9rem' }}>
            <Link to="/integrations" className="text-link mono" style={{ fontSize: 'var(--fs-micro)' }}>
              {tr('Lihat semua 15 integrasi →', 'View all 15 integrations →')}
            </Link>
          </div>
        </div>
        <div className="tool-grid">
          {featuredTools.map((tool) => (
            <Link key={tool.id} to={`/integrations#${tool.id}`} className="tool-card">
              {tool.image ? (
                <img src={tool.image} alt={tool.name} className="tool-logo" />
              ) : (
                <span className="tool-mono-icon">{tool.monoCode}</span>
              )}
              <div className="tool-meta">
                <strong>{tool.name}</strong>
                <span>{tool.tagline}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Fixed-Dark Console CTA Band */}
      <section className="editorial-block" style={{ paddingBottom: '1.5rem' }}>
        <div className="editorial-label">{tr('Console', 'Console')}</div>
        <div className="landing-console">
          <div>
            <div
              className="mono"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: 'var(--fs-2xs)',
                color: 'var(--console-accent)',
                letterSpacing: '0.08em',
                marginBottom: '0.75rem',
              }}
            >
              <Terminal size={13} />
              <span>SPACEHOST CONSOLE // V2</span>
            </div>
            <h2>{tr('Semua kebutuhan API AI dalam satu workspace teknis.', 'Everything you need to ship with AI in one console.')}</h2>
            <p>
              {tr(
                'Uji prompt streaming di Playground, kelola API key berbatas budget, pantau log request, dan top up saldo dengan cepat.',
                'Test streamed prompts in Playground, manage scoped API keys, inspect request logs, and top up credits effortlessly.',
              )}
            </p>
            <div className="row" style={{ marginTop: '1.4rem' }}>
              <Link to={isAuthenticated ? '/playground' : '/register'} className="btn btn-brand">
                <span>{isAuthenticated ? tr('Buka Playground', 'Open Playground') : tr('Buat Akun Gratis', 'Create Free Account')}</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                to="/login"
                className="btn"
                style={{
                  borderColor: 'var(--console-border-strong)',
                  color: 'var(--console-text)',
                  background: 'var(--console-elevated)',
                }}
              >
                {tr('Masuk', 'Sign In')}
              </Link>
            </div>
          </div>
          <div className="dither-grid" style={{ padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--console-border)' }}>
            <div className="console-band" style={{ borderColor: 'var(--console-border-strong)' }}>
              <div className="console-band-head">
                <span style={{ color: 'var(--console-accent)' }}>GET /v1/models</span>
                <span style={{ color: '#54d483' }}>200 OK</span>
              </div>
              <pre className="console-pre" style={{ fontSize: '0.68rem', padding: '0.85rem 0.9rem' }}>
{`{
  "object": "list",
  "active_models": ${models.length || 55},
  "providers": ${providers.length || 11},
  "base_url": "ai.spacehost.co.id/v1",
  "compatible": ["openai", "anthropic"],
  "billing": "pay-per-token"
}`}
              </pre>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
