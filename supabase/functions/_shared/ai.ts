export interface AiConfig {
  apiKey: string;
  apiBaseUrl: string;
  model: string;
  extraBody: Record<string, unknown>;
}

export interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiCompletionRequest {
  messages: AiMessage[];
  temperature?: number;
  response_format?: {
    type: 'json_object';
  };
}

function parseExtraBody(raw?: string): Record<string, unknown> {
  const trimmed = raw?.trim();
  if (!trimmed) return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('AI_EXTRA_BODY is not valid JSON');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('AI_EXTRA_BODY must be a JSON object');
  }

  return parsed as Record<string, unknown>;
}

/**
 * Build the provider-specific parameters merged into every request body.
 *
 * AI_THINKING is a convenience switch for hybrid reasoning models that expose
 * a `thinking.type` field (MiMo V2.5, GLM-4.x). Providers that use a different
 * field, such as Qwen's `enable_thinking`, can be configured with AI_EXTRA_BODY.
 * AI_EXTRA_BODY wins when both define the same key.
 */
function buildExtraBody(): Record<string, unknown> {
  const extraBody = parseExtraBody(Deno.env.get('AI_EXTRA_BODY'));

  const thinking = Deno.env.get('AI_THINKING')?.trim().toLowerCase();
  if (!thinking) return extraBody;

  if (thinking !== 'enabled' && thinking !== 'disabled') {
    throw new Error('AI_THINKING must be "enabled" or "disabled"');
  }

  return { thinking: { type: thinking }, ...extraBody };
}

/**
 * Read provider settings from Supabase Edge Function secrets.
 *
 * DEEPSEEK_API_KEY remains supported as a backwards-compatible fallback so
 * existing deployments keep working until AI_API_KEY is configured.
 */
export function getAiConfig(): AiConfig {
  const apiKey = Deno.env.get('AI_API_KEY')?.trim() || Deno.env.get('DEEPSEEK_API_KEY')?.trim();
  if (!apiKey) {
    throw new Error('AI_API_KEY is not configured');
  }

  const apiBaseUrl = (Deno.env.get('AI_API_BASE_URL')?.trim() || 'https://api.deepseek.com')
    .replace(/\/+$/, '');
  const model = Deno.env.get('AI_MODEL')?.trim() || 'deepseek-v4-flash';
  const extraBody = buildExtraBody();

  return { apiKey, apiBaseUrl, model, extraBody };
}

export function createAiCompletion(config: AiConfig, request: AiCompletionRequest) {
  const endpoint = config.apiBaseUrl.endsWith('/chat/completions')
    ? config.apiBaseUrl
    : `${config.apiBaseUrl}/chat/completions`;

  return fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      ...request,
      ...config.extraBody,
    }),
  });
}
