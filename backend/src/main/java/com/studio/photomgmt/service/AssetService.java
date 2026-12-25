package com.studio.photomgmt.service;

import com.studio.photomgmt.repository.AssetAssignmentRepository;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.dto.AssetDto;
import com.studio.photomgmt.entity.Asset;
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

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
@Transactional
public class AssetService {

    private final AssetRepository           assetRepository;
    private final AssetMaintenanceRepository maintenanceRepository;
    private final AssetAssignmentRepository assignmentRepository;
    private final StudioRepository          studioRepository;
    private final TenantContext             tenant;

    /* - Dashboard - */

    @Transactional(readOnly = true)
    public AssetDto.DashboardStats getDashboardStats() {
        Long studioId = tenant.resolveStudio(null);
        AssetDto.DashboardStats stats = new AssetDto.DashboardStats();
        stats.setTotalAssets(assetRepository.countByStudioId(studioId));
        stats.setAvailableAssets(assetRepository.countByStudioIdAndAssetStatus(studioId, Asset.AssetStatus.AVAILABLE));
        stats.setAssignedAssets(assetRepository.countByStudioIdAndAssetStatus(studioId, Asset.AssetStatus.ASSIGNED));
        stats.setUnderRepairAssets(assetRepository.countByStudioIdAndAssetStatus(studioId, Asset.AssetStatus.UNDER_REPAIR));
        stats.setLostAssets(assetRepository.countByStudioIdAndAssetStatus(studioId, Asset.AssetStatus.LOST));
        stats.setDamagedAssets(assetRepository.countByStudioIdAndAssetStatus(studioId, Asset.AssetStatus.DAMAGED));
        stats.setRetiredAssets(assetRepository.countByStudioIdAndAssetStatus(studioId, Asset.AssetStatus.RETIRED));
        stats.setTotalAssetValue(assetRepository.sumPurchasePriceByStudio(studioId));
        stats.setWarrantyExpiringIn30Days(assetRepository.countWarrantyExpiringBetween(
            studioId, LocalDate.now(), LocalDate.now().plusDays(30)));
        return stats;
    }

    /* - List - */

