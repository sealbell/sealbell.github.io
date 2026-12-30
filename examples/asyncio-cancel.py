"""Six controlled schedules for CPython 3.12.14. Run with python asyncio-cancel.py.

No I/O outside stdout. The blocking wait in 'gap' is a test barrier only.
Each run uses its own event loop and a single worker in its default executor.
"""
import asyncio
import io
import threading
from concurrent.futures import ThreadPoolExecutor


def wait_for_gate(gate):
    if not gate.wait(timeout=10):
        raise TimeoutError("test gate did not open")


class ObservedPool(ThreadPoolExecutor):
    def __init__(self):
        super().__init__(max_workers=1)
        self.submitted = asyncio.Event()
        self.job = None

    def hold_slot(self, gate):
        # Keep the probe for the actual to_thread call.
        return super().submit(wait_for_gate, gate)

    def submit(self, fn, /, *args, **kwargs):
        self.job = super().submit(fn, *args, **kwargs)
        self.submitted.set()  # submit() runs on the loop thread here.
        return self.job


def state(future):
    if future is None:
        return "-"
    if future.cancelled():
        return "cancelled"
    if future.done():
        return "done"
    if future.running():
        return "running"
    return "pending"


async def run_case(case):
    loop = asyncio.get_running_loop()
    pool = ObservedPool()
    loop.set_default_executor(pool)
    free_slot, release, stop = (threading.Event() for _ in range(3))
    entered = threading.Event()
    started = asyncio.Event()
    buf = io.BytesIO()
    blocker = None

    def write():
        entered.set()
        loop.call_soon_threadsafe(started.set)
        wait_for_gate(release)
        if stop.is_set():
            return "stopped"
        buf.write(b"OK")
        return "wrote"

    if case in ("queued", "gap"):
        blocker = pool.hold_slot(free_slot)
    task = asyncio.create_task(asyncio.to_thread(write))
    try:
        if case in ("queued", "gap"):
            await asyncio.wait_for(pool.submitted.wait(), timeout=5)
        elif case != "before":
            await asyncio.wait_for(started.wait(), timeout=5)

        if case == "normal":
            release.set()
        else:
            task.cancel()
            if case == "gap":
                # Deliberately hold the loop until the worker enters write().
                # The callback forwarding cancellation cannot run yet.
                free_slot.set()
                wait_for_gate(entered)

        try:
            await task
        except asyncio.CancelledError:
            if case == "coop":
                stop.set()
        at_await = state(pool.job)
    finally:
        free_slot.set()
        release.set()

    return task.cancelled(), at_await, pool.job, blocker, buf


def observe(case):
    # asyncio.run closes the default executor before we inspect the buffer.
    cancelled, at_await, job, blocker, buf = asyncio.run(run_case(case))
    if blocker is not None:
        blocker.result(timeout=0)
    result = state(job) if job is None or job.cancelled() else job.result(timeout=0)
    return cancelled, at_await, result, buf.getvalue()


if __name__ == "__main__":
    expected = {
        "running": (True, "running", "wrote", b"OK"),
        "queued":  (True, "cancelled", "cancelled", b""),
        "gap":     (True, "running", "wrote", b"OK"),
        "before":  (True, "-", "-", b""),
        "coop":    (True, "running", "stopped", b""),
        "normal":  (False, "done", "wrote", b"OK"),
    }
    print("case     task.cancelled()  C at await   outcome     buffer")
    for case, wanted in expected.items():
        observed = observe(case)
        assert observed == wanted, (case, observed, wanted)
        flag, phase, result, data = observed
        print(f"{case:8} {str(flag):17} {phase:12} {result:11} {data!r}")
