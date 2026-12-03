import math, struct, wave, sys
path = sys.argv[1]
rate = 16000
seconds = 1.6
with wave.open(path, "w") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
    frames = bytearray()
    for i in range(int(rate * seconds)):
        v = int(12000 * math.sin(2 * math.pi * 440 * i / rate))
        frames += struct.pack("<h", v)
    w.writeframes(bytes(frames))
print("ok", path)
