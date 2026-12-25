package com.studio.photomgmt.service;

import com.studio.photomgmt.entity.Employee;
import com.studio.photomgmt.entity.Album;
import com.studio.photomgmt.dto.DashboardDto;
import com.studio.photomgmt.entity.Order;
import com.studio.photomgmt.repository.*;
import com.studio.photomgmt.security.TenantContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Month;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardService {

    private final ClientRepository  clientRepository;
    private final OrderRepository   orderRepository;
    private final PaymentRepository paymentRepository;
    private final ExpenseRepository expenseRepository;
    private final AlbumRepository    albumRepository;
    private final EmployeeRepository employeeRepository;
    private final TenantContext     tenant;

    private static final List<Album.AlbumStatus> IN_PROGRESS_ALBUMS = List.of(
        Album.AlbumStatus.PENDING, Album.AlbumStatus.DESIGNING,
        Album.AlbumStatus.SENT_FOR_PRINTING, Album.AlbumStatus.PRINTING);

    /* - Studio-scoped stats (default) - */

    public DashboardDto.Stats getStats() {
        if (tenant.isSystemAdmin()) return getPlatformStats();
        return getStudioStats(tenant.studioId());
    }

    public DashboardDto.Stats getStudioStats(Long studioId) {
        LocalDate now   = LocalDate.now();
        int month = now.getMonthValue();
        int year  = now.getYear();

        DashboardDto.Stats stats = new DashboardDto.Stats();
        stats.setTotalClients(clientRepository.countByStudioId(studioId));
        stats.setTotalOrders(orderRepository.countByStudioId(studioId));
        stats.setActiveOrders(orderRepository.countActiveByStudio(studioId));

        BigDecimal revenue = paymentRepository.sumMonthlyRevenueByStudio(studioId, month, year);
        stats.setMonthlyRevenue(revenue != null ? revenue : BigDecimal.ZERO);

        BigDecimal expenses = expenseRepository.sumMonthlyExpensesByStudio(studioId, month, year);
        stats.setMonthlyExpenses(expenses != null ? expenses : BigDecimal.ZERO);
        stats.setMonthlyProfit(stats.getMonthlyRevenue().subtract(stats.getMonthlyExpenses()));

        BigDecimal pending = orderRepository.sumPendingByStudio(studioId);
        stats.setPendingPayments(pending != null ? pending : BigDecimal.ZERO);

        stats.setUpcomingEvents(
            orderRepository.findUpcomingByStudio(studioId, now, now.plusDays(30)).size());

        stats.setPendingDeliveries(orderRepository.countByStudioIdAndStatus(studioId, Order.OrderStatus.PRINTING));
        stats.setActiveEditing(orderRepository.countByStudioIdAndStatus(studioId, Order.OrderStatus.EDITING));
        stats.setSelectionPending(orderRepository.countByStudioIdAndStatus(studioId, Order.OrderStatus.SELECTION_PENDING));
        stats.setConfirmedBookings(orderRepository.countByStudioIdAndStatus(studioId, Order.OrderStatus.CONFIRMED));
        stats.setShootCompleted(orderRepository.countByStudioIdAndStatus(studioId, Order.OrderStatus.SHOOT_COMPLETED));
        stats.setAlbumDesigning(orderRepository.countByStudioIdAndStatus(studioId, Order.OrderStatus.ALBUM_DESIGNING));
        stats.setPrinting(orderRepository.countByStudioIdAndStatus(studioId, Order.OrderStatus.PRINTING));
        stats.setDelivered(orderRepository.countByStudioIdAndStatus(studioId, Order.OrderStatus.DELIVERED));
        stats.setTodayShoots(orderRepository.countByStudioIdAndEventDateAndStatusNot(
            studioId, now, Order.OrderStatus.CANCELLED));
        stats.setAlbumsInProgress(IN_PROGRESS_ALBUMS.stream()
            .mapToLong(status -> albumRepository.countByOrder_Studio_IdAndStatus(studioId, status)).sum());
        stats.setPhotographers(countStaff(studioId, Employee.EmployeeRole.PHOTOGRAPHER));
        stats.setVideographers(countStaff(studioId, Employee.EmployeeRole.VIDEOGRAPHER));
        stats.setEditors(countStaff(studioId, Employee.EmployeeRole.EDITOR));
        stats.setAlbumDesigners(countStaff(studioId, Employee.EmployeeRole.ALBUM_DESIGNER));
        stats.setFreelancers(countStaff(studioId, Employee.EmployeeRole.FREELANCER));

        if (!tenant.canSeeFinance()) {
            stats.setMonthlyRevenue(null);
            stats.setMonthlyExpenses(null);
            stats.setMonthlyProfit(null);
            stats.setPendingPayments(null);
        }
        return stats;
    }

    private long countStaff(Long studioId, Employee.EmployeeRole role) {
        return employeeRepository.countByStudioIdAndStatusAndRole(studioId, Employee.EmployeeStatus.ACTIVE, role);
    }

    /* - Platform-wide stats (SYSTEM_ADMIN) - */

    private DashboardDto.Stats getPlatformStats() {
        LocalDate now   = LocalDate.now();
        int month = now.getMonthValue();
        int year  = now.getYear();

        DashboardDto.Stats stats = new DashboardDto.Stats();
        stats.setTotalClients(clientRepository.count());
        stats.setTotalOrders(orderRepository.count());
        stats.setActiveOrders(orderRepository.countActiveOrders());

        BigDecimal revenue  = paymentRepository.sumMonthlyRevenue(month, year);
        BigDecimal expenses = expenseRepository.sumMonthlyExpenses(month, year);
        revenue  = revenue  != null ? revenue  : BigDecimal.ZERO;
        expenses = expenses != null ? expenses : BigDecimal.ZERO;

        stats.setMonthlyRevenue(revenue);
        stats.setMonthlyExpenses(expenses);
        stats.setMonthlyProfit(revenue.subtract(expenses));

        BigDecimal pending = orderRepository.sumPendingPayments();
        stats.setPendingPayments(pending != null ? pending : BigDecimal.ZERO);
        stats.setUpcomingEvents(
            orderRepository.findUpcomingEvents(now, now.plusDays(30)).size());
        stats.setPendingDeliveries(orderRepository.countByStatus(Order.OrderStatus.PRINTING));
        stats.setActiveEditing(orderRepository.countByStatus(Order.OrderStatus.EDITING));
        stats.setSelectionPending(orderRepository.countByStatus(Order.OrderStatus.SELECTION_PENDING));
        stats.setConfirmedBookings(orderRepository.countByStatus(Order.OrderStatus.CONFIRMED));
        stats.setShootCompleted(orderRepository.countByStatus(Order.OrderStatus.SHOOT_COMPLETED));
        stats.setAlbumDesigning(orderRepository.countByStatus(Order.OrderStatus.ALBUM_DESIGNING));
        stats.setPrinting(orderRepository.countByStatus(Order.OrderStatus.PRINTING));
        stats.setDelivered(orderRepository.countByStatus(Order.OrderStatus.DELIVERED));
        stats.setTodayShoots(orderRepository.countByEventDateAndStatusNot(now, Order.OrderStatus.CANCELLED));
        return stats;
    }

    /* - Revenue chart - */

    public DashboardDto.RevenueChart getRevenueChart(int year) {
        Long studioId = tenant.isSystemAdmin() ? null : tenant.studioId();
        DashboardDto.RevenueChart chart = new DashboardDto.RevenueChart();
        List<String> months   = new ArrayList<>();
        List<BigDecimal> revs = new ArrayList<>();
        List<BigDecimal> exps = new ArrayList<>();
        List<BigDecimal> prof = new ArrayList<>();

        for (int m = 1; m <= 12; m++) {
            months.add(Month.of(m).name().substring(0, 3));
            BigDecimal rev = (studioId != null)
                ? paymentRepository.sumMonthlyRevenueByStudio(studioId, m, year)
                : paymentRepository.sumMonthlyRevenue(m, year);
            BigDecimal exp = (studioId != null)
                ? expenseRepository.sumMonthlyExpensesByStudio(studioId, m, year)
                : expenseRepository.sumMonthlyExpenses(m, year);
            rev = rev != null ? rev : BigDecimal.ZERO;
            exp = exp != null ? exp : BigDecimal.ZERO;
            revs.add(rev); exps.add(exp); prof.add(rev.subtract(exp));
        }
        chart.setMonths(months);
        chart.setRevenue(revs);
        chart.setExpenses(exps);
        chart.setProfit(prof);
        return chart;
    }

    /* - Upcoming events - */

    public List<DashboardDto.UpcomingEvent> getUpcomingEvents(int days) {
        LocalDate today = LocalDate.now();
        LocalDate end   = today.plusDays(days);
        Long studioId   = tenant.isSystemAdmin() ? null : tenant.studioId();

        List<Order> orders = (studioId != null)
            ? orderRepository.findUpcomingByStudio(studioId, today, end)
            : orderRepository.findUpcomingEvents(today, end);

        return orders.stream().map(o -> {
            DashboardDto.UpcomingEvent e = new DashboardDto.UpcomingEvent();
            e.setOrderId(o.getId());
            e.setOrderNumber(o.getOrderNumber());
            e.setClientName(o.getClient().getName());
            e.setEventType(o.getEventType().name());
            e.setEventDate(o.getEventDate().toString());
            e.setLocation(o.getLocation());
            e.setStatus(o.getStatus().name());
            return e;
        }).collect(Collectors.toList());
    }
}
