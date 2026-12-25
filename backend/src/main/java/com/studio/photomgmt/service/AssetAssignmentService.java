package com.studio.photomgmt.service;

import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.dto.AssetAssignmentDto;
import com.studio.photomgmt.entity.Asset;
import com.studio.photomgmt.entity.AssetAssignment;
import com.studio.photomgmt.entity.Employee;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.AssetAssignmentRepository;
import com.studio.photomgmt.repository.AssetRepository;
import com.studio.photomgmt.repository.EmployeeRepository;
import com.studio.photomgmt.repository.StudioRepository;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AssetAssignmentService {

    private final AssetAssignmentRepository assignmentRepository;
    private final AssetRepository           assetRepository;
    private final EmployeeRepository        employeeRepository;
    private final StudioRepository          studioRepository;
    private final AssetService              assetService;
    private final TenantContext             tenant;

    @Transactional(readOnly = true)
    public PageResponse<AssetAssignmentDto.Response> getAllByStudio(int page, int size) {
        Long studioId = tenant.resolveStudio(null);
        var pageable  = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return PageResponse.from(
            assignmentRepository.findByStudioIdOrderByCreatedAtDesc(studioId, pageable)
                .map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public PageResponse<AssetAssignmentDto.Response> getByAsset(Long assetId, int page, int size) {
        assetService.findById(assetId);
        var pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return PageResponse.from(
            assignmentRepository.findByAssetIdOrderByCreatedAtDesc(assetId, pageable)
                .map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public PageResponse<AssetAssignmentDto.Response> getByEmployee(Long employeeId, int page, int size) {
        Employee employee = employeeRepository.findById(employeeId)
            .orElseThrow(() -> new ResourceNotFoundException("Employee", employeeId));
        enforceStudio(employee.getStudio().getId());
        var pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return PageResponse.from(
            assignmentRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId, pageable)
                .map(this::toResponse));
    }

    public AssetAssignmentDto.Response assign(AssetAssignmentDto.AssignRequest req) {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        Asset asset = assetService.findById(req.getAssetId());
        if (asset.getAssetStatus() != Asset.AssetStatus.AVAILABLE) {
            throw new BusinessException("This asset is not available to assign (status: "
                + asset.getAssetStatus().name().toLowerCase().replace('_', ' ') + ")");
        }

        Employee employee = employeeRepository.findById(req.getEmployeeId())
            .filter(e -> studioId.equals(e.getStudio().getId()))
            .orElseThrow(() -> new ResourceNotFoundException("Employee", req.getEmployeeId()));

        AssetAssignment assignment = AssetAssignment.builder()
            .studio(studio)
            .asset(asset)
            .employee(employee)
            .assignedDate(req.getAssignedDate())
            .expectedReturnDate(req.getExpectedReturnDate())
            .assignmentRemarks(req.getAssignmentRemarks())
            .assignedBy(tenant.currentUsername())
            .build();

        assignment = assignmentRepository.save(assignment);

        asset.setAssetStatus(Asset.AssetStatus.ASSIGNED);
        assetRepository.save(asset);

        return toResponse(assignment);
    }

    public AssetAssignmentDto.Response returnAsset(Long assignmentId, AssetAssignmentDto.ReturnRequest req) {
        AssetAssignment assignment = assignmentRepository.findById(assignmentId)
            .orElseThrow(() -> new ResourceNotFoundException("AssetAssignment", assignmentId));

        enforceStudio(assignment.getStudio().getId());

        if (assignment.getAssignmentStatus() != AssetAssignment.AssignmentStatus.ACTIVE) {
            throw new BusinessException("Assignment is not active");
        }

        assignment.setActualReturnDate(req.getActualReturnDate());
        assignment.setReturnRemarks(req.getReturnRemarks());
        assignment.setConditionOnReturn(req.getConditionOnReturn());
        assignment.setAssignmentStatus(AssetAssignment.AssignmentStatus.RETURNED);

        Asset asset = assignment.getAsset();
        asset.setAssetStatus(Asset.AssetStatus.AVAILABLE);
        if (req.getConditionOnReturn() != null) {
            asset.setAssetCondition(req.getConditionOnReturn());
        }
        assetRepository.save(asset);

        return toResponse(assignmentRepository.save(assignment));
    }

    private void enforceStudio(Long resourceStudioId) {
        if (!tenant.isSystemAdmin()) {
            Long own = tenant.studioId();
            if (own != null && !own.equals(resourceStudioId)) {
                throw new SecurityException("Access denied to resource from another studio");
            }
        }
    }

    private AssetAssignmentDto.Response toResponse(AssetAssignment aa) {
        AssetAssignmentDto.Response r = new AssetAssignmentDto.Response();
        r.setId(aa.getId());
        r.setAssetId(aa.getAsset().getId());
        r.setAssetCode(aa.getAsset().getAssetCode());
        r.setAssetName(aa.getAsset().getAssetName());
        r.setAssetCategory(aa.getAsset().getCategory());
        r.setEmployeeId(aa.getEmployee().getId());
        r.setEmployeeCode(aa.getEmployee().getEmployeeCode());
        r.setEmployeeName(aa.getEmployee().getName());
        r.setAssignedDate(aa.getAssignedDate());
        r.setExpectedReturnDate(aa.getExpectedReturnDate());
        r.setActualReturnDate(aa.getActualReturnDate());
        r.setAssignmentStatus(aa.getAssignmentStatus());
        r.setAssignmentRemarks(aa.getAssignmentRemarks());
        r.setReturnRemarks(aa.getReturnRemarks());
        r.setConditionOnReturn(aa.getConditionOnReturn());
        r.setAssignedBy(aa.getAssignedBy());
        r.setCreatedAt(aa.getCreatedAt());
        return r;
    }
}
