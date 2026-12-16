
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.HolidayRequest;
import com.durozen.workpulse.entity.Holiday;
import com.durozen.workpulse.repository.HolidayRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
public class HolidayService {

    private final HolidayRepository repository;

    public HolidayService(HolidayRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public Holiday create(
            Long companyId,
            HolidayRequest request) {

        if (request.holidayDate().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Holiday date cannot be in the past");
        }

        if (repository.findAllByCompanyIdOrderByHolidayDateAsc(
                companyId).stream().anyMatch(h ->
                h.getHolidayDate().equals(request.holidayDate()))) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A holiday already exists on this date");
        }

        Holiday holiday = new Holiday();

        holiday.setCompanyId(companyId);
        holiday.setHolidayName(request.holidayName());
        holiday.setHolidayDate(request.holidayDate());
        holiday.setDescription(request.description());

        return repository.save(holiday);
    }

    public List<Holiday> getAll(Long companyId) {
        return repository.findAllByCompanyIdOrderByHolidayDateAsc(
                companyId);
    }
}
