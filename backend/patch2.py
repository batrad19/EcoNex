import sqlite3, os
DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "kabadiwala.db")
conn = sqlite3.connect(DB)
c = conn.cursor()

c.execute("UPDATE recycler_profiles SET latitude=28.5355, longitude=77.3910, contact_phone=?, contact_email=?, city=?, state=? WHERE id=?",
          ("9800044455", "hub@noida.econex.demo", "Noida", "Uttar Pradesh", "ed6f9f67f38a426a95f25cad63ec36e9"))
c.execute("UPDATE recycler_profiles SET contact_phone=?, contact_email=?, website=? WHERE id=?",
          ("9800011223", "recycler@delhi.demo", "https://greencycle.econex.demo", "197f6ec603514b2ea898250ab9f2bd10"))
c.execute("UPDATE recycler_profiles SET contact_phone=?, contact_email=? WHERE id=?",
          ("9800055667", "recycler@mumbai.demo", "c317e39ff69f4f87ba99ba68733a0b25"))
c.execute("UPDATE recycler_profiles SET contact_phone=?, contact_email=? WHERE id=?",
          ("9800033445", "recycler@bangalore.demo", "de136f7ef73c4a569aaf9d7da692a898"))
conn.commit()
c.execute("SELECT id, business_name, city, latitude, longitude, contact_phone FROM recycler_profiles")
for row in c.fetchall():
    print(row)
conn.close()
print("Done")
