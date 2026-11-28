package com.learnpulse.backend.service;

import com.learnpulse.backend.ai.PromptManager;
import com.learnpulse.backend.ai.StructuredAiOutputParser;
import com.learnpulse.backend.config.AiLimitsConstants;
import com.learnpulse.backend.dto.DailyScheduleDto;
import com.learnpulse.backend.dto.StudyPlanRequest;
import com.learnpulse.backend.dto.StudyPlanResponse;
import com.learnpulse.backend.dto.TaskDto;
import com.learnpulse.backend.entity.User;
import com.learnpulse.backend.exception.ApiException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.ChatClient;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
public class StudyPlanService {

    private final ChatClient chatClient;
    private final PromptManager promptManager;
    private final StructuredAiOutputParser structuredParser;
    private final AiTelemetryService aiTelemetryService;

    @org.springframework.beans.factory.annotation.Autowired
    public StudyPlanService(ChatClient chatClient,
                            PromptManager promptManager,
                            StructuredAiOutputParser structuredParser,
                            @org.springframework.beans.factory.annotation.Autowired(required = false) AiTelemetryService aiTelemetryService) {
        this.chatClient = chatClient;
        this.promptManager = promptManager;
        this.structuredParser = structuredParser;
        this.aiTelemetryService = aiTelemetryService;
    }

    public StudyPlanService(ChatClient chatClient,
                            PromptManager promptManager,
                            StructuredAiOutputParser structuredParser) {
        this(chatClient, promptManager, structuredParser, null);
    }

    public StudyPlanResponse generateStudyPlan(User currentUser, StudyPlanRequest request) {
        if (currentUser == null) {
            throw new ApiException("Authentication required to generate study plan.", HttpStatus.UNAUTHORIZED);
        }

        if (request == null) {
            throw new ApiException("Study plan request body is required.", HttpStatus.BAD_REQUEST);
        }

        LocalDate examDate = request.getExamDate();
        if (examDate == null) {
            throw new ApiException("Exam date is required.", HttpStatus.BAD_REQUEST);
        }

        LocalDate today = LocalDate.now();
        if (!examDate.isAfter(today)) {
            throw new ApiException("Exam date must be in the future (after today: " + today + ").", HttpStatus.BAD_REQUEST);
        }

        List<String> subjects = request.getSubjects();
        if (CollectionUtils.isEmpty(subjects)) {
            throw new ApiException("At least one subject is required for study plan generation.", HttpStatus.BAD_REQUEST);
        }

        if (subjects.size() > AiLimitsConstants.MAX_STUDY_PLAN_SUBJECTS) {
            throw new ApiException("Subjects list exceeds maximum allowed limit of " + AiLimitsConstants.MAX_STUDY_PLAN_SUBJECTS + " subjects.", HttpStatus.BAD_REQUEST);
        }

        Double availableHours = request.getAvailableHoursPerDay();
        if (availableHours == null || availableHours < 1.0 || availableHours > 16.0) {
            throw new ApiException("Available study hours per day must be between 1.0 and 16.0 hours.", HttpStatus.BAD_REQUEST);
        }

        // Deterministically calculate days remaining in backend code (cap to 5 milestone days for sub-35s CPU inference)
        long daysRemaining = ChronoUnit.DAYS.between(today, examDate);
        long planningDays = Math.min(daysRemaining, 5);
        log.info("Student {} generating study plan for exam date {} ({} days remaining, planning {} days), subjects: {}, available hours/day: {}",
                currentUser.getEmail(), examDate, daysRemaining, planningDays, subjects, availableHours);

        Prompt prompt = promptManager.buildStudyPlanPrompt(examDate.toString(), planningDays, subjects, availableHours);
        String rawOutput;
        Instant startTime = Instant.now();
        try {
            org.springframework.ai.chat.ChatResponse response = chatClient.call(prompt);
            rawOutput = (response != null && response.getResult() != null && response.getResult().getOutput() != null)
                    ? response.getResult().getOutput().getContent()
                    : null;
            int promptTokens;
            int compTokens;
            String provenance;
            if (response != null && response.getMetadata() != null && response.getMetadata().getUsage() != null
                    && response.getMetadata().getUsage().getPromptTokens() != null && response.getMetadata().getUsage().getPromptTokens() > 0) {
                promptTokens = response.getMetadata().getUsage().getPromptTokens().intValue();
                compTokens = response.getMetadata().getUsage().getGenerationTokens() != null ? response.getMetadata().getUsage().getGenerationTokens().intValue() : 0;
                provenance = "PROVIDER_REPORTED";
            } else {
                promptTokens = 50;
                compTokens = (rawOutput != null) ? Math.max(1, rawOutput.length() / 4) : 0;
                provenance = "LOCAL_ESTIMATION";
            }
            if (aiTelemetryService != null) {
                aiTelemetryService.recordOperation("STUDY_PLANNER", "qwen2.5-coder:7b", currentUser, startTime, Instant.now(), "SUCCESS", promptTokens, compTokens, provenance, null);
            }
        } catch (Exception ex) {
            log.error("Ollama/ChatClient invocation failed for study planner: {}", ex.getMessage(), ex);
            if (aiTelemetryService != null) {
                aiTelemetryService.recordOperation("STUDY_PLANNER", "qwen2.5-coder:7b", currentUser, startTime, Instant.now(), "FAILED", 50, 0, "LOCAL_ESTIMATION", ex.getMessage());
            }
            throw new ApiException("The AI study planner service is currently offline or unreachable. Please try again later.", HttpStatus.SERVICE_UNAVAILABLE);
        }

        // Parse and validate initial multi-day LLM output; fall back to bounded per-day recovery if parsing or hour-limit fails
        StudyPlanResponse responsePlan = null;
        try {
            responsePlan = structuredParser.parseAndValidate(rawOutput, StudyPlanResponse.class);
        } catch (Exception parseEx) {
            log.warn("StudyPlanService: Initial multi-day parse failed ({}); falling back to bounded per-day generation", parseEx.getMessage());
            responsePlan = new StudyPlanResponse();
            responsePlan.setPlan(new ArrayList<>());
        }

        // Ensure exact requested planningDays count and enforce daily hour limit on every day via bounded recovery
        ensureRequestedPlanningDays(responsePlan, today, (int) planningDays, subjects, availableHours);

        // Populate deterministic backend calculated fields
        responsePlan.setExamDate(examDate);
        responsePlan.setDaysRemaining(daysRemaining);
        responsePlan.setAvailableHoursPerDay(availableHours);

        // Final deterministic validation: Day count == planningDays & daily hours <= availableHoursPerDay
        validateStudyPlanHours(responsePlan, availableHours, (int) planningDays);

        return responsePlan;
    }

