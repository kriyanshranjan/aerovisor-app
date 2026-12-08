import cv2
import mediapipe as mp
import numpy as np
import math
import time
import threading
import pyttsx3

def speak(text):
    def run():
        try:
            eng = pyttsx3.init()
            eng.setProperty("rate", 180)
            eng.say(text)
            eng.runAndWait()
        except Exception:
            pass
    threading.Thread(target=run, daemon=True).start()

hands = mp.solutions.hands.Hands(max_num_hands=2, min_detection_confidence=0.7, min_tracking_confidence=0.7)
face_mesh = mp.solutions.face_mesh.FaceMesh(max_num_faces=1, refine_landmarks=True, min_detection_confidence=0.6)
pose = mp.solutions.pose.Pose(min_detection_confidence=0.6, min_tracking_confidence=0.6)

cap = cv2.VideoCapture(0)
cap.set(3, 960)
cap.set(4, 540)

THEMES = {
    "STANDBY": ((255, 220, 0), (255, 130, 0), (160, 80, 0), "BLEEDING EDGE // ONLINE", ""),
    "POWER": ((0, 50, 255), (0, 170, 255), (0, 20, 130), "MAXIMUM THRUST OVERDRIVE", "Maximum power engaged"),
    "SHIELD": ((255, 255, 120), (255, 190, 0), (150, 100, 0), "NANO-SHIELD MATRIX", "Nano shield deployed"),
    "TARGET": ((80, 255, 80), (0, 180, 0), (20, 90, 20), "MULTI-TARGET LOCK", "Targets acquired"),
    "ENERGY_BEAM": ((255, 0, 220), (255, 150, 255), (110, 0, 100), "ARC ENERGY CONDUIT", "Arc conduit online"),
    "UNIBEAM": ((0, 230, 255), (0, 110, 255), (0, 70, 140), "CHEST UNIBEAM OVERLOAD", "Warning. Chest unibeam firing"),
    "STEALTH": ((220, 50, 255), (140, 0, 200), (80, 0, 110), "NIGHT-OPS STEALTH CLOAK", "Stealth protocol active")
}

scan_y, scan_dir, radar_ang, ring_ang = 0, 1, 0, 0
prev_time, last_mode, shake, score = time.time(), "STANDBY", 0, 0
stealth_on, drone_mode, btn_cd = False, True, 0
drones = [[180, 140, 3, 2], [750, 180, -3, 2], [480, 110, 4, -2]]
blips = ((18, -22), (-28, 14), (10, 30), (-14, -24))
particles = []
speak("Bleeding Edge Mark Fifty online. All systems integrated, Kriyansh.")

def add_sparks(x, y, color, count=14):
    for _ in range(count):
        a, spd = np.random.uniform(0, 2 * math.pi), np.random.uniform(3, 11)
        particles.append([x, y, math.cos(a) * spd, math.sin(a) * spd, 15, color])

def detect_gesture(lm):
    tips = (4, 8, 12, 16, 20)
    f = [1 if lm[tips[0]][1] < lm[tips[0] - 1][1] else 0] + [1 if lm[tips[i]][2] < lm[tips[i] - 2][2] else 0 for i in range(1, 5)]
    pinch = math.hypot(lm[8][1] - lm[4][1], lm[8][2] - lm[4][2])
    total = f.count(1)
    if pinch < 35 and f[2] == 1:
        return "ENERGY_BEAM"
    if total == 0 or (total == 1 and f[0] == 1):
        return "POWER"
    if f[1] == 1 and f[2] == 1 and f[3] == 0 and f[4] == 0:
        return "TARGET"
    return "SHIELD" if total >= 4 else "STANDBY"

