import cron, { ScheduledTask } from "node-cron";
import { archiveOldOrders } from "../services/archive.service";
import { logger } from "../utils/logger";

const ARCHIVE_CRON = "0 9 * * *"; // every day at 09:00
const ARCHIVE_TZ = "Asia/Kolkata";
const ARCHIVE_DAYS_OLD = 30;

let task: ScheduledTask | null = null;

export function startArchiveScheduler(): void {
  if (task) return;

  if (!cron.validate(ARCHIVE_CRON)) {
    logger.error("archive_cron_invalid", { expression: ARCHIVE_CRON });
    return;
  }

  task = cron.schedule(
    ARCHIVE_CRON,
    async () => {
      logger.info("archive_job_started", {
        daysOld: ARCHIVE_DAYS_OLD,
        timezone: ARCHIVE_TZ,
      });

      try {
        const result = await archiveOldOrders(ARCHIVE_DAYS_OLD);
        logger.info("archive_job_completed", result);
      } catch (err) {
        logger.error("archive_job_failed", {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    },
    { timezone: ARCHIVE_TZ }
  );

  logger.info("archive_scheduler_started", {
    expression: ARCHIVE_CRON,
    timezone: ARCHIVE_TZ,
    daysOld: ARCHIVE_DAYS_OLD,
  });
}

export function stopArchiveScheduler(): void {
  if (!task) return;
  task.stop();
  task = null;
  logger.info("archive_scheduler_stopped");
}
