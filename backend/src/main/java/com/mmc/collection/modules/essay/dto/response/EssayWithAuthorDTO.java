package com.mmc.collection.modules.essay.dto.response;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class EssayWithAuthorDTO {
    private String id;
    private String title;
    private String content;
    private String summary;
    private String coverUrl;
    private String category;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Integer views;
    private Integer likes;
    /** 当前登录用户是否已点赞；未登录或未点赞为 false */
    private Boolean liked;
    /** 当前登录用户是否已收藏；未登录或未收藏为 false */
    private Boolean collected;
    /** 当前登录用户是否已关注该文章的作者 */
    private Boolean authorFollowed;
    /** 该文章的评论总数（列表页展示用） */
    private Long commentCount;
    private String status;
    private AuthorInfo author;

    @Data
    public static class AuthorInfo {
        private Long id;
        private String username;
        private String avatar;
        // 如果需要背景图等可扩展
    }
}