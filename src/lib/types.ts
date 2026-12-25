export interface Branding {
  site_name: string
  site_title: string
  site_description: string
  login_subtitle?: string
  site_url: string
  icon_url: string | null
  timezone: string
  default_language: string
  privacy_url?: string
  terms_url?: string
}

export interface AuthMethods {
  email_password: boolean
  google: boolean
  registration: boolean
  turnstile_site_key: string | null
}

export interface User {
  id: string
  email: string
  name: string | null
  role?: string
  balance_nano?: number
  credit_balance_nano?: number
  email_verified?: boolean
  mfa_enabled?: boolean
  created_at?: string
}

export interface Announcement {
  id: string
  severity: 'info' | 'warning' | 'critical' | string
  title: string
  body: string
  dismissible?: boolean
}

export interface PublicModel {
  id: string
  name?: string
  slug?: string
  owned_by?: string
  provider?: string
  mode?: string
  description?: string
  context_length?: number
  supports_vision?: boolean
  supports_reasoning?: boolean
  zdr?: boolean
  is_free?: boolean
  pricing?: {
    prompt?: string | number
    completion?: string | number
    input_cache_read?: string | number
    input_cache_write?: string | number
  }
  prompt_price_nano?: number
  completion_price_nano?: number
  discount_percent?: number
  limits?: {
    max_parallel_requests?: number | null
    requests_per_minute?: number | null
    tokens_per_minute?: number | null
  }
}

export interface ApiKey {
  id: string
  name: string
  prefix?: string
  key_prefix?: string
  masked_key?: string
  last4?: string
  credit_limit_nano?: number | null
  used_nano?: number
  budget_period?: string | null
  allowed_models?: string[] | null
  allowed_ips?: string[]
  rpm_limit?: number | null
  max_parallel?: number | null
  redact_secrets?: boolean
  expires_at?: string | null
  last_used_at?: string | null
  created_at?: string
  revoked?: boolean
  revoked_at?: string | null
}

export interface BillingMethod {
  fee_fixed: number
  fee_percent: number
  method: string
  min_charge: number
  name: string
  pay_currency: string
  provider: string
}

export interface BillingConfig {
  country?: string | null
  currency: 'usd' | 'idr' | string
  enabled: boolean
  epoch?: number
  idr_per_usd: number
  min_topup_idr: number
  max_topup_idr: number
  min_topup_usd: number
  max_topup_usd: number
  pay_currency?: string
  payment_method?: string
  provider?: string
  methods: BillingMethod[]
}

export interface TopupOrder {
  id?: string
  order_id: string
  invoice_id?: string
  amount_nano?: number
  amount_idr?: number
  pay_amount?: number
  pay_currency?: string
  payment_method?: string
  payment_code?: string
  payment_link_url?: string
  status: string
  created_at: string
  expires_at?: string
}

export interface BillingTransaction {
  id: string
  type: string
  amount_nano: number
  description?: string
  reference?: string
  created_at: string
}

export interface PackageItem {
  id: string
  name: string
  description?: string
  price_nano?: number
  price_idr?: number
  token_amount?: number
  period?: string
  days?: number
  model_slugs?: string[]
  models?: string[]
  max_per_user?: number | null
  can_buy?: boolean
  owned?: boolean
  active?: boolean
}

export interface FreeTokenAllocation {
  id: string
  name: string
  description?: string
  period: string
  token_amount: number
  tokens_used: number
  topup_needed_nano?: number
  model_slugs?: string[]
  resets_at?: string
}

export interface UsageLog {
  id: string
  model?: string
  model_slug?: string
  provider?: string
  key_name?: string
  api_key_name?: string
  source?: string
  prompt_tokens?: number
  cached_tokens?: number
  completion_tokens?: number
  total_tokens?: number
  cost_nano?: number
  latency_ms?: number
  ttft_ms?: number
  tps?: number
  status?: number | string
  status_code?: number
  epoch?: number
  created_at: string
  client_ip?: string
  user_agent?: string
  cost_breakdown?: Record<string, unknown>
  request_params?: Record<string, unknown>
  failover?: unknown
  upstream_error?: unknown
}

export interface UsageSummary {
  idr_per_usd?: number
  totals?: {
    requests?: number
    prompt_tokens?: number
    cached_tokens?: number
    completion_tokens?: number
    total_tokens?: number
    cost_nano?: number
  }
  series?: Array<{
    date: string
    requests?: number
    tokens?: number
    cost_nano?: number
  }>
  by_model?: Array<{
    model: string
    requests?: number
    tokens?: number
    cost_nano?: number
  }>
}

export interface SupportTicket {
  id: string
  subject: string
  category: string
  priority: string
  status: string
  created_at: string
  updated_at?: string
}

export interface SupportMessage {
  id: string
  sender_role?: string
  sender_name?: string
  message: string
  created_at: string
}

export interface AffiliateInfo {
  code?: string
  referral_url?: string
  commission_percent?: number
  referrals_count?: number
  total_earned_nano?: number
  pending_nano?: number
  referrals?: Array<{
    id: string
    email?: string
    name?: string
    created_at: string
    earned_nano?: number
  }>
}
