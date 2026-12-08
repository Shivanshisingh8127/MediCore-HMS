package com.hms.service;

import com.hms.dto.appointment.AppointmentRequest;
import com.hms.dto.appointment.AppointmentRescheduleRequest;
import com.hms.dto.appointment.AppointmentStatusUpdateRequest;
import com.hms.entity.Appointment;
import com.hms.entity.AppointmentStatus;
import com.hms.entity.Doctor;
import com.hms.entity.Patient;
import com.hms.entity.RoleName;
import com.hms.entity.User;
import com.hms.exception.InvalidAppointmentException;
import com.hms.exception.UnauthorizedAccessException;
import com.hms.mapper.AppointmentMapper;
import com.hms.repository.AppointmentRepository;
import com.hms.repository.DoctorRepository;
import com.hms.repository.PatientRepository;
import com.hms.service.impl.AppointmentServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceImplTest {

    @Mock private AppointmentRepository appointmentRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private DoctorRepository doctorRepository;
    @Mock private AppointmentMapper appointmentMapper;

    @InjectMocks
    private AppointmentServiceImpl appointmentService;

    private Patient patient;
    private Patient otherPatient;
    private Doctor doctor;

    @BeforeEach
    void setUp() {
        User doctorUser = User.builder().fullName("Dr. Smith").email("dr@hms.local").role(RoleName.DOCTOR).build();
        doctorUser.setId(1L);
        doctor = Doctor.builder().user(doctorUser).specialization("Cardiology").active(true).build();
        doctor.setId(1L);

        User patientUser = User.builder().fullName("John Doe").email("john@hms.local").role(RoleName.PATIENT).build();
        patientUser.setId(2L);
        patient = Patient.builder().user(patientUser).build();
        patient.setId(1L);

        User otherUser = User.builder().fullName("Jane Doe").email("jane@hms.local").role(RoleName.PATIENT).build();
        otherUser.setId(3L);
        otherPatient = Patient.builder().user(otherUser).build();
        otherPatient.setId(2L);
    }

    @Test
    void bookingOverlappingSlotForSameDoctorThrows() {
        AppointmentRequest request = new AppointmentRequest();
        request.setPatientId(1L);
        request.setDoctorId(1L);
        LocalDateTime slot = LocalDateTime.now().plusDays(1).withHour(10).withMinute(0);
        request.setAppointmentDateTime(slot);
        request.setReason("Checkup");

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(doctor));

        Appointment existing = Appointment.builder()
                .patient(patient)
                .doctor(doctor)
                .appointmentDateTime(slot.plusMinutes(10))
                .durationMinutes(30)
                .reason("Existing")
                .status(AppointmentStatus.PENDING)
                .build();
        existing.setId(99L);

        when(appointmentRepository.findCandidatesInRange(eq(1L), any(), any()))
                .thenReturn(List.of(existing));

        assertThrows(InvalidAppointmentException.class,
                () -> appointmentService.book(request, "john@hms.local", "PATIENT"));
    }

    @Test
    void bookingNonOverlappingSlotSucceeds() {
        AppointmentRequest request = new AppointmentRequest();
        request.setPatientId(1L);
        request.setDoctorId(1L);
        LocalDateTime slot = LocalDateTime.now().plusDays(1).withHour(14).withMinute(0);
        request.setAppointmentDateTime(slot);
        request.setReason("Checkup");

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(doctor));
        when(appointmentRepository.findCandidatesInRange(eq(1L), any(), any())).thenReturn(List.of());
        when(appointmentRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(appointmentMapper.toResponse(any())).thenReturn(null);

        appointmentService.book(request, "john@hms.local", "PATIENT");
    }

    @Test
    void patientCannotBookForAnotherPatient() {
        AppointmentRequest request = new AppointmentRequest();
        request.setPatientId(2L);
        request.setDoctorId(1L);
        request.setAppointmentDateTime(LocalDateTime.now().plusDays(1));
        request.setReason("Checkup");

        when(patientRepository.findById(2L)).thenReturn(Optional.of(otherPatient));

        assertThrows(UnauthorizedAccessException.class,
                () -> appointmentService.book(request, "john@hms.local", "PATIENT"));
    }

    @Test
    void patientCannotCancelAnotherPatientsAppointment() {
        Appointment existing = Appointment.builder()
                .patient(otherPatient)
                .doctor(doctor)
                .appointmentDateTime(LocalDateTime.now().plusDays(1))
                .status(AppointmentStatus.PENDING)
                .build();
        existing.setId(50L);

        when(appointmentRepository.findById(50L)).thenReturn(Optional.of(existing));

        assertThrows(UnauthorizedAccessException.class,
                () -> appointmentService.cancel(50L, "john@hms.local", "PATIENT"));
    }

    @Test
    void doctorCannotUpdateAnotherDoctorsAppointmentStatus() {
        Appointment existing = Appointment.builder()
                .patient(patient)
                .doctor(doctor)
                .appointmentDateTime(LocalDateTime.now().plusDays(1))
                .status(AppointmentStatus.PENDING)
                .build();
        existing.setId(51L);

        AppointmentStatusUpdateRequest req = new AppointmentStatusUpdateRequest();
        req.setStatus(AppointmentStatus.CONFIRMED);

        when(appointmentRepository.findById(51L)).thenReturn(Optional.of(existing));

        assertThrows(UnauthorizedAccessException.class,
                () -> appointmentService.updateStatus(51L, req, "other-dr@hms.local", "DOCTOR"));
    }

    @Test
    void rescheduleIntoConflictingSlotThrows() {
        LocalDateTime currentSlot = LocalDateTime.now().plusDays(1).withHour(9).withMinute(0);
        LocalDateTime targetSlot = LocalDateTime.now().plusDays(1).withHour(11).withMinute(0);

        Appointment existing = Appointment.builder()
                .patient(patient)
                .doctor(doctor)
                .appointmentDateTime(currentSlot)
                .durationMinutes(30)
                .status(AppointmentStatus.PENDING)
                .build();
        existing.setId(10L);

        Appointment conflicting = Appointment.builder()
                .patient(otherPatient)
                .doctor(doctor)
                .appointmentDateTime(targetSlot)
                .durationMinutes(30)
                .status(AppointmentStatus.CONFIRMED)
                .build();
        conflicting.setId(11L);

        AppointmentRescheduleRequest req = new AppointmentRescheduleRequest();
        req.setAppointmentDateTime(targetSlot);

        when(appointmentRepository.findById(10L)).thenReturn(Optional.of(existing));
        when(doctorRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(doctor));
        when(appointmentRepository.findCandidatesInRange(eq(1L), any(), any())).thenReturn(List.of(conflicting));

        assertThrows(InvalidAppointmentException.class,
                () -> appointmentService.reschedule(10L, req, "john@hms.local", "PATIENT"));
    }
}
