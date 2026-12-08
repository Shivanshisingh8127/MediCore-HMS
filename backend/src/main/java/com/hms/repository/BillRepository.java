package com.hms.repository;

import com.hms.entity.Bill;
import com.hms.entity.BillStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface BillRepository extends JpaRepository<Bill, Long> {
    List<Bill> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    List<Bill> findAllByOrderByCreatedAtDesc();
    boolean existsByInvoiceNumber(String invoiceNumber);

    @Query("SELECT COALESCE(SUM(b.totalAmount), 0) FROM Bill b WHERE b.status = com.hms.entity.BillStatus.PAID")
    BigDecimal sumPaidRevenue();

    @Query("SELECT COALESCE(SUM(b.totalAmount), 0) FROM Bill b WHERE b.status IN (com.hms.entity.BillStatus.PENDING, com.hms.entity.BillStatus.PARTIALLY_PAID)")
    BigDecimal sumPendingAmount();

    long countByStatus(BillStatus status);

    @Query("SELECT b FROM Bill b WHERE " +
           "(:status IS NULL OR b.status = :status) AND " +
           "(:search IS NULL OR :search = '' OR LOWER(b.invoiceNumber) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(b.patient.user.fullName) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<Bill> searchPaged(@Param("status") BillStatus status,
                           @Param("search") String search,
                           Pageable pageable);
}
