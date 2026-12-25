import { API_BASE_URL } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { CodeTabs } from '../components/CodeTabs'
import { CopyBar } from '../components/CopyBar'

export function DocsPage() {
  const { tr } = useI18n()

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-eyebrow">REFERENCE // API DOCS</div>
          <h1 className="page-title">{tr('Dokumentasi API', 'API Documentation')}</h1>
          <p className="page-desc">
            {tr(
              'Referensi singkat endpoint kompatibel OpenAI dan Anthropic di gateway SpaceHost.',
              'Quick reference for OpenAI- and Anthropic-compatible endpoints on SpaceHost.',
            )}
          </p>
        </div>
      </div>

      <div className="docs-layout">
        <article className="docs-prose">
          <section id="auth" className="docs-section">
            <h2>[01] {tr('Autentikasi', 'Authentication')}</h2>
            <p>
              {tr(
                'Sertakan API key Anda pada header Authorization dengan format Bearer token di setiap request ke /v1/*.',
                'Send your API key in the Authorization header as a Bearer token on every request to /v1/*.',
              )}
            </p>
            <CopyBar prefix="HEADER" value="Authorization: Bearer sk-sh-YOUR_KEY" />
          </section>

          <section id="base-url" className="docs-section">
            <h2>[02] Base URL</h2>
            <p>
              {tr(
                'Arahkan client SDK OpenAI ke base URL di bawah ini tanpa menambahkan trailing slash.',
                'Point your OpenAI client SDK to the base URL below without a trailing slash.',
              )}
            </p>
            <CopyBar prefix="BASE  " value={API_BASE_URL} />
          </section>

          <section id="chat" className="docs-section">
            <h2>[03] POST /v1/chat/completions</h2>
            <p>
              {tr(
                'Mendukung respons biasa maupun streaming SSE (stream: true), reasoning_content, function calling, dan vision input.',
                'Supports standard and SSE streaming responses (stream: true), reasoning_content, tool calling, and vision inputs.',
              )}
            </p>
            <CodeTabs
              title="chat.completions"
              tabs={[
                {
                  id: 'curl',
                  label: 'curl',
                  code: `curl ${API_BASE_URL}/chat/completions \\
  -H "Authorization: Bearer $SPACEHOST_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "qwen3.8-flash",
    "stream": true,
    "messages": [
      { "role": "system", "content": "Jawab ringkas." },
      { "role": "user", "content": "Apa itu reverse proxy?" }
    ]
  }'`,
                },
                {
                  id: 'ts',
                  label: 'TypeScript',
                  code: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${API_BASE_URL}",
  apiKey: process.env.SPACEHOST_API_KEY,
});

const completion = await client.chat.completions.create({
  model: "deepseek-v3",
  messages: [{ role: "user", content: "Tulis regex email sederhana." }],
});`,
                },
                {
                  id: 'py',
                  label: 'Python',
                  code: `from openai import OpenAI
client = OpenAI(base_url="${API_BASE_URL}", api_key="sk-sh-...")
res = client.chat.completions.create(
    model="qwen3.8-max",
    messages=[{"role": "user", "content": "Halo!"}],
)`,
                },
              ]}
            />
          </section>

          <section id="models" className="docs-section">
            <h2>[04] GET /v1/models</h2>
            <p>
              {tr(
                'Endpoint publik yang mengembalikan daftar model aktif beserta context_length, kapabilitas, dan harga per token.',
                'Public endpoint returning active models with context_length, capabilities, and per-token pricing.',
              )}
            </p>
            <CopyBar prefix="GET   " value={`curl ${API_BASE_URL}/models`} />
          </section>

          <section id="errors" className="docs-section">
            <h2>[05] {tr('Kode Error', 'Error Codes')}</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>HTTP</th>
                    <th>{tr('Arti', 'Meaning')}</th>
                    <th>{tr('Solusi', 'Action')}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="mono">401</td>
                    <td>API key tidak valid / dicabut</td>
                    <td>Periksa header Bearer atau buat key baru</td>
                  </tr>
                  <tr>
                    <td className="mono">402</td>
                    <td>Saldo tidak mencukupi</td>
                    <td>Top up saldo di /billing atau cek limit key</td>
                  </tr>
                  <tr>
                    <td className="mono">429</td>
                    <td>Rate limit terlampaui</td>
                    <td>Tambahkan exponential backoff atau naikkan RPM</td>
                  </tr>
                  <tr>
                    <td className="mono">502</td>
                    <td>Upstream sementara sibuk</td>
                    <td>Coba ulang otomatis atau pindah model fallback</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </article>

        <nav className="docs-toc" aria-label={tr('Daftar isi', 'On this page')}>
          <div className="docs-toc-label">{tr('Di halaman ini', 'Contents')}</div>
          <a href="#auth">[01] {tr('Autentikasi', 'Authentication')}</a>
          <a href="#base-url">[02] Base URL</a>
          <a href="#chat">[03] Chat Completions</a>
          <a href="#models">[04] List Models</a>
          <a href="#errors">[05] {tr('Kode Error', 'Error Codes')}</a>
        </nav>
      </div>
    </div>
  )
}
