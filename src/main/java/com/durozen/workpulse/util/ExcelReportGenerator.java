
package com.durozen.workpulse.util;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;

import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.lang.reflect.RecordComponent;
import java.util.List;

@Component
public class ExcelReportGenerator {

    public byte[] generateExcel(
            String sheetName,
            List<?> data) throws Exception {

        try (Workbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output =
                     new ByteArrayOutputStream()) {

            Sheet sheet = workbook.createSheet(
                    sheetName.length() > 31
                            ? sheetName.substring(0, 31)
                            : sheetName
            );

            CellStyle headerStyle =
                    workbook.createCellStyle();

            Font headerFont = workbook.createFont();

            headerFont.setBold(true);

            headerStyle.setFont(headerFont);

            headerStyle.setFillForegroundColor(
                    IndexedColors.GREY_25_PERCENT.getIndex()
            );

            headerStyle.setFillPattern(
                    FillPatternType.SOLID_FOREGROUND
            );

            if (data != null && !data.isEmpty()) {

                Object first = data.get(0);

                if (!first.getClass().isRecord()) {
                    throw new IllegalArgumentException(
                            "Report data must use Java records"
                    );
                }

                RecordComponent[] components =
                        first.getClass().getRecordComponents();

                Row headerRow = sheet.createRow(0);

                for (int i = 0; i < components.length; i++) {

                    Cell cell = headerRow.createCell(i);

                    cell.setCellValue(
                            components[i].getName()
                    );

                    cell.setCellStyle(headerStyle);
                }

                int rowNumber = 1;

                for (Object record : data) {

                    Row row = sheet.createRow(rowNumber++);

                    for (int i = 0; i < components.length; i++) {

                        Object value;

                        try {
                            value = components[i]
                                    .getAccessor()
                                    .invoke(record);
                        } catch (Exception exception) {
                            value = "";
                        }

                        Cell cell = row.createCell(i);

                        if (value == null) {
                            cell.setBlank();
                        } else if (value instanceof Number number) {
                            cell.setCellValue(
                                    number.doubleValue()
                            );
                        } else if (value instanceof Boolean bool) {
                            cell.setCellValue(bool);
                        } else {
                            cell.setCellValue(value.toString());
                        }
                    }
                }

                for (int i = 0; i < components.length; i++) {
                    sheet.autoSizeColumn(i);
                }

            } else {
                Row row = sheet.createRow(0);
                row.createCell(0).setCellValue(
                        "No records found"
                );
            }

            workbook.write(output);

            return output.toByteArray();
        }
    }
}
