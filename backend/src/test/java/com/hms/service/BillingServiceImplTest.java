package com.hms.service;

import com.hms.dto.billing.BillItemRequest;
import com.hms.dto.billing.BillRequest;
import com.hms.dto.billing.BillResponse;
import com.hms.dto.billing.PaymentRequest;
import com.hms.entity.Bill;
import com.hms.entity.BillItem;
import com.hms.entity.BillStatus;
import com.hms.entity.Patient;
import com.hms.entity.PaymentMethod;
import com.hms.entity.RoleName;
import com.hms.entity.User;
import com.hms.exception.UnauthorizedAccessException;
import com.hms.mapper.BillMapper;
import com.hms.repository.AppointmentRepository;
import com.hms.repository.BillRepository;
import com.hms.repository.PatientRepository;
import com.hms.service.impl.BillingServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BillingServiceImplTest {

    @Mock private BillRepository billRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private AppointmentRepository appointmentRepository;

    private BillingServiceImpl billingService;
    private Patient patient;

    @BeforeEach
    void setUp() {
        billingService = new BillingServiceImpl(billRepository, patientRepository, appointmentRepository, new BillMapper());

        User user = User.builder().fullName("Alice Patient").email("alice@hms.local").role(RoleName.PATIENT).build();
        user.setId(10L);
        patient = Patient.builder().user(user).build();
        patient.setId(5L);
    }

    @Test
    void generateBillSumsLineItems() {
        BillItemRequest item1 = new BillItemRequest();
        item1.setChargeType(BillItem.ChargeType.CONSULTATION);
        item1.setDescription("Consultation");
        item1.setAmount(new BigDecimal("100.00"));

        BillItemRequest item2 = new BillItemRequest();
        item2.setChargeType(BillItem.ChargeType.MEDICINE);
        item2.setDescription("Lab & Meds");
        item2.setAmount(new BigDecimal("45.50"));

        BillRequest req = new BillRequest();
        req.setPatientId(5L);
        req.setItems(List.of(item1, item2));

        when(patientRepository.findById(5L)).thenReturn(Optional.of(patient));
        when(billRepository.existsByInvoiceNumber(any())).thenReturn(false);
        when(billRepository.save(any(Bill.class))).thenAnswer(inv -> inv.getArgument(0));

        BillResponse res = billingService.generateBill(req);
        assertEquals(new BigDecimal("145.50"), res.getTotalAmount());
        assertEquals(BillStatus.PENDING, res.getStatus());
    }

    @Test
    void partialAndFullPaymentsTransitionBillStatus() {
        Bill bill = Bill.builder()
                .patient(patient)
                .invoiceNumber("INV-1001")
                .totalAmount(new BigDecimal("100.00"))
                .status(BillStatus.PENDING)
                .build();
        bill.setId(1L);

        when(billRepository.findById(1L)).thenReturn(Optional.of(bill));
        when(billRepository.save(any(Bill.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentRequest partial = new PaymentRequest();
        partial.setAmount(new BigDecimal("40.00"));
        partial.setMethod(PaymentMethod.CARD);
        BillResponse afterPartial = billingService.recordPayment(1L, partial);
        assertEquals(BillStatus.PARTIALLY_PAID, afterPartial.getStatus());
        assertEquals(new BigDecimal("60.00"), afterPartial.getBalanceDue());

        PaymentRequest finalPay = new PaymentRequest();
        finalPay.setAmount(new BigDecimal("60.00"));
        finalPay.setMethod(PaymentMethod.CASH);
        BillResponse afterFull = billingService.recordPayment(1L, finalPay);
        assertEquals(BillStatus.PAID, afterFull.getStatus());
        assertEquals(BigDecimal.ZERO.setScale(2), afterFull.getBalanceDue());
    }

    @Test
    void patientCannotViewAnotherPatientsBillById() {
        Bill bill = Bill.builder()
                .patient(patient)
                .invoiceNumber("INV-2001")
                .totalAmount(new BigDecimal("50.00"))
                .status(BillStatus.PENDING)
                .build();
        bill.setId(2L);

        when(billRepository.findById(2L)).thenReturn(Optional.of(bill));

        assertThrows(UnauthorizedAccessException.class,
                () -> billingService.getById(2L, "intruder@hms.local", "PATIENT"));
    }
}
