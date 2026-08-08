package com.studio.photomgmt.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "orders", indexes = {
    @Index(name = "idx_orders_client_id",  columnList = "client_id"),
    @Index(name = "idx_orders_event_date", columnList = "event_date"),
    @Index(name = "idx_orders_status",     columnList = "status"),
    @Index(name = "idx_orders_studio",     columnList = "studio_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String orderNumber;

    /** Tenant FK */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "studio_id", nullable = false)
    private Studio studio;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "client_id", nullable = false)
    private Client client;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EventType eventType;

    @Column(nullable = false)
    private LocalDate eventDate;

    @Column(length = 255)
    private String location;

    @Column(length = 100)
    private String venue;

    @Column(length = 100)
    private String packageName;

    @Column(precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(precision = 12, scale = 2)
    private BigDecimal advanceAmount;

    @Column(precision = 12, scale = 2)
    private BigDecimal pendingAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private OrderStatus status = OrderStatus.INQUIRY;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @ManyToMany
    @JoinTable(name = "order_photographers",
        joinColumns = @JoinColumn(name = "order_id"),
        inverseJoinColumns = @JoinColumn(name = "user_id"))
    private List<User> photographers;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Payment> payments;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Expense> expenses;

    @OneToOne(mappedBy = "order", cascade = CascadeType.ALL)
    private WorkflowStatus workflowStatus;

    @OneToOne(mappedBy = "order", cascade = CascadeType.ALL)
    private Album album;

    @CreationTimestamp
    @Column(updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Column(length = 50)
    private String createdBy;

    @Column(length = 100)
    private String driveFolderId;

    @Column(length = 500)
    private String driveFolderLink;

    private LocalDateTime drivePushedAt;

    public enum EventType {
        WEDDING, ENGAGEMENT, PRE_WEDDING, BIRTHDAY, MATERNITY, CORPORATE, PORTRAIT, OTHER
    }

    public enum OrderStatus {
        INQUIRY, CONFIRMED, SHOOT_COMPLETED, SELECTION_PENDING,
        EDITING, ALBUM_DESIGNING, PRINTING, DELIVERED, CANCELLED
    }
}
