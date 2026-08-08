package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.SubscriptionPlanEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SubscriptionPlanRepository extends JpaRepository<SubscriptionPlanEntity, Long> {

    List<SubscriptionPlanEntity> findByActiveStatusTrueOrderBySortOrderAsc();

    Optional<SubscriptionPlanEntity> findByPlanKey(String planKey);

    boolean existsByPlanKey(String planKey);
}
