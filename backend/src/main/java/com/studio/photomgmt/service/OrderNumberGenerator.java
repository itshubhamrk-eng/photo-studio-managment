package com.studio.photomgmt.service;

import com.studio.photomgmt.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

import java.time.Year;

/**
 * Next booking number for the year. Continues from the highest existing number rather than
 * the row count, which would repeat a number once any booking has been deleted.
 */
@Component
@RequiredArgsConstructor
public class OrderNumberGenerator {

    private final OrderRepository orderRepository;

    public String next() {
        String prefix = "ORD-" + Year.now().getValue() + "-";
        int last = orderRepository.findNumbersByPrefix(prefix, PageRequest.of(0, 1)).stream()
            .map(number -> number.substring(prefix.length()))
            .filter(suffix -> suffix.matches("\\d{1,9}"))
            .mapToInt(Integer::parseInt)
            .findFirst().orElse(0);
        return prefix + String.format("%04d", last + 1);
    }
}
