export interface IntegrationDef {
  id: string
  name: string
  category: 'CLI Agent' | 'IDE & Editor' | 'Automation & UI'
  tagline: string
  popular?: boolean
  protocol?: 'OpenAI API' | 'Anthropic API' | 'Both'
  image?: string
  monoCode: string
  configFile?: string
  docsUrl?: string
  snippet: string
  steps: string[]
}

export const INTEGRATIONS: IntegrationDef[] = [
  {
    id: 'opencode',
    name: 'OpenCode',
    category: 'CLI Agent',
    tagline: 'Coding agent terminal open-source dengan multi-session & MCP.',
    popular: true,
    protocol: 'OpenAI API',
    image: '/images/opencode.svg',
    monoCode: 'OC',
    configFile: '~/.config/opencode/opencode.json',
    docsUrl: 'https://opencode.ai/docs',
    snippet: `{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "spacehost": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "SpaceHost",
      "options": {
        "baseURL": "https://ai.spacehost.co.id/v1",
        "apiKey": "{env:SPACEHOST_API_KEY}"
      },
      "models": {
        "deepseek-v3": { "name": "DeepSeek V3" },
        "qwen3.8-max": { "name": "Qwen 3.8 Max" }
      }
    }
  }
}`,
    steps: [
      'Simpan API key ke env: export SPACEHOST_API_KEY="sk-sh-..."',
      'Tambahkan konfigurasi provider SpaceHost di opencode.json.',
      'Jalankan opencode dan pilih model dari provider SpaceHost.',
    ],
  },
  {
    id: 'claude-code',
    name: 'Claude Code',
    category: 'CLI Agent',
    tagline: 'Agent CLI resmi Anthropic untuk refactor & eksekusi di terminal.',
    popular: true,
    protocol: 'Anthropic API',
    image: '/images/claude-code.svg',
    monoCode: 'CC',
    configFile: 'Shell environment',
    snippet: `export ANTHROPIC_BASE_URL="https://ai.spacehost.co.id"
export ANTHROPIC_AUTH_TOKEN="sk-sh-YOUR_KEY"
claude`,
    steps: [
      'Install Claude Code melalui npm atau binary resmi.',
      'Arahkan ANTHROPIC_BASE_URL ke https://ai.spacehost.co.id.',
      'Jalankan claude di folder project Anda.',
    ],
  },
  {
    id: 'codex',
    name: 'Codex CLI',
    category: 'CLI Agent',
    tagline: 'CLI coding agent ringan berbasis protokol OpenAI.',
    popular: true,
    protocol: 'OpenAI API',
    image: '/images/codex.svg',
    monoCode: 'CX',
    configFile: '~/.codex/config.toml',
    snippet: `model_provider = "spacehost"
model = "gpt-4.1"

[model_providers.spacehost]
name = "SpaceHost"
base_url = "https://ai.spacehost.co.id/v1"
env_key = "SPACEHOST_API_KEY"`,
    steps: [
      'Set SPACEHOST_API_KEY di environment shell Anda.',
      'Tambahkan blok provider spacehost di ~/.codex/config.toml.',
      'Jalankan codex untuk mulai sesi coding.',
    ],
  },
  {
    id: 'aider',
    name: 'Aider',
    category: 'CLI Agent',
    tagline: 'AI pair programmer berbasis Git langsung di terminal.',
    popular: true,
    protocol: 'OpenAI API',
    image: '/images/aider.png',
    monoCode: 'AI',
    configFile: 'Shell environment',
    snippet: `export OPENAI_API_BASE="https://ai.spacehost.co.id/v1"
export OPENAI_API_KEY="sk-sh-YOUR_KEY"
aider --model openai/deepseek-v3`,
    steps: [
      'Install Aider: pip install aider-install && aider-install.',
      'Set OPENAI_API_BASE dan OPENAI_API_KEY ke SpaceHost.',
      'Panggil model dengan prefix openai/<model-id>.',
    ],
  },
  {
    id: 'hermes',
    name: 'Hermes Agent',
    category: 'CLI Agent',
    tagline: 'Agent otonom multi-tool',
    image: '/images/hermes.png',
    monoCode: 'HM',
    configFile: '~/.hermes/config.yaml',
    snippet: `model:
  provider: custom
  base_url: https://ai.spacehost.co.id/v1
  api_key: sk-sh-YOUR_KEY
  default: qwen3.8-flash`,
    steps: [
      'Buka wizard konfigurasi Hermes atau edit ~/.hermes/config.yaml.',
      'Pilih custom OpenAI-compatible endpoint.',
      'Masukkan Base URL dan API key SpaceHost.',
    ],
  },
  {
    id: 'continue',
    name: 'Continue',
    category: 'IDE & Editor',
    tagline: 'Ekstensi coding assistant open-source untuk VS Code & JetBrains.',
    popular: true,
    protocol: 'OpenAI API',
    image: '/images/continue.png',
    monoCode: 'CT',
    configFile: '~/.continue/config.yaml',
    snippet: `models:
  - name: SpaceHost Model
    provider: openai
    model: qwen3.8-max
    apiBase: https://ai.spacehost.co.id/v1
    apiKey: sk-sh-YOUR_KEY`,
    steps: [
      'Install ekstensi Continue di VS Code atau JetBrains.',
      'Tambahkan blok model di ~/.continue/config.yaml.',
      'Reload editor lalu pilih "SpaceHost Model".',
    ],
  },
  {
    id: 'cursor',
    name: 'Cursor',
    category: 'IDE & Editor',
    tagline: 'Editor kode AI-native dengan override OpenAI Base URL.',
    popular: true,
    protocol: 'OpenAI API',
    image: '/images/cursor.svg',
    monoCode: 'CU',
    configFile: 'Settings → Models',
    snippet: `Base URL: https://ai.spacehost.co.id/v1
API Key : sk-sh-YOUR_KEY
Override OpenAI Base URL: ON`,
    steps: [
      'Buka Settings → Models di Cursor.',
      'Masukkan API key SpaceHost di field OpenAI API Key.',
      'Aktifkan Override OpenAI Base URL ke https://ai.spacehost.co.id/v1.',
    ],
  },
  {
    id: 'zed',
    name: 'Zed',
    category: 'IDE & Editor',
    tagline: 'Editor ultra-cepat Rust',
    protocol: 'OpenAI API',
    image: '/images/zed.svg',
    monoCode: 'ZD',
    configFile: '~/.config/zed/settings.json',
    snippet: `{
  "language_models": {
    "openai_compatible": {
      "SpaceHost": {
        "api_url": "https://ai.spacehost.co.id/v1",
        "available_models": [
          { "name": "qwen3.8-max", "max_tokens": 128000 }
        ]
      }
    }
  }
}`,
    steps: [
      'Tambahkan block openai_compatible pada settings.json Zed.',
      'Buka Assistant Settings lalu tempel API key SpaceHost.',
      'Pilih model SpaceHost di panel chat Zed.',
    ],
  },
  {
    id: 't3code',
    name: 'T3 Code',
    category: 'IDE & Editor',
    tagline: 'Workspace coding kolaboratif',
    protocol: 'Anthropic API',
    image: '/images/t3code.png',
    monoCode: 'T3',
    snippet: `BASE_URL=https://ai.spacehost.co.id/v1
API_KEY=sk-sh-YOUR_KEY`,
    steps: ['Pilih provider OpenAI-compatible.', 'Isi Base URL dan API key SpaceHost.'],
  },
  {
    id: 'openmausbot',
    name: 'OpenMausBot',
    category: 'Automation & UI',
    tagline: 'Asisten bot otomatis',
    image: '/images/openmausbot.png',
    monoCode: 'OM',
    snippet: `OPENAI_BASE_URL=https://ai.spacehost.co.id/v1
OPENAI_API_KEY=sk-sh-YOUR_KEY`,
    steps: ['Atur env provider OpenAI ke endpoint SpaceHost.', 'Simpan dan restart bot.'],
  },
  {
    id: 'seira',
    name: 'Seira',
    category: 'Automation & UI',
    tagline: 'Platform asisten & workflow AI',
    image: '/images/seira.png',
    monoCode: 'SR',
    snippet: `Endpoint: https://ai.spacehost.co.id/v1
API Key : sk-sh-YOUR_KEY`,
    steps: ['Buka menu Provider di Seira.', 'Tambahkan Custom OpenAI dengan kredensial SpaceHost.'],
  },
  {
    id: 'openwebui',
    name: 'Open WebUI',
    category: 'Automation & UI',
    tagline: 'Antarmuka chat self-hosted',
    protocol: 'OpenAI API',
    image: '/images/openwebui.svg',
    monoCode: 'OW',
    snippet: `OPENAI_API_BASE_URLS=https://ai.spacehost.co.id/v1
OPENAI_API_KEYS=sk-sh-YOUR_KEY`,
    steps: ['Buka Admin → Connections → OpenAI API.', 'Isi URL dan API key SpaceHost lalu simpan.'],
  },
  {
    id: 'n8n',
    name: 'n8n',
    category: 'Automation & UI',
    tagline: 'Otomasi workflow node-based',
    protocol: 'OpenAI API',
    image: '/images/n8n.svg',
    monoCode: 'N8',
    snippet: `Credential: OpenAI API
Base URL  : https://ai.spacehost.co.id/v1
API Key   : sk-sh-YOUR_KEY`,
    steps: ['Buat credential OpenAI baru di n8n.', 'Ubah Base URL ke https://ai.spacehost.co.id/v1.'],
  },
  {
    id: 'openclaw',
    name: 'OpenClaw',
    category: 'CLI Agent',
    tagline: 'Agent CLI modular',
    protocol: 'OpenAI API',
    image: '/images/openclaw.svg',
    monoCode: 'OL',
    snippet: `SPACEHOST_BASE_URL=https://ai.spacehost.co.id/v1
SPACEHOST_API_KEY=sk-sh-YOUR_KEY`,
    steps: ['Konfigurasi provider OpenAI-compatible ke SpaceHost.'],
  },
  {
    id: 'openbot',
    name: 'OpenBot',
    category: 'Automation & UI',
    tagline: 'Bot chat multi-channel',
    protocol: 'OpenAI API',
    image: '/images/openbot.png',
    monoCode: 'OB',
    snippet: `API_BASE=https://ai.spacehost.co.id/v1
API_KEY=sk-sh-YOUR_KEY`,
    steps: ['Masukkan Base URL dan API key pada konfigurasi LLM OpenBot.'],
  },
]
