package com.mmc.collection.modules.chat.service;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 极简的按 IP 限流：滑动窗口内超过上限就拒绝。
 *
 * 为什么需要：/api/chat 是公开接口，Key 在服务端，
 * 如果不限流，任何人都能拿你的站点当免费 AI 接口刷。
 *
 * 注意：这是单机内存实现。多实例部署时需要换成 Redis 计数。
 */
@Component
public class ChatRateLimiter {

    private static final int MAX_REQUESTS = 10;          // 窗口内允许的次数
    private static final long WINDOW_MILLIS = 60_000L;   // 窗口长度：1 分钟

    private final Map<String, Deque<Long>> hits = new ConcurrentHashMap<>();

    public boolean tryAcquire(String key) {
        long now = System.currentTimeMillis();
        Deque<Long> queue = hits.computeIfAbsent(key, k -> new ArrayDeque<>());

        synchronized (queue) {
            while (!queue.isEmpty() && now - queue.peekFirst() > WINDOW_MILLIS) {
                queue.pollFirst();
            }
            if (queue.size() >= MAX_REQUESTS) {
                return false;
            }
            queue.addLast(now);
            return true;
        }
    }
}
