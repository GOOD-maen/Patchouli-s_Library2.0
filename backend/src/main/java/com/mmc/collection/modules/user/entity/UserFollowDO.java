package com.mmc.collection.modules.user.entity;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 关注关系：followerId 关注了 followingId。
 * 唯一约束保证同一对关系不会出现两条。
 */
@Data
@Entity
@Table(
        name = "user_follow",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_user_follow",
                columnNames = {"follower_id", "following_id"}
        )
)
public class UserFollowDO {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 关注者 */
    @Column(name = "follower_id", nullable = false)
    private Long followerId;

    /** 被关注者 */
    @Column(name = "following_id", nullable = false)
    private Long followingId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
