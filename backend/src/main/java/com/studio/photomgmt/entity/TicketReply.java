package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "ticket_replies", indexes = {
    @Index(name = "idx_reply_ticket_id", columnList = "ticket_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TicketReply {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ticket_id", nullable = false)
    private SupportTicket ticket;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "replied_by_id", nullable = false)
    private User repliedBy;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    /** Internal notes visible only to system admins */
    @Builder.Default
    private boolean internal = false;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;
}
