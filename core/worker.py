import time
from urllib.request import Request, urlopen
from urllib.error import URLError

url = "http://192.168.2.163:8000/api/worker/heartbeat"

while True:
    try:
        request = Request(url, method="POST", data=b"")
        with urlopen(request, timeout=5):
            print("Verbunden")
    except URLError:
        print("Mini-PC nicht erreichbar")

    time.sleep(10)