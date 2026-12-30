package com.mmc.collection.modules.user.controller;

import com.mmc.collection.modules.user.dao.UserDAO;
import com.mmc.collection.modules.user.dao.UserFollowDAO;
import com.mmc.collection.modules.user.entity.UserDO;
import com.mmc.collection.modules.user.entity.UserFollowDO;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * 关注 / 取关。
 *
 * POST /api/user/{id}/follow  → { following: true/false, followerCount: n }
 *
 * followerId = 当前登录用户，followingId = 被关注的用户。
 */
@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
public class FollowController {

    private final UserFollowDAO userFollowDAO;
    private final UserDAO userDAO;

    @PostMapping("/{id}/follow")
    public ResponseEntity<?> toggleFollow(@PathVariable Long id) {
        Long currentUserId = currentUserIdOrNull();
        if (currentUserId == null) {
            return ResponseEntity.status(401).body(Map.of("message", "请先登录"));
        }
        if (currentUserId.equals(id)) {
            return ResponseEntity.badRequest().body(Map.of("message", "不能关注自己"));
        }
        if (!userDAO.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        boolean exists = userFollowDAO.existsByFollowerIdAndFollowingId(currentUserId, id);
        if (exists) {
            userFollowDAO.deleteByFollowerIdAndFollowingId(currentUserId, id);
        } else {
            UserFollowDO follow = new UserFollowDO();
            follow.setFollowerId(currentUserId);
            follow.setFollowingId(id);
            userFollowDAO.save(follow);
        }

        Map<String, Object> result = new HashMap<>();
        result.put("following", !exists);
        result.put("followerCount", userFollowDAO.countByFollowingId(id));
        return ResponseEntity.ok(result);
    }

    /** 从 SecurityContext 取当前用户的数据库 id；未登录返回 null */
    private Long currentUserIdOrNull() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication == null) {
                return null;
            }
            String uuid = authentication.getName();
            if (uuid == null || "anonymousUser".equals(uuid)) {
                return null;
            }
            return userDAO.findByUuid(uuid).map(UserDO::getId).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }
}
