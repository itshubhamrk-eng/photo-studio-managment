package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.LeadFollowUp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LeadFollowUpRepository extends JpaRepository<LeadFollowUp, Long> {
    List<LeadFollowUp> findByLeadIdOrderByCreatedAtAsc(Long leadId);
    long countByLeadId(Long leadId);
}
