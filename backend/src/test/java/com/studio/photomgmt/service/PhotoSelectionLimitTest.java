package com.studio.photomgmt.service;

import com.studio.photomgmt.entity.*;
import com.studio.photomgmt.exception.BusinessException;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.security.JwtTokenProvider;
import com.studio.photomgmt.security.TenantContext;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

/** Runs without a surrounding test transaction so each tap commits on its own, as in production. */
@DataJpaTest(properties = "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect")
@Import({PhotoSelectionService.class, WorkflowService.class})
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class PhotoSelectionLimitTest {

    @Autowired PhotoSelectionService service;
    @Autowired StudioRepository studios;
    @Autowired ClientRepository clients;
    @Autowired OrderRepository orders;
    @Autowired PhotoRepository photos;
    @Autowired PhotoSelectionSessionRepository sessions;
    @MockBean TenantContext tenant;
    @MockBean JwtTokenProvider jwt;

    @Test
    void simultaneousTapsCannotExceedLimitAndGetDistinctOrder() throws Exception {
        Studio studio = studios.save(Studio.builder().studioName("S").ownerName("O").email("s@example.com").mobile("9000000000").build());
        Client client = clients.save(Client.builder().studio(studio).name("C").mobile("9000000001").build());
        Order order = orders.save(Order.builder().studio(studio).client(client).orderNumber("T-1")
            .eventType(Order.EventType.WEDDING).eventDate(LocalDate.now()).build());
        PhotoSelectionSession session = sessions.save(PhotoSelectionSession.builder()
            .order(order).accessKey("key").pin("123456").maxSelection(3).build());
        when(jwt.parsePhotoSelectionToken(anyString()))
            .thenReturn(new long[]{session.getId(), session.getTokenVersion()});

        int taps = 8;
        List<Long> ids = new ArrayList<>();
        for (int i = 0; i < taps; i++) {
            ids.add(photos.save(Photo.builder().order(order).fileName(i + ".jpg").filePath(i + ".jpg")
                .photoType(Photo.PhotoType.PREVIEW).build()).getId());
        }

        ExecutorService pool = Executors.newFixedThreadPool(taps);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Boolean>> results = new ArrayList<>();
        for (Long id : ids) {
            results.add(pool.submit(() -> {
                start.await();
                try {
                    service.clientToggle("key", "token", id, true);
                    return true;
                } catch (BusinessException limitReached) {
                    return false;
                }
            }));
        }
        start.countDown();
        int accepted = 0;
        for (Future<Boolean> r : results) if (r.get(30, TimeUnit.SECONDS)) accepted++;
        pool.shutdown();

        List<Photo> selected = photos.findByOrderIdAndPhotoTypeAndSelectedByClientTrueOrderBySelectionOrderAsc(
            order.getId(), Photo.PhotoType.PREVIEW);
        assertThat(accepted).isEqualTo(3);
        assertThat(selected).extracting(Photo::getSelectionOrder).containsExactly(1, 2, 3);
    }
}
