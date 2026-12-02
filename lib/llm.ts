import type { ProviderId } from "./types";

export const PROVIDER_ORDER: ProviderId[] = ["qwen", "deepseek"];

export interface ProviderConfig {
  id: ProviderId;
  label: string;
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
}

const DEFAULT_BASE: Record<ProviderId, string> = {
  qwen: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  deepseek: "https://api.deepseek.com/v1",
};

const LABEL: Record<ProviderId, string> = {
  qwen: "Qwen（阿里云百炼）",
  deepseek: "DeepSeek",
};

function envOf(id: ProviderId, suffix: string): string {
  return process.env[`${id.toUpperCase()}_${suffix}`]?.trim() ?? "";
}

export function providerConfig(id: ProviderId): ProviderConfig {
  return {
    id,
    label: LABEL[id],
    baseUrl: (envOf(id, "BASE_URL") || DEFAULT_BASE[id]).replace(/\/+$/, ""),
    apiKey: envOf(id, "API_KEY"),
    timeoutMs: Number(process.env.LLM_TIMEOUT_MS || 25000),
  };
}

export interface LlmInfo {
  configured: boolean;
  mode: "live" | "simulated";
  note: string;
}

export function llmInfo(): LlmInfo {
  const ready = PROVIDER_ORDER.filter((id) => providerConfig(id).apiKey);
  if (!ready.length) {
    return {
      configured: false,
      mode: "simulated",
      note: "没配 QWEN_API_KEY / DEEPSEEK_API_KEY，正在使用内置人格模拟器。填好 .env.local 后自动切到真实模型。",
    };
  }
  const missing = PROVIDER_ORDER.filter((id) => !providerConfig(id).apiKey);
  return {
    configured: true,
    mode: "live",
    note: missing.length
      ? `已连接：${ready.map((id) => LABEL[id]).join("、")}；未配置：${missing.join("、")}（对应角色会走模拟器）`
      : `已连接：${ready.map((id) => LABEL[id]).join("、")}`,
  };
}

interface ChatRequest {
  provider: ProviderId;
  model: string;
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
}

/**
 * 走该供应商 OpenAI 兼容的 /chat/completions。任何失败都返回 null，
 * 由调用方回退到模拟器，保证小屋永远在线。
 */
export async function complete(req: ChatRequest): Promise<string | null> {
  const cfg = providerConfig(req.provider);
  if (!cfg.apiKey) return null;

  const url = `${cfg.baseUrl}/chat/completions`;
  const payload: Record<string, unknown> = {
    model: req.model,
    temperature: req.temperature ?? 0.9,
    max_tokens: req.maxTokens ?? 400,
    messages: [
      { role: "system", content: req.system },
      { role: "user", content: req.user },
    ],
  };

  // Qwen 的 flash 系列默认开思考：闲聊一句也要上千 reasoning token、十几秒，
  // 小屋这种场景不需要。想开回来就设 QWEN_ENABLE_THINKING=true。
  if (req.provider === "qwen" && process.env.QWEN_ENABLE_THINKING !== "true") {
    payload.enable_thinking = false;
  }

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(cfg.timeoutMs),
    });
    if (!res.ok) {
      console.error(
        `[nookling] ${cfg.label} 响应异常`,
        res.status,
        (await res.text()).slice(0, 300),
      );
      return null;
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content;
    return text && text.trim() ? text.trim() : null;
  } catch (err) {
    console.error(`[nookling] ${cfg.label} 调用失败`, err);
    return null;
  }
}

/** 从模型输出里捞出第一个 JSON 对象，容忍 ```json 包裹和前后废话 */
export async function completeJson<T>(req: ChatRequest): Promise<T | null> {
  const text = await complete({
    ...req,
    system: `${req.system}\n\n只输出一个 JSON 对象，不要任何解释、不要 markdown 代码块。`,
  });
  if (!text) return null;
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}
