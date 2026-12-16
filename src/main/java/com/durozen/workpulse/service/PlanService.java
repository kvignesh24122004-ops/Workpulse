
package com.durozen.workpulse.service;

import com.durozen.workpulse.dto.PlanRequest;
import com.durozen.workpulse.dto.PlanResponse;
import com.durozen.workpulse.entity.Plan;
import com.durozen.workpulse.repository.PlanRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
public class PlanService {

    private final PlanRepository planRepository;

    public PlanService(PlanRepository planRepository) {
        this.planRepository = planRepository;
    }

    // CREATE PLAN
    @Transactional
    public PlanResponse createPlan(PlanRequest request) {

        String code = normalizeCode(request.planCode());

        if (planRepository.existsByPlanCode(code)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Plan code already exists"
            );
        }

        Plan plan = new Plan();

        mapRequestToEntity(request, plan);

        plan.setPlanCode(code);
        plan.setActive(true);

        Plan savedPlan = planRepository.save(plan);

        return mapToResponse(savedPlan);
    }

    // GET ALL PLANS
    @Transactional(readOnly = true)
    public List<PlanResponse> getAllPlans() {

        return planRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // GET ACTIVE PLANS
    @Transactional(readOnly = true)
    public List<PlanResponse> getActivePlans() {

        return planRepository.findByActiveTrue()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // GET INACTIVE PLANS
    @Transactional(readOnly = true)
    public List<PlanResponse> getInactivePlans() {

        return planRepository.findByActiveFalse()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // GET PLAN BY ID
    @Transactional(readOnly = true)
    public PlanResponse getPlanById(Long id) {

        Plan plan = findPlan(id);

        return mapToResponse(plan);
    }

    // UPDATE PLAN
    @Transactional
    public PlanResponse updatePlan(
            Long id,
            PlanRequest request) {

        Plan plan = findPlan(id);

        String code = normalizeCode(request.planCode());

        if (planRepository.existsByPlanCodeAndIdNot(
                code, id)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Another plan already uses this code"
            );
        }

        mapRequestToEntity(request, plan);

        plan.setPlanCode(code);

        Plan updatedPlan = planRepository.save(plan);

        return mapToResponse(updatedPlan);
    }

    // ACTIVATE PLAN
    @Transactional
    public PlanResponse activatePlan(Long id) {

        Plan plan = findPlan(id);

        plan.setActive(true);

        return mapToResponse(
                planRepository.save(plan)
        );
    }

    // DEACTIVATE PLAN
    @Transactional
    public PlanResponse deactivatePlan(Long id) {

        Plan plan = findPlan(id);

        plan.setActive(false);

        return mapToResponse(
                planRepository.save(plan)
        );
    }

    // FIND PLAN
    private Plan findPlan(Long id) {

        return planRepository.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Plan not found with ID: " + id
                        )
                );
    }

    // MAP REQUEST TO ENTITY
    private void mapRequestToEntity(
            PlanRequest request,
            Plan plan) {

        plan.setPlanName(request.planName().trim());

        plan.setDescription(request.description());

        plan.setMonthlyPrice(request.monthlyPrice());

        plan.setAnnualPrice(request.annualPrice());

        plan.setCurrency(
                request.currency().toUpperCase(Locale.ROOT)
        );

        plan.setEmployeeLimit(request.employeeLimit());

        plan.setTrialDays(request.trialDays());
    }

    // MAP ENTITY TO RESPONSE
    private PlanResponse mapToResponse(Plan plan) {

        return new PlanResponse(

                plan.getId(),

                plan.getPlanName(),

                plan.getPlanCode(),

                plan.getDescription(),

                plan.getMonthlyPrice(),

                plan.getAnnualPrice(),

                plan.getCurrency(),

                plan.getEmployeeLimit(),

                plan.getTrialDays(),

                plan.getActive(),

                plan.getCreatedAt(),

                plan.getUpdatedAt()
        );
    }

    private String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }
}
