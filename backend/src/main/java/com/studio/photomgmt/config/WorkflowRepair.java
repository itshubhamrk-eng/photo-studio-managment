package com.studio.photomgmt.config;

import com.studio.photomgmt.service.WorkflowService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Brings bookings saved before status and workflow were connected back in step. Does nothing once they agree. */
@Component
@RequiredArgsConstructor
@Slf4j
public class WorkflowRepair implements ApplicationRunner {

    private final WorkflowService workflowService;

    @Override
    public void run(ApplicationArguments args) {
        try {
            int repaired = workflowService.repairMismatches();
            if (repaired > 0) log.info("WorkflowRepair: aligned {} booking(s)", repaired);
        } catch (Exception e) {
            log.error("WorkflowRepair failed; bookings left as they were", e);
        }
    }
}
