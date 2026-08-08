package com.studio.photomgmt.repository;

import com.studio.photomgmt.entity.TicketAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TicketAttachmentRepository extends JpaRepository<TicketAttachment, Long> {

    List<TicketAttachment> findByTicketId(Long ticketId);
    List<TicketAttachment> findByReplyId(Long replyId);
}
