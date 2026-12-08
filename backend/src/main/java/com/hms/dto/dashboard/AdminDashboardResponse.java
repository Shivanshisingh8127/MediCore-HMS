package com.hms.dto.dashboard;

import com.hms.dto.appointment.AppointmentResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminDashboardResponse {
    private long totalPatients;
    private long totalDoctors;
    private long totalReceptionists;
    private long totalDepartments;
    private long totalAppointments;
    private long pendingAppointments;
    private long confirmedAppointments;
    private long completedAppointments;
    private long cancelledAppointments;
    private long pendingBillsCount;
    private BigDecimal totalRevenue;
    private BigDecimal pendingRevenue;
    private List<AppointmentResponse> recentAppointments;
}