while cap.isOpened():
    ok, frame = cap.read()
    if not ok:
        break
    frame = cv2.flip(frame, 1)
    h, w, _ = frame.shape
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    h_res, f_res, p_res = hands.process(rgb), face_mesh.process(rgb), pose.process(rgb)

    mode, hand_list, finger_tips = "STANDBY", [], []
    if h_res.multi_hand_landmarks:
        for hl in h_res.multi_hand_landmarks:
            lm = [(i, int(p.x * w), int(p.y * h)) for i, p in enumerate(hl.landmark)]
            hand_list.append(lm)
            finger_tips.append((lm[8][1], lm[8][2]))
            mode = detect_gesture(lm)

    if len(hand_list) == 2 and math.hypot(hand_list[0][9][1] - hand_list[1][9][1], hand_list[0][9][2] - hand_list[1][9][2]) < 170:
        mode = "UNIBEAM"
    if stealth_on and mode == "STANDBY":
        mode = "STEALTH"

    if mode != last_mode:
        if THEMES[mode][4]: speak(THEMES[mode][4])
        if mode in ("POWER", "UNIBEAM"): shake = 8
        last_mode = mode

    c1, c2, tint, sym, _ = THEMES[mode]
    if stealth_on:
        edges = cv2.Canny(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY), 50, 130)
        frame = cv2.cvtColor(edges, cv2.COLOR_GRAY2BGR)
        frame[:, :, 0] = np.clip(frame[:, :, 0] * 1.5 + 40, 0, 255)
        frame[:, :, 2] = np.clip(frame[:, :, 2] * 1.2 + 20, 0, 255)
    else:
        cv2.addWeighted(np.full(frame.shape, tint, np.uint8), 0.26, frame, 0.74, 0, frame)

    for x in range(0, w, 120): cv2.line(frame, (x, 0), (x, h), c2, 1)
    for y in range(0, h, 120): cv2.line(frame, (0, y), (w, y), c2, 1)
    if p_res.pose_landmarks:
        plm = p_res.pose_landmarks.landmark
        cx, cy = int((plm[11].x + plm[12].x) * 0.5 * w), int((plm[11].y + plm[12].y) * 0.5 * h) + 45
        if 0 < cx < w and 0 < cy < h:
            cv2.circle(frame, (cx, cy), 32, c1, 2)
            cv2.circle(frame, (cx, cy), 14, (255, 255, 255), -1)
            for i in range(0, 360, 60): cv2.ellipse(frame, (cx, cy), (24, 24), 0, i + ring_ang * 2, i + ring_ang * 2 + 30, c2, 2)
            if mode == "UNIBEAM":
                cv2.circle(frame, (cx, cy), int(45 + 15 * abs(math.sin(time.time() * 15))), (0, 240, 255), -1)
                cv2.circle(frame, (cx, cy), 75, (255, 255, 255), 3)

    if f_res.multi_face_landmarks:
        flm = [(int(p.x * w), int(p.y * h)) for p in f_res.multi_face_landmarks[0].landmark]
        visor_idx = (10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109)
        cv2.polylines(frame, (np.array([flm[i] for i in visor_idx], np.int32),), True, c2, 1)
        for idx in (468, 473):
            ex, ey = flm[idx]
            cv2.circle(frame, (ex, ey), 15, c1, 1)
            cv2.ellipse(frame, (ex, ey), (21, 21), 0, ring_ang * 2, ring_ang * 2 + 110, (255, 255, 255), 2)
        if math.hypot(flm[13][0] - flm[14][0], flm[13][1] - flm[14][1]) > 18:
            cv2.putText(frame, "OPTICAL BEAM FIRING!", (flm[10][0] - 85, flm[10][1] - 20), 0, 0.5, (0, 60, 255), 2)
            tx, ty = (finger_tips[0] if finger_tips else (w // 2, h))
            for idx in (468, 473):
                cv2.line(frame, flm[idx], (tx, ty), (0, 50, 255), 6)
                cv2.line(frame, flm[idx], (tx, ty), (255, 255, 255), 2)
                add_sparks(tx, ty, (0, 120, 255), 4)
        else:
            cv2.putText(frame, "ID: KRIYANSH // BIO-SYNC 99.8%", (flm[10][0] - 95, flm[10][1] - 18), 0, 0.45, c1, 1)

    for lm in hand_list:
        cx, cy = lm[9][1], lm[9][2]
        for i in range(0, 360, 45): cv2.ellipse(frame, (cx, cy), (58, 58), 0, i + ring_ang, i + ring_ang + 25, c1, 2)
        for i in range(0, 360, 90): cv2.ellipse(frame, (cx, cy), (36, 36), 0, i - ring_ang * 1.5, i - ring_ang * 1.5 + 50, c2, 3)
        if mode == "POWER":
            cv2.polylines(frame, (np.array(((cx, cy - 46), (cx - 40, cy + 26), (cx + 40, cy + 26)), np.int32),), True, (255, 255, 255), 2)
            cv2.circle(frame, (cx, cy), 18, c1, -1)
        elif mode == "SHIELD":
            hp = [(int(cx + 75 * math.cos(math.radians(i * 60 + ring_ang * 0.5))), int(cy + 75 * math.sin(math.radians(i * 60 + ring_ang * 0.5)))) for i in range(6)]
            cv2.polylines(frame, (np.array(hp, np.int32),), True, c1, 2)
            for t in (4, 8, 12, 16, 20):
                cv2.line(frame, (cx, cy), (lm[t][1], lm[t][2]), c2, 1)
                cv2.circle(frame, (lm[t][1], lm[t][2]), 5, (255, 255, 255), -1)
        elif mode == "TARGET":
            for t in (8, 12):
                tx, ty = lm[t][1], lm[t][2]
                cv2.circle(frame, (tx, ty), 15, c1, 2)
                cv2.line(frame, (tx - 20, ty), (tx + 20, ty), (255, 255, 255), 1)
                cv2.line(frame, (tx, ty - 20), (tx, ty + 20), (255, 255, 255), 1)
        elif mode == "ENERGY_BEAM":
            cv2.line(frame, (lm[4][1], lm[4][2]), (lm[8][1], lm[8][2]), (255, 255, 255), 3)
            cv2.circle(frame, (lm[4][1], lm[4][2]), 8, c1, -1)
            cv2.circle(frame, (lm[8][1], lm[8][2]), 8, c1, -1)

    if mode == "UNIBEAM" and len(hand_list) == 2:
        p1, p2 = (hand_list[0][9][1], hand_list[0][9][2]), (hand_list[1][9][1], hand_list[1][9][2])
        mx, my = (p1[0] + p2[0]) // 2, (p1[1] + p2[1]) // 2
        cv2.line(frame, p1, p2, (255, 255, 255), 5)
        cv2.circle(frame, (mx, my), int(30 + 14 * abs(math.sin(time.time() * 12))), c1, -1)
        cv2.circle(frame, (mx, my), 58, (255, 255, 255), 2)

    for bi, (bx, by, bw, bh, label) in enumerate(((w - 170, 82, 140, 32, f"STEALTH: {'ON' if stealth_on else 'OFF'}"), (w - 170, 122, 140, 32, f"DRONES: {'ON' if drone_mode else 'OFF'}"))):
        cv2.rectangle(frame, (bx, by), (bx + bw, by + bh), c1, 2)
        cv2.putText(frame, label, (bx + 10, by + 21), 0, 0.44, (255, 255, 255), 1)
        for fx, fy in finger_tips:
            if bx < fx < bx + bw and by < fy < by + bh and time.time() - btn_cd > 0.8:
                btn_cd = time.time()
                add_sparks(fx, fy, c1, 15)
                if bi == 0: stealth_on = not stealth_on; speak("Stealth vision toggled")
                else: drone_mode = not drone_mode; speak("Combat drones toggled")

    if drone_mode:
        for d in drones:
            d[0] += d[2]; d[1] += d[3]
            if d[0] < 60 or d[0] > w - 60: d[2] *= -1
            if d[1] < 80 or d[1] > h - 120: d[3] *= -1
            cv2.circle(frame, (d[0], d[1]), 18, (0, 80, 255), 2)
            cv2.circle(frame, (d[0], d[1]), 6, (255, 255, 255), -1)
            cv2.line(frame, (d[0] - 24, d[1]), (d[0] + 24, d[1]), (0, 80, 255), 1)
            for lm in hand_list:
                if math.hypot(lm[9][1] - d[0], lm[9][2] - d[1]) < 65:
                    add_sparks(d[0], d[1], (0, 220, 255), 22)
                    score, shake, d[0], d[1] = score + 100, 5, int(np.random.randint(100, w - 100)), 90

    for p in particles[:]:
        p[0], p[1], p[4] = p[0] + p[2], p[1] + p[3], p[4] - 1
        if p[4] <= 0: particles.remove(p)
        else: cv2.circle(frame, (int(p[0]), int(p[1])), 3, p[5], -1)

    ov = frame.copy()
    for off in range(-16, 17):
        if 0 <= scan_y + off < h:
            a = 1 - abs(off) / 16.0
            cv2.line(ov, (0, scan_y + off), (w, scan_y + off), tuple(int(c * a) for c in c1), 1)
    cv2.addWeighted(ov, 0.45, frame, 0.55, 0, frame)
    cv2.line(frame, (0, scan_y), (w, scan_y), (255, 255, 255), 2)
    scan_y += 6 * scan_dir
    if scan_y >= h or scan_y <= 0: scan_dir *= -1

    for x, dx in ((18, 35), (w - 18, -35)):
        for y, dy in ((18, 35), (h - 18, -35)):
            cv2.line(frame, (x, y), (x + dx, y), c1, 2); cv2.line(frame, (x, y), (x, y + dy), c1, 2)
    for i in range(12):
        bh = int(10 + 20 * abs(math.sin(time.time() * 7 + i)))
        cv2.rectangle(frame, (w - 205 + i * 14, 65 - bh), (w - 197 + i * 14, 65), c1, -1)

    fps = 1 / max(time.time() - prev_time, 0.001)
    prev_time = time.time()
    cv2.putText(frame, f"KRIYANSH // MARK L  |  DRONES: {score // 100}", (28, 40), 0, 0.62, c1, 2)
    cv2.putText(frame, f"FPS: {int(fps)} | FACE-LOCK: ON | MOUTH-BEAM: READY", (28, 62), 0, 0.43, c2, 1)
    cv2.rectangle(frame, (28, h - 72), (380, h - 26), c1, 1)
    cv2.putText(frame, f"MODE: {mode}", (40, h - 50), 0, 0.55, (255, 255, 255), 2)
    cv2.putText(frame, sym, (40, h - 33), 0, 0.42, c1, 1)

    cx, cy, r = w - 80, h - 80, 55
    ov2 = frame.copy()
    cv2.circle(ov2, (cx, cy), r, (15, 25, 35), -1)
    cv2.addWeighted(ov2, 0.6, frame, 0.4, 0, frame)
    for rad in (r, int(r * 0.66), int(r * 0.33)): cv2.circle(frame, (cx, cy), rad, c1, 1)
    cv2.line(frame, (cx - r, cy), (cx + r, cy), c2, 1); cv2.line(frame, (cx, cy - r), (cx, cy + r), c2, 1)
    cv2.line(frame, (cx, cy), (int(cx + r * math.cos(math.radians(radar_ang))), int(cy + r * math.sin(math.radians(radar_ang)))), (255, 255, 255), 2)
    for bx, by in blips:
        if abs((radar_ang % 360) - ((math.degrees(math.atan2(by, bx)) + 360) % 360)) < 35: cv2.circle(frame, (cx + bx, cy + by), 3, (0, 255, 255), -1)

    if shake > 0:
        frame = np.roll(frame, (np.random.randint(-7, 8), np.random.randint(-7, 8)), axis=(0, 1))
        shake -= 1
    radar_ang, ring_ang = (radar_ang + 5) % 360, (ring_ang + 4) % 360
    cv2.imshow("KRIYANSH // BLEEDING EDGE MARK L", frame)
    if cv2.waitKey(1) & 0xFF == 113: break

cap.release()
cv2.destroyAllWindows()
