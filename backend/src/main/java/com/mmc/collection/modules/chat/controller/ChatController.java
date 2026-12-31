package com.mmc.collection.modules.chat.controller;

import com.mmc.collection.modules.chat.service.ChatRateLimiter;
import com.mmc.collection.modules.chat.service.ChatService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * AI 对话代理。
 *
 * POST /api/chat
 * Body: { "messages": [{ "role": "user", "content": "..." }],
 *         "temperature": 0.7, "maxTokens": 1024, "model": "deepseek-chat" }
 * 返回: { "success": true, "reply": "..." }
 *
 * 前端不再持有 API Key。
 */
@RestController
@RequestMapping("/api/chat")
@RequiredArgsConstructor
public class ChatController {

    /** 最多带多少条历史，避免请求体无限膨胀 */
    private static final int MAX_HISTORY = 20;
    /** 单条消息最大长度 */
    private static final int MAX_CONTENT_LENGTH = 4000;

    private final ChatService chatService;
    private final ChatRateLimiter rateLimiter;

    @PostMapping
    public ResponseEntity<Map<String, Object>> chat(@RequestBody Map<String, Object> body,
                                                    HttpServletRequest request) {
        String ip = resolveClientIp(request);

        if (!rateLimiter.tryAcquire(ip)) {
            return ResponseEntity.status(429)
                    .body(Map.of("success", false, "message", "请求太频繁了，歇一会儿再试"));
        }

        // 注意括号：! 的优先级高于 instanceof，必须把 instanceof 整体括起来
        if (!(body.get("messages") instanceof List<?> rawMessages) || rawMessages.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", "messages 不能为空"));
        }

        List<Map<String, String>> messages = sanitize(rawMessages);
        if (messages.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("success", false, "message", "没有有效的对话内容"));
        }

        Double temperature = toDouble(body.get("temperature"));
        Integer maxTokens = toInt(body.get("maxTokens"));
        String model = body.get("model") == null ? null : String.valueOf(body.get("model"));

        try {
            String reply = chatService.chat(messages, temperature, maxTokens, model);
            return ResponseEntity.ok(Map.of("success", true, "reply", reply));
        } catch (IllegalStateException e) {
            // 配置缺失 / 上游异常，都属于“服务暂不可用”
            return ResponseEntity.status(503)
                    .body(Map.of("success", false, "message", e.getMessage()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError()
                    .body(Map.of("success", false, "message", "AI 服务暂时不可用，请稍后再试"));
        }
    }

    /** 只保留最近的若干条、合法角色、非空且不超长的消息 */
    private List<Map<String, String>> sanitize(List<?> rawMessages) {
        List<Map<String, String>> result = new ArrayList<>();
        int from = Math.max(0, rawMessages.size() - MAX_HISTORY);

        for (int i = from; i < rawMessages.size(); i++) {
            if (!(rawMessages.get(i) instanceof Map<?, ?> item)) {
                continue;
            }
            String role = item.get("role") == null ? "" : String.valueOf(item.get("role"));
            String content = item.get("content") == null ? "" : String.valueOf(item.get("content"));

            if (!"user".equals(role) && !"assistant".equals(role) && !"system".equals(role)) {
                continue;
            }
            if (content.isBlank()) {
                continue;
            }
            if (content.length() > MAX_CONTENT_LENGTH) {
                content = content.substring(0, MAX_CONTENT_LENGTH);
            }
            result.add(Map.of("role", role, "content", content));
        }
        return result;
    }

    /**
     * 经过 Nginx 反向代理后，getRemoteAddr() 是 127.0.0.1，真实 IP 在 X-Forwarded-For 里。
     *
     * Nginx 的 $proxy_add_x_forwarded_for 会把真实对端 IP 追加到客户端自带的链的末尾，
     * 所以最左边可以伪造；单层 Nginx 应取最后一个非空值。
     */
    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            String[] parts = forwarded.split(",");
            for (int i = parts.length - 1; i >= 0; i--) {
                String candidate = parts[i].trim();
                if (!candidate.isEmpty()) {
                    return candidate;
                }
            }
        }
        return request.getRemoteAddr();
    }

    private Double toDouble(Object value) {
        if (value instanceof Number number) {
            return number.doubleValue();
        }
        return null;
    }

    private Integer toInt(Object value) {
        if (value instanceof Number number) {
            return number.intValue();
        }
        return null;
    }
}