    @Transactional(readOnly = true)
    public PageResponse<AssetDto.Response> getAll(int page, int size, String search,
                                                   Asset.AssetCategory category,
                                                   Asset.AssetStatus status) {
        Long studioId = tenant.resolveStudio(null);
        var pageable  = PageRequest.of(page, size, Sort.by("createdAt").descending());

        var data = (search != null && !search.isBlank()) || category != null || status != null
            ? assetRepository.filterByStudio(studioId, search, category, status, pageable)
            : assetRepository.findByStudioId(studioId, pageable);

        return PageResponse.from(data.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public AssetDto.Response getById(Long id) {
        return toResponse(findById(id));
    }

    /* - Create - */

    public AssetDto.Response create(AssetDto.CreateRequest req) {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        String code = generateAssetCode(studio, req.getCategory());

        Asset asset = Asset.builder()
            .studio(studio)
            .assetCode(code)
            .assetName(req.getAssetName())
            .category(req.getCategory())
            .brand(req.getBrand())
            .model(req.getModel())
            .serialNumber(req.getSerialNumber())
            .purchaseDate(req.getPurchaseDate())
            .purchasePrice(req.getPurchasePrice())
            .warrantyExpiryDate(req.getWarrantyExpiryDate())
            .vendorName(req.getVendorName())
            .assetStatus(req.getAssetStatus() != null ? req.getAssetStatus() : Asset.AssetStatus.AVAILABLE)
            .assetCondition(req.getAssetCondition() != null ? req.getAssetCondition() : Asset.AssetCondition.GOOD)
            .remarks(req.getRemarks())
            .qrCodeData(code)
            .createdBy(tenant.currentUsername())
            .build();

        return toResponse(assetRepository.save(asset));
    }

    /* - Update - */

    public AssetDto.Response update(Long id, AssetDto.UpdateRequest req) {
        Asset asset = findById(id);
        if (req.getAssetName()        != null) asset.setAssetName(req.getAssetName());
        if (req.getCategory()         != null) asset.setCategory(req.getCategory());
        if (req.getBrand()            != null) asset.setBrand(req.getBrand());
        if (req.getModel()            != null) asset.setModel(req.getModel());
        if (req.getSerialNumber()     != null) asset.setSerialNumber(req.getSerialNumber());
        if (req.getPurchaseDate()     != null) asset.setPurchaseDate(req.getPurchaseDate());
        if (req.getPurchasePrice()    != null) asset.setPurchasePrice(req.getPurchasePrice());
        if (req.getWarrantyExpiryDate() != null) asset.setWarrantyExpiryDate(req.getWarrantyExpiryDate());
        if (req.getVendorName()       != null) asset.setVendorName(req.getVendorName());
        if (req.getAssetStatus()      != null) asset.setAssetStatus(req.getAssetStatus());
        if (req.getAssetCondition()   != null) asset.setAssetCondition(req.getAssetCondition());
        if (req.getRemarks()          != null) asset.setRemarks(req.getRemarks());
        return toResponse(assetRepository.save(asset));
    }

    public void delete(Long id) {
        Asset asset = findById(id);
        if (asset.getAssetStatus() == Asset.AssetStatus.ASSIGNED) {
            throw new BusinessException("This asset is with an employee. Record its return before deleting it.");
        }
        if (assignmentRepository.existsByAssetId(id) || maintenanceRepository.existsByAssetId(id)) {
            throw new BusinessException("This asset has assignment or maintenance history, so it cannot be deleted. Set its status to Retired instead.");
        }
        assetRepository.delete(asset);
    }

    /* - Helpers - */

    public Asset findById(Long id) {
        Asset asset = assetRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Asset", id));
        if (!tenant.isSystemAdmin()) {
            Long studioId = tenant.studioId();
            if (studioId != null && !studioId.equals(asset.getStudio().getId())) {
                throw new SecurityException("Access denied to asset from another studio");
            }
        }
        return asset;
    }

    private String generateAssetCode(Studio studio, Asset.AssetCategory category) {
        String prefix = studio.getStudioName().replaceAll("[^A-Za-z]", "").toUpperCase();
        prefix = prefix.length() >= 3 ? prefix.substring(0, 3) : prefix;
        String catCode = switch (category) {
            case CAMERA            -> "CAM";
            case LENS              -> "LNS";
            case DRONE             -> "DRN";
            case GIMBAL            -> "GBL";
            case COMPUTER          -> "CPU";
            case STORAGE_DEVICE    -> "STG";
            case LIGHTING_EQUIPMENT-> "LGT";
            case AUDIO_EQUIPMENT   -> "AUD";
            case ACCESSORIES       -> "ACC";
            case OFFICE_EQUIPMENT  -> "OFC";
            case OTHER             -> "OTH";
        };
        String likePrefix = prefix + "-" + catCode + "-";
        String maxCode = assetRepository.findMaxAssetCodeByPrefix(studio.getId(), likePrefix);
        int seq = 1;
        if (maxCode != null) {
            try {
                seq = Integer.parseInt(maxCode.substring(likePrefix.length())) + 1;
            } catch (Exception ignored) {}
        }
        return likePrefix + String.format("%04d", seq);
    }

    private AssetDto.Response toResponse(Asset a) {
        AssetDto.Response r = new AssetDto.Response();
        r.setId(a.getId());
        r.setStudioId(a.getStudio().getId());
        r.setAssetCode(a.getAssetCode());
        r.setAssetName(a.getAssetName());
        r.setCategory(a.getCategory());
        r.setBrand(a.getBrand());
        r.setModel(a.getModel());
        r.setSerialNumber(a.getSerialNumber());
        r.setPurchaseDate(a.getPurchaseDate());
        r.setPurchasePrice(a.getPurchasePrice());
        r.setWarrantyExpiryDate(a.getWarrantyExpiryDate());
        r.setVendorName(a.getVendorName());
        r.setAssetStatus(a.getAssetStatus());
        r.setAssetCondition(a.getAssetCondition());
        r.setRemarks(a.getRemarks());
        r.setQrCodeData(a.getQrCodeData());
        r.setCreatedAt(a.getCreatedAt());
        r.setUpdatedAt(a.getUpdatedAt());
        r.setCreatedBy(a.getCreatedBy());
        return r;
    }
}
