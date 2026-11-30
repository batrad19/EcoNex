import sqlite3, uuid

con = sqlite3.connect('kabadiwala.db')
cur = con.cursor()

# Remove invalid rows
cur.execute("DELETE FROM recycler_profiles WHERE id='prof-recycler-econex'")
cur.execute("DELETE FROM users WHERE id IN ('usr-admin-econex', 'usr-recycler-econex')")

# Insert proper hex uuid for admin@econex.local
admin_id = uuid.uuid4().hex
admin_pwd = cur.execute("SELECT hashed_password FROM users WHERE email='admin@kabadiwala.local'").fetchone()[0]
cur.execute("INSERT INTO users (id, email, hashed_password, full_name, role, is_active, is_verified, created_at, updated_at) VALUES (?, 'admin@econex.local', ?, 'EcoNex Administrator', 'admin', 1, 1, datetime('now'), datetime('now'))", (admin_id, admin_pwd))

# Insert proper hex uuid for recycler@econex.demo
rec_id = uuid.uuid4().hex
rec_pwd = cur.execute("SELECT hashed_password FROM users WHERE email='demo_recycler1@kabadiwala.demo'").fetchone()[0]
cur.execute("INSERT INTO users (id, email, hashed_password, full_name, role, is_active, is_verified, created_at, updated_at) VALUES (?, 'recycler@econex.demo', ?, 'EcoNex Certified Hub', 'recycler', 1, 1, datetime('now'), datetime('now'))", (rec_id, rec_pwd))

# Create valid recycler profile
prof_id = uuid.uuid4().hex
cur.execute("INSERT INTO recycler_profiles (id, user_id, business_name, business_reg_no, address, city, state, is_verified, verification_status) VALUES (?, ?, 'EcoNex Certified Hub', 'REG-ECX-2026', 'Sector 62', 'Noida', 'UP', 1, 'approved')", (prof_id, rec_id))

con.commit()
print("Cleaned and seeded valid hex UUIDs. Recycler user_id:", rec_id)
con.close()
