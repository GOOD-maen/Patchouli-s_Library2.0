package com.mmc.collection.modules.essay.dao.association;

import com.mmc.collection.modules.essay.entity.association.UserEssayCollectDO;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface UserEssayCollectDAO extends JpaRepository<UserEssayCollectDO, Long> {

    boolean existsByUserIdAndEssayId(Long userId, String essayId);

    void deleteByUserIdAndEssayId(Long userId, String essayId);

    /** 批量查询当前用户收藏了列表里的哪些文章（用于列表页，避免 N+1） */
    List<UserEssayCollectDO> findByUserIdAndEssayIdIn(Long userId, Collection<String> essayIds);

    /** 某篇文章被收藏的总次数 */
    long countByEssayId(String essayId);
}