    private boolean hasValidTopics(DailyScheduleDto day) {
        if (day == null || CollectionUtils.isEmpty(day.getTasks())) {
            return false;
        }
        for (TaskDto task : day.getTasks()) {
            if (task == null
                    || task.getSubject() == null || task.getSubject().trim().isEmpty()
                    || task.getTopic() == null || task.getTopic().trim().isEmpty()) {
                return false;
            }
        }
        return true;
    }

    /**
     * Deterministically allocates the requested daily hours across the day's tasks
     * in 0.1-hour increments so the sum never exceeds {@code availableHoursPerDay}.
     */
    private void allocateDailyHoursDeterministically(DailyScheduleDto day, double availableHoursPerDay) {
        List<TaskDto> tasks = day.getTasks();
        int totalTenths = Math.max(1, (int) Math.round(availableHoursPerDay * 10.0));
        if (tasks.size() > totalTenths) {
            tasks = new ArrayList<>(tasks.subList(0, totalTenths));
            day.setTasks(tasks);
        }
        int count = tasks.size();
        int baseTenths = totalTenths / count;
        int remainderTenths = totalTenths % count;
        for (int i = 0; i < count; i++) {
            int taskTenths = baseTenths + (i < remainderTenths ? 1 : 0);
            tasks.get(i).setHours(taskTenths / 10.0);
        }
    }

