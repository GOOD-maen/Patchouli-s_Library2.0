package com.mmc.collection.modules.essay.dao.association;

import com.mmc.collection.modules.essay.entity.association.UserEssayLikeDO;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserEssayLikeDAO extends JpaRepository<UserEssayLikeDO, Long> {
    Optional<UserEssayLikeDO> findByUserIdAndEssayId(Long userId, String essayId);
    boolean existsByUserIdAndEssayId(Long userId, String essayId);
    void deleteByUserIdAndEssayId(Long userId, String essayId);

    /** 批量查询"当前用户对这批文章点过哪些赞"，用于列表页，避免逐条查询（N+1） */
    List<UserEssayLikeDO> findByUserIdAndEssayIdIn(Long userId, Collection<String> essayIds);
}