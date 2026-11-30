import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "kabadiwala.db")
conn = sqlite3.connect(DB_PATH)
cur = conn.cursor()

updates = [
    ("UPDATE recycler_profiles SET latitude=28.5355, longitude=77.3910, contact_phone='+91 98100 44455', contact_email='info@recycler-noida.demo', city='Noida', state='Uttar Pradesh' WHERE id='ed6f9f67-f38a-426a-95f2-5cad63ec36e9'",),
    ("UPDATE recycler_profiles SET contact_phone='+91 98100 11223', contact_email='recycler@delhi.demo', website='https://greencycle.econex.demo' WHERE id='197f6ec6-0351-4b2e-a898-250ab9f2bd10'",),
    ("UPDATE recycler_profiles SET contact_phone='+91 98200 55667', contact_email='recycler@mumbai.demo' WHERE id='c317e39f-f69f-4f87-ba99-ba68733a0b25'",),
    ("UPDATE recycler_profiles SET contact_phone='+91 98450 33445', contact_email='recycler@bangalore.demo' WHERE id='de136f7e-f73c-4a56-9aaf-9d7da692a898'",),
]

for (sql,) in updates:
    cur.execute(sql)
    print("OK:", sql[:60])

conn.commit()

cur.execute("SELECT id, business_name, city, latitude, longitude, contact_phone FROM recycler_profiles")
for row in cur.fetchall():
    print(row)
conn.close()
print("Done")