    /**
     * Ensures the study plan contains exactly {@code planningDays} valid daily schedules starting tomorrow.
     * Allocates daily hours deterministically in Java and generates any missing days via bounded LLM calls.
     */
    private void ensureRequestedPlanningDays(StudyPlanResponse responsePlan,
                                             LocalDate today,
                                             int planningDays,
                                             List<String> subjects,
                                             double availableHours) {
        List<String> targetDates = new ArrayList<>();
        for (int i = 1; i <= planningDays; i++) {
            targetDates.add(today.plusDays(i).toString());
        }

        Map<String, DailyScheduleDto> byDate = new LinkedHashMap<>();
        List<DailyScheduleDto> extras = new ArrayList<>();
        if (responsePlan != null && responsePlan.getPlan() != null) {
            for (DailyScheduleDto item : responsePlan.getPlan()) {
                if (!hasValidTopics(item)) {
                    continue;
                }
                allocateDailyHoursDeterministically(item, availableHours);
                if (item.getDate() != null && targetDates.contains(item.getDate()) && !byDate.containsKey(item.getDate())) {
                    byDate.put(item.getDate(), item);
                } else {
                    extras.add(item);
                }
            }
        }

        final int maxDayAttempts = 3;
        int extraIdx = 0;
        List<DailyScheduleDto> completed = new ArrayList<>();
        for (int i = 0; i < targetDates.size(); i++) {
            String targetDate = targetDates.get(i);
            DailyScheduleDto schedule = byDate.get(targetDate);
            if (schedule == null && extraIdx < extras.size()) {
                schedule = extras.get(extraIdx++);
                schedule.setDate(targetDate);
            }
            if (schedule == null) {
                log.info("StudyPlanService: Generating day {} ({}) via bounded per-day LLM recovery", i + 1, targetDate);
                List<String> rotated = List.of(
                        subjects.get(i % subjects.size()),
                        subjects.get((i + 1) % subjects.size())
                );
                for (int attempt = 1; attempt <= maxDayAttempts; attempt++) {
                    Prompt dayPrompt = promptManager.buildSingleDayStudyPlanPrompt(
                            LocalDate.parse(targetDate), rotated, availableHours, i + 1, null);
                    try {
                        org.springframework.ai.chat.ChatResponse dayResp = chatClient.call(dayPrompt);
                        String dayRaw = (dayResp != null && dayResp.getResult() != null && dayResp.getResult().getOutput() != null)
                                ? dayResp.getResult().getOutput().getContent()
                                : null;
                        DailyScheduleDto candidate = structuredParser.parseAndValidate(dayRaw, DailyScheduleDto.class);
                        if (hasValidTopics(candidate)) {
                            candidate.setDate(targetDate);
                            allocateDailyHoursDeterministically(candidate, availableHours);
                            schedule = candidate;
                            log.info("StudyPlanService: Date {} attempt {}/{} succeeded (allocated={}h)",
                                    targetDate, attempt, maxDayAttempts, availableHours);
                            break;
                        }
                        log.warn("StudyPlanService: Date {} attempt {}/{} returned missing/blank topics; retrying",
                                targetDate, attempt, maxDayAttempts);
                    } catch (Exception ex) {
                        log.warn("StudyPlanService: Date {} attempt {}/{} failed ({}); retrying",
                                targetDate, attempt, maxDayAttempts, ex.getMessage());
                    }
                }
                if (schedule == null) {
                    throw new ApiException("AI failed to generate valid study topics for day " + targetDate + ".",
                            HttpStatus.INTERNAL_SERVER_ERROR);
                }
            }
            completed.add(schedule);
        }

        if (responsePlan != null) {
            responsePlan.setPlan(completed);
        }
    }

    /**
     * Deterministically validates that the plan contains the expected day count and that
     * daily allocated task hours do not exceed available study hours per day.
     */
    private void validateStudyPlanHours(StudyPlanResponse responsePlan, double maxAvailableHoursPerDay, int expectedDays) {
        if (responsePlan == null || CollectionUtils.isEmpty(responsePlan.getPlan())) {
            throw new ApiException("Generated study plan schedule contains no daily plan items.", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        if (responsePlan.getPlan().size() != expectedDays) {
            throw new ApiException("AI generated study plan contained " + responsePlan.getPlan().size() +
                    " days instead of the requested " + expectedDays + " days.", HttpStatus.INTERNAL_SERVER_ERROR);
        }

        for (DailyScheduleDto dailySchedule : responsePlan.getPlan()) {
            if (dailySchedule == null || CollectionUtils.isEmpty(dailySchedule.getTasks())) {
                continue;
            }

            double totalAllocatedHours = 0.0;
            for (TaskDto task : dailySchedule.getTasks()) {
                if (task == null || task.getHours() == null || task.getHours() < 0) {
                    throw new ApiException("Study plan contains invalid or negative task hours.", HttpStatus.INTERNAL_SERVER_ERROR);
                }
                totalAllocatedHours += task.getHours();
            }

            // If total allocated task hours exceed available daily limit, reject invalid AI plan
            if (totalAllocatedHours > maxAvailableHoursPerDay + 0.01) {
                log.error("Study plan business rule violation on date {}: allocated hours ({}) exceeded available daily limit ({})",
                        dailySchedule.getDate(), totalAllocatedHours, maxAvailableHoursPerDay);
                throw new ApiException("AI generated study plan exceeded daily available study hours limit (" +
                        totalAllocatedHours + "h allocated vs " + maxAvailableHoursPerDay + "h limit on date " + dailySchedule.getDate() + ").",
                        HttpStatus.INTERNAL_SERVER_ERROR);
            }
        }
    }
}
