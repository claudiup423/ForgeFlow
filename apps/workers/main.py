"""ForgeFlow Worker - Redis-based job runner for background tasks."""

import asyncio
import json
import os
import signal
import logging
from typing import Any

import redis.asyncio as redis

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")
QUEUE_NAME = "forgeflow:jobs"
SHUTDOWN = False


async def handle_export_job(payload: dict[str, Any]) -> dict[str, Any]:
    """Process a level export job."""
    level_id = payload["level_id"]
    version_id = payload["version_id"]
    export_format = payload["format"]

    logger.info(f"Processing export job: level={level_id}, version={version_id}, format={export_format}")

    # Export processing logic would go here
    # For V1, the export is handled synchronously in the API
    # This worker handles async/heavy exports (e.g., GLB generation)

    return {
        "status": "completed",
        "level_id": level_id,
        "version_id": version_id,
        "format": export_format,
    }


async def handle_validation_job(payload: dict[str, Any]) -> dict[str, Any]:
    """Process a level validation job."""
    level_id = payload["level_id"]
    version_id = payload["version_id"]

    logger.info(f"Processing validation job: level={level_id}, version={version_id}")

    return {
        "status": "completed",
        "level_id": level_id,
        "version_id": version_id,
    }


JOB_HANDLERS = {
    "export": handle_export_job,
    "validation": handle_validation_job,
}


async def process_job(job_data: str) -> None:
    """Parse and dispatch a job to the appropriate handler."""
    try:
        job = json.loads(job_data)
        job_type = job.get("type")
        payload = job.get("payload", {})
        job_id = job.get("id", "unknown")

        handler = JOB_HANDLERS.get(job_type)
        if handler is None:
            logger.error(f"Unknown job type: {job_type} (job_id={job_id})")
            return

        logger.info(f"Starting job {job_id} (type={job_type})")
        result = await handler(payload)
        logger.info(f"Completed job {job_id}: {result}")

    except json.JSONDecodeError:
        logger.error(f"Invalid job JSON: {job_data[:200]}")
    except Exception:
        logger.exception("Job processing failed")


async def worker_loop() -> None:
    """Main worker loop - pull jobs from Redis queue."""
    global SHUTDOWN

    client = redis.from_url(REDIS_URL, decode_responses=True)

    try:
        await client.ping()
        logger.info(f"Connected to Redis at {REDIS_URL}")
    except redis.ConnectionError:
        logger.error(f"Cannot connect to Redis at {REDIS_URL}")
        return

    logger.info(f"Worker started. Listening on queue: {QUEUE_NAME}")

    try:
        while not SHUTDOWN:
            try:
                result = await client.brpop(QUEUE_NAME, timeout=1)
                if result is not None:
                    _, job_data = result
                    await process_job(job_data)
            except redis.ConnectionError:
                logger.warning("Redis connection lost, reconnecting in 5s...")
                await asyncio.sleep(5)
    finally:
        await client.aclose()
        logger.info("Worker shut down.")


def handle_shutdown(sig: int, frame: Any) -> None:
    """Handle shutdown signals gracefully."""
    global SHUTDOWN
    logger.info(f"Received signal {sig}, shutting down...")
    SHUTDOWN = True


if __name__ == "__main__":
    signal.signal(signal.SIGINT, handle_shutdown)
    signal.signal(signal.SIGTERM, handle_shutdown)
    asyncio.run(worker_loop())
