package com.durozen.workpulse.repository;

import com.durozen.workpulse.entity.Invoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface InvoiceRepository
        extends JpaRepository<Invoice, Long> {

    List<Invoice> findByCompanyIdOrderByInvoiceDateDesc(
            Long companyId
    );

    Optional<Invoice> findByInvoiceNumber(
            String invoiceNumber
    );

    List<Invoice> findByCompanyIdAndStatus(
            Long companyId,
            Invoice.InvoiceStatus status
    );

    boolean existsByInvoiceNumber(String invoiceNumber);

    Optional<Invoice> findByIdAndCompanyId(
            Long id,
            Long companyId
    );
}