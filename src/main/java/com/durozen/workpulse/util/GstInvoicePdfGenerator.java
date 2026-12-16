package com.durozen.workpulse.util;

import com.durozen.workpulse.entity.Invoice;
import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;

@Component
public class GstInvoicePdfGenerator {

    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("dd-MMM-yyyy");

    public byte[] generateInvoicePdf(Invoice invoice) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 36, 36, 36, 36);
        PdfWriter.getInstance(document, out);
        document.open();

        Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, Color.DARK_GRAY);
        Font subHeaderFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.BLACK);
        Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);
        Font boldFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.BLACK);

        // Header
        Paragraph title = new Paragraph("TAX INVOICE (GST)", titleFont);
        title.setAlignment(Element.ALIGN_RIGHT);
        document.add(title);

        Paragraph seller = new Paragraph(
                "DUROZEN TECHNOLOGIES PRIVATE LIMITED\n"
                        + "CIN: U62090TZ2026PTC038755\n"
                        + "Su. Masan Complex, Second Floor, N. Pudhupatti,\n"
                        + "Trichy Highways, Namakkal - 637 020, Tamil Nadu, India\n"
                        + "Seller State: Tamil Nadu (Code: 33)",
                normalFont
        );
        seller.setSpacingAfter(12);
        document.add(seller);

        // Invoice & Customer Info Table
        PdfPTable metaTable = new PdfPTable(2);
        metaTable.setWidthPercentage(100);
        metaTable.setSpacingAfter(14);

        PdfPCell billTo = new PdfPCell();
        billTo.setPadding(8);
        billTo.addElement(new Paragraph("Billed To:", subHeaderFont));
        billTo.addElement(new Paragraph(invoice.getBillingName(), boldFont));
        billTo.addElement(new Paragraph("Address: " + (invoice.getBillingAddress() != null ? invoice.getBillingAddress() : "N/A"), normalFont));
        billTo.addElement(new Paragraph("Place of Supply: " + (invoice.getPlaceOfSupply() != null ? invoice.getPlaceOfSupply() : "N/A"), normalFont));
        billTo.addElement(new Paragraph("GSTIN: " + (invoice.getGstin() != null && !invoice.getGstin().isBlank() ? invoice.getGstin() : "Unregistered / B2C"), normalFont));

        PdfPCell invMeta = new PdfPCell();
        invMeta.setPadding(8);
        invMeta.addElement(new Paragraph("Invoice Details:", subHeaderFont));
        invMeta.addElement(new Paragraph("Invoice No: " + invoice.getInvoiceNumber(), boldFont));
        invMeta.addElement(new Paragraph("Invoice Date: " + invoice.getInvoiceDate().format(DATE_FMT), normalFont));
        if (invoice.getDueDate() != null) {
            invMeta.addElement(new Paragraph("Due Date: " + invoice.getDueDate().format(DATE_FMT), normalFont));
        }
        invMeta.addElement(new Paragraph("Status: " + invoice.getStatus().name(), boldFont));

        metaTable.addCell(billTo);
        metaTable.addCell(invMeta);
        document.add(metaTable);

        // Line Items Table
        PdfPTable itemTable = new PdfPTable(new float[]{4.5f, 1.5f, 1.5f, 2.5f});
        itemTable.setWidthPercentage(100);
        itemTable.setSpacingAfter(14);

        addHeaderCell(itemTable, "Subscription Description", boldFont);
        addHeaderCell(itemTable, "SAC Code", boldFont);
        addHeaderCell(itemTable, "Cycle", boldFont);
        addHeaderCell(itemTable, "Taxable Value (" + invoice.getCurrency() + ")", boldFont);

        String planName = invoice.getSubscription().getPlan().getPlanName();
        String cycle = invoice.getSubscription().getBillingCycle().name();

        itemTable.addCell(createCell("DUROZEN WORKPULSE - " + planName, normalFont, Element.ALIGN_LEFT));
        itemTable.addCell(createCell("998314", normalFont, Element.ALIGN_CENTER));
        itemTable.addCell(createCell(cycle, normalFont, Element.ALIGN_CENTER));
        itemTable.addCell(createCell(invoice.getTaxableAmount().toPlainString(), normalFont, Element.ALIGN_RIGHT));

        document.add(itemTable);

        // Tax Breakdown Table
        PdfPTable taxTable = new PdfPTable(new float[]{7f, 3f});
        taxTable.setWidthPercentage(100);

        taxTable.addCell(createCell("Taxable Amount", boldFont, Element.ALIGN_RIGHT));
        taxTable.addCell(createCell(invoice.getCurrency() + " " + invoice.getTaxableAmount().toPlainString(), normalFont, Element.ALIGN_RIGHT));

        if (invoice.getIgstAmount() != null && invoice.getIgstAmount().signum() > 0) {
            taxTable.addCell(createCell("IGST (18%)", normalFont, Element.ALIGN_RIGHT));
            taxTable.addCell(createCell(invoice.getCurrency() + " " + invoice.getIgstAmount().toPlainString(), normalFont, Element.ALIGN_RIGHT));
        } else {
            taxTable.addCell(createCell("CGST (9%)", normalFont, Element.ALIGN_RIGHT));
            taxTable.addCell(createCell(invoice.getCurrency() + " " + invoice.getCgstAmount().toPlainString(), normalFont, Element.ALIGN_RIGHT));

            taxTable.addCell(createCell("SGST (9%)", normalFont, Element.ALIGN_RIGHT));
            taxTable.addCell(createCell(invoice.getCurrency() + " " + invoice.getSgstAmount().toPlainString(), normalFont, Element.ALIGN_RIGHT));
        }

        taxTable.addCell(createCell("Total GST", boldFont, Element.ALIGN_RIGHT));
        taxTable.addCell(createCell(invoice.getCurrency() + " " + invoice.getTotalTax().toPlainString(), boldFont, Element.ALIGN_RIGHT));

        taxTable.addCell(createCell("Grand Total (Paid)", subHeaderFont, Element.ALIGN_RIGHT));
        taxTable.addCell(createCell(invoice.getCurrency() + " " + invoice.getTotalAmount().toPlainString(), subHeaderFont, Element.ALIGN_RIGHT));

        document.add(taxTable);

        Paragraph footer = new Paragraph(
                "\nThis is a computer-generated GST tax invoice issued by Durozen Technologies Private Limited.",
                normalFont
        );
        footer.setSpacingBefore(16);
        document.add(footer);

        document.close();
        return out.toByteArray();
    }

    private void addHeaderCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(new Color(235, 240, 245));
        cell.setPadding(6);
        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
        table.addCell(cell);
    }

    private PdfPCell createCell(String text, Font font, int alignment) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setPadding(6);
        cell.setHorizontalAlignment(alignment);
        return cell;
    }
}