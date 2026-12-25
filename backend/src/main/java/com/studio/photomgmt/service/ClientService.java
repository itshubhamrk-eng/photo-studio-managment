package com.studio.photomgmt.service;

import com.studio.photomgmt.repository.OrderRepository;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.dto.ClientDto;
import com.studio.photomgmt.entity.Client;
import com.studio.photomgmt.entity.Studio;
import com.studio.photomgmt.exception.DuplicateResourceException;
import com.studio.photomgmt.exception.ResourceNotFoundException;
import com.studio.photomgmt.repository.ClientRepository;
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
public class ClientService {

    private final ClientRepository clientRepository;
    private final StudioRepository studioRepository;
    private final OrderRepository  orderRepository;
    private final TenantContext    tenant;

    @Transactional(readOnly = true)
    public PageResponse<ClientDto.Response> getAll(int page, int size, String sort, String search) {
        var pageable  = PageRequest.of(page, size, Sort.by(sort).descending());
        Long studioId = tenant.resolveStudio(null);

        var pageData = (search != null && !search.isBlank())
            ? clientRepository.searchByStudio(studioId, search, pageable)
            : clientRepository.findByStudioId(studioId, pageable);

        return PageResponse.from(pageData.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public ClientDto.Response getById(Long id) {
        return toResponse(findById(id));
    }

    public ClientDto.Response create(ClientDto.CreateRequest request) {
        Long studioId = tenant.resolveStudio(null);
        Studio studio = studioRepository.findById(studioId)
            .orElseThrow(() -> new ResourceNotFoundException("Studio", studioId));

        if (clientRepository.existsByStudioIdAndMobile(studioId, request.getMobile())) {
            throw new DuplicateResourceException("Client with mobile " + request.getMobile() + " already exists");
        }
        Client client = Client.builder()
            .studio(studio)
            .name(request.getName())
            .mobile(request.getMobile())
            .email(request.getEmail())
            .address(request.getAddress())
            .city(request.getCity())
            .state(request.getState())
            .pincode(request.getPincode())
            .notes(request.getNotes())
            .createdBy(tenant.currentUsername())
            .build();
        return toResponse(clientRepository.save(client));
    }

    public ClientDto.Response update(Long id, ClientDto.UpdateRequest request) {
        Client client = findById(id);
        if (request.getMobile() != null && clientRepository.existsByStudioIdAndMobileAndIdNot(
                client.getStudio().getId(), request.getMobile(), id)) {
            throw new DuplicateResourceException("Client with mobile " + request.getMobile() + " already exists");
        }
        if (request.getName()    != null) client.setName(request.getName());
        if (request.getMobile()  != null) client.setMobile(request.getMobile());
        if (request.getEmail()   != null) client.setEmail(request.getEmail());
        if (request.getAddress() != null) client.setAddress(request.getAddress());
        if (request.getCity()    != null) client.setCity(request.getCity());
        if (request.getState()   != null) client.setState(request.getState());
        if (request.getPincode() != null) client.setPincode(request.getPincode());
        if (request.getNotes()   != null) client.setNotes(request.getNotes());
        return toResponse(clientRepository.save(client));
    }

    public void delete(Long id) {
        Client client = findById(id);
        long bookings = orderRepository.countByClientId(id);
        if (bookings > 0) {
            throw new BusinessException("This client has " + bookings + (bookings == 1 ? " booking" : " bookings")
                + ", so the record cannot be deleted.");
        }
        clientRepository.delete(client);
    }

    private Client findById(Long id) {
        Client c = clientRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Client", id));
        enforceStudio(c.getStudio().getId());
        return c;
    }

    private void enforceStudio(Long resourceStudioId) {
        if (!tenant.isSystemAdmin()) {
            Long own = tenant.studioId();
            if (own != null && !own.equals(resourceStudioId)) {
                throw new SecurityException("Access denied to resource from another studio");
            }
        }
    }

    private ClientDto.Response toResponse(Client c) {
        ClientDto.Response r = new ClientDto.Response();
        r.setId(c.getId());
        r.setName(c.getName());
        r.setMobile(c.getMobile());
        r.setEmail(c.getEmail());
        r.setAddress(c.getAddress());
        r.setCity(c.getCity());
        r.setState(c.getState());
        r.setPincode(c.getPincode());
        r.setNotes(c.getNotes());
        r.setTotalOrders(c.getOrders() != null ? c.getOrders().size() : 0);
        r.setCreatedAt(c.getCreatedAt());
        return r;
    }
}
