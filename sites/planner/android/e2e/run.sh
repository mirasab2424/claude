#!/usr/bin/env bash
# Проверка телефона на запущенном эмуляторе с настоящим сервером. Ничего не выкладывает.
#   PLANNER_SITE_URL=http://10.0.2.2:8000 ./gradlew :mobile:assembleE2e :e2e:assembleE2e && e2e/run.sh
# Нужны: собранный web/dist, composer install в server/, пустая база. Снимки экрана — в e2e/build/shots.
set -euo pipefail
cd "$(dirname "$0")/.."
API=http://127.0.0.1:8000/api/v1
OUT=e2e/build/shots
mkdir -p "$OUT"

post() { curl -sS --fail-with-body -X POST "$API$1" -H 'Content-Type: application/json' -H 'X-Planner: 1' ${TOKEN:+-H "Authorization: Bearer $TOKEN"} -d "$2"; }
get() { python3 -c "import json,sys; print(json.load(sys.stdin)$1)"; }

for i in $(seq 30); do curl -sf "$API/ping" > /dev/null && break; sleep 1; done
PASS=$(head -c 16 /dev/urandom | base64)
post /auth/setup "{\"code\":\"local-setup\",\"login\":\"e2e\",\"name\":\"Проверка\",\"password\":\"$PASS\",\"device\":\"run.sh\"}" > /dev/null
TOKEN=$(post /auth/login "{\"login\":\"e2e\",\"password\":\"$PASS\",\"device\":\"run.sh\",\"kind\":\"android\"}" | get '["token"]')
ID=$(python3 -c 'import uuid; print(uuid.uuid4())')
NOW=$(date -u +%Y-%m-%dT%H:%M:%S.000Z)
DAY=$(adb shell date +%F | tr -d '\r')
post /sync "{\"cursor\":0,\"changes\":{\"tasks\":[{\"id\":\"$ID\",\"updated_at\":\"$NOW\",\"created_at\":\"$NOW\",\"title\":\"Проверка с сайта\",\"horizon\":\"day\",\"date\":\"$DAY\",\"importance\":\"need\",\"status\":\"open\",\"is_test\":true}]}}" | get '["rejected"]'

adb install -r -g mobile/build/outputs/apk/e2e/mobile-e2e.apk
adb install -r e2e/build/outputs/apk/e2e/e2e-e2e.apk
CODE=$(post /auth/pair '{}' | get '["code"]')
adb logcat -c
adb shell am instrument -w -e code "$CODE" kz.lifeplan.e2e/androidx.test.runner.AndroidJUnitRunner | tee e2e/build/result.txt || true
adb pull /sdcard/Android/data/kz.lifeplan.e2e/files/shots/. "$OUT" || true
adb logcat -d > e2e/build/logcat.txt || true
grep -q '^OK (' e2e/build/result.txt

echo '== Календарь телефона'
adb shell content query --uri content://com.android.calendar/events --projection title:uid2445 | tee e2e/build/calendar.txt
grep -q 'Проверка с телефона' e2e/build/calendar.txt

echo '== Что дошло до сервера'
post /sync '{"cursor":0,"changes":{}}' | python3 -c '
import json, sys
tasks = {t["title"]: t for t in json.load(sys.stdin)["changes"]["tasks"]}
for title in ["Проверка с телефона", "Проверка списка один", "Проверка списка два"]:
    assert title in tasks, (title, list(tasks))
assert tasks["Проверка с телефона"]["start_time"][:5] == "23:50"
assert tasks["Проверка с телефона"]["importance"] == "must"
assert tasks["Проверка с сайта"]["status"] == "done"
print("Всё на месте:", len(tasks), "задач")'
