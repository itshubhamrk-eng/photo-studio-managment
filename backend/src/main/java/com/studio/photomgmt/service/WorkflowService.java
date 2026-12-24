package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.WorkflowDto;
import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.WorkflowStatusRepository;
import com.studio.photomgmt.repository.WorkflowNoteRepository;
import com.studio.photomgmt.security.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class WorkflowService {

    private final WorkflowStatusRepository workflowStatusRepository;
    private final WorkflowNoteRepository   workflowNoteRepository;
    private final TenantContext            tenant;

    @Transactional(readOnly = true)
    public WorkflowDto.Response getByOrder(Long orderId) {
        WorkflowStatus ws = fetchAndEnforce(orderId);
        return toResponse(ws);
    }

    public WorkflowDto.Response advanceStage(Long orderId, WorkflowDto.UpdateStageRequest request) {
        WorkflowStatus ws = fetchAndEnforce(orderId);

        WorkflowStatus.WorkflowStage newStage     = request.getStage();
        WorkflowStatus.WorkflowStage currentStage = ws.getCurrentStage();

        if (newStage == null) throw new BusinessException("Workflow stage is required");
        if (newStage.getStep() != currentStage.getStep() + 1) {
            throw new BusinessException("Cannot skip workflow stages. Current: "
                + currentStage.getLabel() + ", Requested: " + newStage.getLabel());
        }

        ws.setCurrentStage(newStage);
        LocalDateTime now = LocalDateTime.now();
        switch (newStage) {
            case SHOOT_COMPLETED        -> ws.setShootCompletedAt(now);
            case PHOTOS_COPIED          -> ws.setPhotosCopiedAt(now);
            case UPLOADED_FOR_SELECTION -> ws.setUploadedForSelectionAt(now);
            case CLIENT_SELECTED_PHOTOS -> ws.setClientSelectedAt(now);
            case SENT_FOR_EDITING       -> ws.setSentForEditingAt(now);
            case EDITING_COMPLETED      -> ws.setEditingCompletedAt(now);
            case ALBUM_DESIGNING        -> ws.setAlbumDesigningAt(now);
            case PRINTING               -> ws.setPrintingAt(now);
            case DELIVERED              -> ws.setDeliveredAt(now);
            default -> {}
        }

        if (request.getNote() != null && !request.getNote().isBlank()) {
            WorkflowNote note = WorkflowNote.builder()
                .workflowStatus(ws)
                .stage(newStage)
                .note(request.getNote())
                .createdBy(tenant.currentUsername())
                .build();
            workflowNoteRepository.save(note);
        }

        return toResponse(workflowStatusRepository.save(ws));
    }

    /** Fetches workflow by orderId and enforces studio ownership. */
    private WorkflowStatus fetchAndEnforce(Long orderId) {
        WorkflowStatus ws = workflowStatusRepository.findByOrderId(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Workflow for order", orderId));
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            if (studioId != null && !studioId.equals(ws.getOrder().getStudio().getId())) {
                throw new SecurityException("Access denied to workflow from another studio");
            }
        }
        return ws;
    }

    private WorkflowDto.Response toResponse(WorkflowStatus ws) {
        WorkflowDto.Response r = new WorkflowDto.Response();
        r.setId(ws.getId());
        r.setOrderId(ws.getOrder().getId());
        r.setOrderNumber(ws.getOrder().getOrderNumber());
        r.setCurrentStage(ws.getCurrentStage());
        r.setCurrentStep(ws.getCurrentStage().getStep());
        r.setCurrentStageLabel(ws.getCurrentStage().getLabel());
        r.setShootCompletedAt(ws.getShootCompletedAt());
        r.setPhotosCopiedAt(ws.getPhotosCopiedAt());
        r.setUploadedForSelectionAt(ws.getUploadedForSelectionAt());
        r.setClientSelectedAt(ws.getClientSelectedAt());
        r.setSentForEditingAt(ws.getSentForEditingAt());
        r.setEditingCompletedAt(ws.getEditingCompletedAt());
        r.setAlbumDesigningAt(ws.getAlbumDesigningAt());
        r.setPrintingAt(ws.getPrintingAt());
        r.setDeliveredAt(ws.getDeliveredAt());

        if (ws.getAssignedEditor() != null) {
            r.setAssignedEditorName(ws.getAssignedEditor().getFullName());
        }

        if (ws.getNotes() != null) {
            r.setNotes(ws.getNotes().stream().map(n -> {
                WorkflowDto.NoteResponse nr = new WorkflowDto.NoteResponse();
                nr.setId(n.getId());
                nr.setStage(n.getStage());
                nr.setNote(n.getNote());
                nr.setCreatedBy(n.getCreatedBy());
                nr.setCreatedAt(n.getCreatedAt());
                return nr;
            }).collect(Collectors.toList()));
        }
        return r;
    }
}
