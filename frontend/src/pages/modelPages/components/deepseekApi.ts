import type { ApiConfig, Message } from '../modelPage';
import { BASE_URL } from '../../../utils/request';

/**
 * 调用自己后端的 /api/chat，由服务端带 Key 去请求 DeepSeek。
 *
 * 为什么不直接调 DeepSeek：
 *   前端直连意味着 API Key 会出现在浏览器里（Network / localStorage 都能看到），
 *   任何人都能拿走盗用。放到服务端后，前端永远接触不到 Key。
 */
export async function callDeepSeek(
  config: ApiConfig,
  messages: Message[]
): Promise<string> {
  const apiMessages = messages.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  const response = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: apiMessages,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      model: config.model,
    }),
  });

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    // 非 JSON 响应（例如网关错误页），下面统一按失败处理
  }

  if (!response.ok || !data?.success) {
    const message =
      data?.message ||
      (response.status === 429 ? '请求太频繁了，歇一会儿再试' : `AI 请求失败 (${response.status})`);
    throw new Error(message);
  }

  const reply = data?.reply;
  if (!reply) {
    throw new Error('AI 返回内容为空');
  }
  return reply;
}
