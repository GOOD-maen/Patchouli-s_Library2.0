package com.mmc.collection.modules.essay.entity.association;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * 用户收藏文章的关系表。
 * 与 user_essay_like 结构基本一致，但多一个唯一约束：
 * 同一个人对同一篇文章只能有一条收藏记录。
 */
@Data
@Entity
@Table(
        name = "user_essay_collect",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_user_essay_collect",
                columnNames = {"user_id", "essay_id"}
        )
)
public class UserEssayCollectDO {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "essay_id", nullable = false, length = 20)
    private String essayId;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;
}
