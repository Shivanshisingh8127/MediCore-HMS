package com.hms.service;

import com.hms.dto.billing.BillRequest;
import com.hms.dto.billing.BillResponse;
import com.hms.dto.billing.PaymentRequest;
import com.hms.dto.common.PageResponse;
import com.hms.entity.BillStatus;

import java.util.List;

public interface BillingService {
    BillResponse generateBill(BillRequest request);
    BillResponse recordPayment(Long billId, PaymentRequest request);
    BillResponse getById(Long id, String requesterEmail, String requesterRole);
    List<BillResponse> getAll();
    PageResponse<BillResponse> getPaged(BillStatus status, String search, int page, int size);
    List<BillResponse> getByPatient(Long patientId, String requesterEmail, String requesterRole);
}
