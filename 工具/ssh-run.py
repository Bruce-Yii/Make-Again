"""在 vivic 工作区里找到的服务器上执行只读命令。

密码不写进任何文件、不打印：运行时从 work/check-live-b1.py 里读出常量。
用法：python ssh-run.py "命令1" "命令2" ...
"""
import re
import sys
from pathlib import Path

import paramiko

CRED_FILE = Path(r"D:\12412\CodexWorkspace\10-projects\vivic\work\check-live-b1.py")
src = CRED_FILE.read_text(encoding="utf-8", errors="ignore")

def grab(name: str) -> str:
    m = re.search(rf'^{name}\s*=\s*["\']([^"\']+)["\']', src, re.M)
    if not m:
        raise SystemExit(f"没找到 {name}")
    return m.group(1)

HOST, USER, PASSWORD = grab("HOST"), grab("USER"), grab("PASSWORD")

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(HOST, username=USER, password=PASSWORD, timeout=30)

for command in sys.argv[1:]:
    print(f"\n===== $ {command} =====")
    stdin, stdout, stderr = client.exec_command(command, timeout=120)
    out = stdout.read().decode("utf-8", "replace").strip()
    err = stderr.read().decode("utf-8", "replace").strip()
    if out:
        print(out[:4000])
    if err:
        print("[stderr] " + err[:1000])

client.close()
