package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.AssetMaintenanceDto;
import com.studio.photomgmt.entity.Asset;
import com.studio.photomgmt.entity.AssetMaintenance;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.AssetMaintenanceRepository;
import com.studio.photomgmt.repository.AssetRepository;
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
public class AssetMaintenanceService {

    private final AssetMaintenanceRepository maintenanceRepository;
    private final AssetRepository            assetRepository;
    private final StudioRepository           studioRepository;
    private final AssetService               assetService;
    private final TenantContext              tenant;

    @Transactional(readOnly = true)
    public PageResponse<AssetMaintenanceDto.Response> getAllByStudio(int page, int size) {
        Long studioId = tenant.resolveStudio(null);
        var pageable  = PageRequest.of(page, size, Sort.by("serviceDate").descending());
        return PageResponse.from(
            maintenanceRepository.findByStudioIdOrderByServiceDateDesc(studioId, pageable)
                .map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public PageResponse<AssetMaintenanceDto.Response> getByAsset(Long assetId, int page, int size) {
        assetService.findById(assetId);
        var pageable = PageRequest.of(page, size, Sort.by("serviceDate").descending());
        return PageResponse.from(
            maintenanceRepository.findByAssetIdOrderByServiceDateDesc(assetId, pageable)
                .map(this::toResponse));
    }

    public AssetMaintenanceDto.Response create(AssetMaintenanceDto.CreateRequest req) {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        Asset asset = assetService.findById(req.getAssetId());

        AssetMaintenance record = AssetMaintenance.builder()
            .studio(studio)
            .asset(asset)
            .serviceDate(req.getServiceDate())
            .serviceType(req.getServiceType())
            .vendor(req.getVendor())
            .amount(req.getAmount())
            .notes(req.getNotes())
            .createdBy(tenant.currentUsername())
            .build();

        if (req.getServiceType() == AssetMaintenance.ServiceType.REPAIR) {
            asset.setAssetStatus(Asset.AssetStatus.UNDER_REPAIR);
            assetRepository.save(asset);
        }

        return toResponse(maintenanceRepository.save(record));
    }

    public AssetMaintenanceDto.Response update(Long id, AssetMaintenanceDto.UpdateRequest req) {
        AssetMaintenance record = findById(id);
        if (req.getServiceDate() != null) record.setServiceDate(req.getServiceDate());
        if (req.getServiceType() != null) record.setServiceType(req.getServiceType());
        if (req.getVendor()      != null) record.setVendor(req.getVendor());
        if (req.getAmount()      != null) record.setAmount(req.getAmount());
        if (req.getNotes()       != null) record.setNotes(req.getNotes());
        return toResponse(maintenanceRepository.save(record));
    }

    public void delete(Long id) {
        maintenanceRepository.delete(findById(id));
    }

    private AssetMaintenance findById(Long id) {
        AssetMaintenance record = maintenanceRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("AssetMaintenance", id));
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            if (studioId != null && !studioId.equals(record.getStudio().getId())) {
                throw new SecurityException("Access denied to maintenance record from another studio");
            }
        }
        return record;
    }

    private AssetMaintenanceDto.Response toResponse(AssetMaintenance m) {
        AssetMaintenanceDto.Response r = new AssetMaintenanceDto.Response();
        r.setId(m.getId());
        r.setAssetId(m.getAsset().getId());
        r.setAssetCode(m.getAsset().getAssetCode());
        r.setAssetName(m.getAsset().getAssetName());
        r.setServiceDate(m.getServiceDate());
        r.setServiceType(m.getServiceType());
        r.setVendor(m.getVendor());
        r.setAmount(m.getAmount());
        r.setNotes(m.getNotes());
        r.setCreatedBy(m.getCreatedBy());
        r.setCreatedAt(m.getCreatedAt());
        return r;
    }
}
