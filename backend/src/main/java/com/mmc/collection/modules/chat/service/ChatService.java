package com.mmc.collection.modules.chat.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * 调用 DeepSeek 的对话接口。
 *
 * 为什么放在服务端：
 *   如果把 API Key 放在前端，任何打开 F12 的人都能拿到并盗用；
 *   放在服务端后，Key 只存在于服务器配置里，前端完全接触不到。
 */
@Service
public class ChatService {

    @Value("${deepseek.api-key:}")
    private String apiKey;

    @Value("${deepseek.base-url:https://api.deepseek.com}")
    private String baseUrl;

    @Value("${deepseek.model:deepseek-chat}")
    private String defaultModel;

    private final ObjectMapper mapper = new ObjectMapper();

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    /**
     * @param messages    已裁剪和校验过的消息列表（role / content）
     * @param temperature 0~2，为空时用 0.7
     * @param maxTokens   1~4096，为空时用 1024
     * @param model       为空时用配置里的默认模型
     */
    public String chat(List<Map<String, String>> messages,
                       Double temperature,
                       Integer maxTokens,
                       String model) throws Exception {

        if (!isConfigured()) {
            throw new IllegalStateException("服务端未配置 DeepSeek API Key");
        }

        Map<String, Object> payload = Map.of(
                "model", (model == null || model.isBlank()) ? defaultModel : model,
                "messages", messages,
                "temperature", temperature == null ? 0.7 : Math.max(0.0, Math.min(2.0, temperature)),
                "max_tokens", maxTokens == null ? 1024 : Math.max(1, Math.min(4096, maxTokens)),
                "stream", false
        );

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + "/chat/completions"))
                .timeout(Duration.ofSeconds(60))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(
                        mapper.writeValueAsString(payload), StandardCharsets.UTF_8))
                .build();

        HttpResponse<String> response =
                httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));

        if (response.statusCode() != 200) {
            // 不把上游返回的原始内容直接透给前端，避免泄露账户信息
            throw new IllegalStateException("AI 服务返回异常(" + response.statusCode() + ")");
        }

        JsonNode root = mapper.readTree(response.body());
        JsonNode content = root.path("choices").path(0).path("message").path("content");
        String reply = content.asText("");

        if (reply.isBlank()) {
            throw new IllegalStateException("AI 返回内容为空");
        }
        return reply;
    }
}
