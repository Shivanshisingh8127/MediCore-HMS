package com.hms.service;

import com.hms.dto.common.PageResponse;
import com.hms.dto.patient.PatientCreateRequest;
import com.hms.dto.patient.PatientResponse;
import com.hms.dto.patient.PatientUpdateRequest;

import java.util.List;

public interface PatientService {
    PatientResponse create(PatientCreateRequest request);
    List<PatientResponse> getAll();
    PageResponse<PatientResponse> getPaged(String search, int page, int size);
    PatientResponse getById(Long id);
    PatientResponse getByUserEmail(String email);
    List<PatientResponse> search(String term);
    PatientResponse update(Long id, PatientUpdateRequest request);
    void deactivate(Long id);
}
