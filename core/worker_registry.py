import time

last_heartbeat = None

def heartbeat():
    global last_heartbeat
    last_heartbeat = time.monotonic()

def is_online():
    return (last_heartbeat is not None
            and time.monotonic() - last_heartbeat < 30)