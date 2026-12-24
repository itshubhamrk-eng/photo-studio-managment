package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.WorkflowNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WorkflowNoteRepository extends JpaRepository<WorkflowNote, Long> {

    List<WorkflowNote> findByWorkflowStatusIdOrderByIdDesc(Long workflowStatusId);
}
