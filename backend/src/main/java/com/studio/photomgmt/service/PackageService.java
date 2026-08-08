package com.studio.photomgmt.service;

import com.studio.photomgmt.dto.PackageDto;
import com.studio.photomgmt.entity.PhotographyPackage;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.exception.DuplicateResourceException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.PhotographyPackageRepository;
import com.studio.photomgmt.repository.StudioRepository;
import com.studio.photomgmt.security.TenantContext;
import com.studio.photomgmt.util.PageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PackageService {

    private final PhotographyPackageRepository packageRepository;
    private final StudioRepository studioRepository;
    private final TenantContext tenant;

    @Transactional(readOnly = true)
    public PageResponse<PackageDto.Response> getAll(int page, int size, String sort, String search) {
        var pageable = PageRequest.of(page, size, Sort.by(sort).descending());
        Long studioId = tenant.resolveStudio(null);

        var pageData = (search != null && !search.isBlank())
            ? packageRepository.searchByStudio(studioId, search, pageable)
            : packageRepository.findByStudioId(studioId, pageable);

        return PageResponse.from(pageData.map(this::toResponse));
    }

    /** Active packages for the current studio, ordered for use in pickers (e.g. order form). */
    @Transactional(readOnly = true)
    public List<PackageDto.Response> getActive() {
        Long studioId = tenant.resolveStudio(null);
        return packageRepository.findByStudioIdAndActiveTrueOrderBySortOrderAscNameAsc(studioId)
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PackageDto.Response getById(Long id) {
        return toResponse(findById(id));
    }

    public PackageDto.Response create(PackageDto.CreateRequest request) {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        if (packageRepository.existsByStudioIdAndNameIgnoreCase(studioId, request.getName())) {
            throw new DuplicateResourceException("Package \"" + request.getName() + "\" already exists");
        }

        PhotographyPackage pkg = PhotographyPackage.builder()
            .studio(studio)
            .name(request.getName())
            .eventType(request.getEventType())
            .description(request.getDescription())
            .deliverables(request.getDeliverables())
            .durationLabel(request.getDurationLabel())
            .price(request.getPrice())
            .advanceAmount(request.getAdvanceAmount())
            .active(request.getActive() == null || request.getActive())
            .sortOrder(request.getSortOrder() != null ? request.getSortOrder() : 0)
            .createdBy(tenant.currentUsername())
            .build();
        return toResponse(packageRepository.save(pkg));
    }

    public PackageDto.Response update(Long id, PackageDto.UpdateRequest request) {
        PhotographyPackage pkg = findById(id);

        if (request.getName() != null) {
            if (!request.getName().equalsIgnoreCase(pkg.getName())
                && packageRepository.existsByStudioIdAndNameIgnoreCaseAndIdNot(pkg.getStudio().getId(), request.getName(), id)) {
                throw new DuplicateResourceException("Package \"" + request.getName() + "\" already exists");
            }
            pkg.setName(request.getName());
        }
        if (request.getEventType() != null) pkg.setEventType(request.getEventType());
        if (request.getDescription() != null) pkg.setDescription(request.getDescription());
        if (request.getDeliverables() != null) pkg.setDeliverables(request.getDeliverables());
        if (request.getDurationLabel() != null) pkg.setDurationLabel(request.getDurationLabel());
        if (request.getPrice() != null) pkg.setPrice(request.getPrice());
        if (request.getAdvanceAmount() != null) pkg.setAdvanceAmount(request.getAdvanceAmount());
        if (request.getActive() != null) pkg.setActive(request.getActive());
        if (request.getSortOrder() != null) pkg.setSortOrder(request.getSortOrder());

        return toResponse(packageRepository.save(pkg));
    }

    public void delete(Long id) {
        packageRepository.delete(findById(id));
    }

    private PhotographyPackage findById(Long id) {
        PhotographyPackage pkg = packageRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Package", id));
        enforceStudio(pkg.getStudio().getId());
        return pkg;
    }

    private void enforceStudio(Long resourceStudioId) {
        if (!tenant.isSystemAdmin()) {
            Long own = tenant.studioId();
            if (own != null && !own.equals(resourceStudioId)) {
                throw new SecurityException("Access denied to resource from another studio");
            }
        }
    }

    private PackageDto.Response toResponse(PhotographyPackage p) {
        PackageDto.Response r = new PackageDto.Response();
        r.setId(p.getId());
        r.setName(p.getName());
        r.setEventType(p.getEventType());
        r.setDescription(p.getDescription());
        r.setDeliverables(p.getDeliverables());
        r.setDurationLabel(p.getDurationLabel());
        r.setPrice(p.getPrice());
        r.setAdvanceAmount(p.getAdvanceAmount());
        r.setActive(p.getActive());
        r.setSortOrder(p.getSortOrder());
        r.setCreatedAt(p.getCreatedAt());
        return r;
    }
}
