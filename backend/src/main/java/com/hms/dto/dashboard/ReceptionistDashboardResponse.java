package com.hms.dto.dashboard;

import com.hms.dto.appointment.AppointmentResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReceptionistDashboardResponse {
    private long totalPatients;
    private long totalPatientsRegisteredToday;
    private long activeDoctorsCount;
    private long pendingAppointmentsCount;
    private List<AppointmentResponse> todaysAppointments;
    private long pendingBillsCount;
}
