package com.hms.service;

import com.hms.dto.appointment.AppointmentRequest;
import com.hms.dto.appointment.AppointmentRescheduleRequest;
import com.hms.dto.appointment.AppointmentResponse;
import com.hms.dto.appointment.AppointmentStatusUpdateRequest;
import com.hms.dto.common.PageResponse;
import com.hms.entity.AppointmentStatus;

import java.util.List;

public interface AppointmentService {
    AppointmentResponse book(AppointmentRequest request, String requesterEmail, String requesterRole);
    AppointmentResponse reschedule(Long id, AppointmentRescheduleRequest request, String requesterEmail, String requesterRole);
    AppointmentResponse updateStatus(Long id, AppointmentStatusUpdateRequest request, String requesterEmail, String requesterRole);
    void cancel(Long id, String requesterEmail, String requesterRole);
    AppointmentResponse getById(Long id, String requesterEmail, String requesterRole);
    List<AppointmentResponse> getAll();
    PageResponse<AppointmentResponse> getPaged(AppointmentStatus status, String search, int page, int size);
    List<AppointmentResponse> getByPatient(Long patientId);
    List<AppointmentResponse> getByDoctor(Long doctorId);
}
