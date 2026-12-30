package com.mmc.collection.modules.user.dao;

import com.mmc.collection.modules.user.entity.UserFollowDO;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UserFollowDAO extends JpaRepository<UserFollowDO, Long> {

    boolean existsByFollowerIdAndFollowingId(Long followerId, Long followingId);

    void deleteByFollowerIdAndFollowingId(Long followerId, Long followingId);

    /** 某人关注了多少人 */
    long countByFollowerId(Long followerId);

    /** 某人被多少人关注 */
    long countByFollowingId(Long followingId);

    /** 某人关注的所有人 —— 用于列表页批量判断作者是否已关注 */
    List<UserFollowDO> findByFollowerId(Long followerId);
}
