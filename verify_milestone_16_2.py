#!/usr/bin/env python3
"""
LearnPulse AI LMS — Milestone 16.2 Live End-to-End Verification
Tests live Docker Compose environment for:
  - GAP-03: AI Quiz Question Edit Persistence & Deletion
  - GAP-04: Self-Service Password Reset Workflow
  - GAP-05: Admin Faculty-Subject Assignment API & Governance
"""

import sys
import json
import uuid
import hashlib
import subprocess
import requests

BASE_URL = "http://localhost:3000/api"

def run_psql(sql):
    cmd = [
        "docker", "exec", "-i", "lmsinternship-db",
        "psql", "-U", "postgres", "-d", "learning_assistant_db",
        "-t", "-A", "-c", sql
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return res.stdout.strip()

def run_psql_json(sql):
    json_sql = f"SELECT json_agg(t) FROM ({sql}) t;"
    raw = run_psql(json_sql)
    if not raw or raw == "":
        return []
    return json.loads(raw)

def log_step(name):
    print(f"\n========================================================")
    print(f"[*] {name}")
    print(f"========================================================")

def login(email, password):
    resp = requests.post(f"{BASE_URL}/auth/login", json={"email": email, "password": password})
    if resp.status_code != 200:
        raise Exception(f"Login failed for {email}: {resp.status_code} - {resp.text}")
    data = resp.json()["data"]
    return data["accessToken"], data["userId"]

def run():
    print("[+] Starting Milestone 16.2 Live E2E Verification Suite...")

    # 1. Authenticate with standard seeded accounts
    log_step("1. Authenticating seeded accounts (Admin, Teacher 1, Teacher 2)")
    admin_jwt, admin_id = login("admin_enr@learnpulse.ai", "AdminPass123!")
    teacher1_jwt, teacher1_id = login("teacher1_enr@learnpulse.ai", "TeacherPass123!")
    teacher2_jwt, teacher2_id = login("teacher2_enr@learnpulse.ai", "TeacherPass123!")
    print(f"Admin authenticated: ID {admin_id}")
    print(f"Teacher 1 authenticated: ID {teacher1_id}")
    print(f"Teacher 2 authenticated: ID {teacher2_id}")

    # Create dedicated test student for password reset
    suffix = uuid.uuid4().hex[:6]
    test_student_email = f"student_reset_{suffix}@learnpulse.ai".lower()
    pw_hash = "$2a$10$FmxEWeTsG3rCaYTo/1b5r.P8JbuByhxrd0uwBK/4T4c.XNbfXAFU2" # "StudentPass123!"
    student_id = str(uuid.uuid4())
    run_psql(f"""
        INSERT INTO users (id, email, password, role, enabled, account_non_expired, credentials_non_expired, account_non_locked, created_at, updated_at)
        VALUES ('{student_id}', '{test_student_email}', '{pw_hash}', 'STUDENT', true, true, true, true, NOW(), NOW());
        INSERT INTO user_profiles (id, user_id, first_name, last_name, department, created_at, updated_at)
        VALUES ('{uuid.uuid4()}', '{student_id}', 'ResetTest', 'Student', 'Computer Science', NOW(), NOW());
    """)
    student_jwt, _ = login(test_student_email, "StudentPass123!")
    print(f"Test Student created and verified: {test_student_email}")

    # Create dedicated academic subject and chapter for testing
    sub_id = str(uuid.uuid4())
    sub_code = f"CS-M162-{suffix.upper()}"
    run_psql(f"""
        INSERT INTO subjects (id, name, code, description, created_at, updated_at)
        VALUES ('{sub_id}', 'Distributed Systems {suffix}', '{sub_code}', 'Consensus and RPCs', NOW(), NOW());
    """)
    chap_id = str(uuid.uuid4())
    run_psql(f"""
        INSERT INTO chapters (id, subject_id, chapter_number, title, created_at, updated_at)
        VALUES ('{chap_id}', '{sub_id}', 1, 'Raft Consensus Protocol', NOW(), NOW());
    """)
    # Assign teacher 1 to this subject
    run_psql(f"""
        INSERT INTO teacher_subjects (id, teacher_id, subject_id, assigned_at)
        VALUES ('{uuid.uuid4()}', '{teacher1_id}', '{sub_id}', NOW());
    """)

    # ========================================================
    # TEST GAP-03: AI Quiz Question Edit Persistence & Deletion
    # ========================================================
    log_step("2. Testing GAP-03: AI Quiz Question Edit Persistence & Deletion")
    quiz_id = str(uuid.uuid4())
    run_psql(f"""
        INSERT INTO quizzes (id, subject_id, chapter_id, title, description, total_marks, quiz_type, status, is_published, passing_score_percentage, created_by, created_at, updated_at)
        VALUES ('{quiz_id}', '{sub_id}', '{chap_id}', 'Consensus Protocols Quiz', 'Test description', 5, 'CHAPTER_QUIZ', 'DRAFT', False, 60.0, '{teacher1_id}', NOW(), NOW());
    """)

    q1_id = str(uuid.uuid4())
    run_psql(f"""
        INSERT INTO questions (id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_answer, marks, explanation, source, created_at, updated_at)
        VALUES ('{q1_id}', '{quiz_id}', 'What role does the Raft leader play?', 'Log replication', 'Client DNS', 'Disk formatting', 'Process kill', 'A', 2, 'Leader coordinates replication', 'AI_GENERATED', NOW(), NOW());
    """)

    q2_id = str(uuid.uuid4())
    run_psql(f"""
        INSERT INTO questions (id, quiz_id, question_text, option_a, option_b, option_c, option_d, correct_answer, marks, explanation, source, created_at, updated_at)
        VALUES ('{q2_id}', '{quiz_id}', 'How many nodes are needed for 1-fault tolerance in Raft?', '1', '2', '3', '4', 'C', 3, '2f+1 nodes needed: 2(1)+1 = 3', 'AI_GENERATED', NOW(), NOW());
    """)

    # Step 2a: Teacher 1 edits Q1
    edit_payload = {
        "questionText": "Updated: What is the primary operational responsibility of a Raft leader node?",
        "optionA": "Orchestrates log replication and maintains cluster state consistency",
        "optionB": "Resolves authoritative client DNS queries",
        "optionC": "Formats ephemeral cluster storage volumes",
        "optionD": "Periodically terminates candidate goroutines",
        "correctAnswer": "A",
        "explanation": "The Raft leader accepts client entries and replicates them to follower quorums.",
        "marks": 4
    }

    resp = requests.put(
        f"{BASE_URL}/teacher/quizzes/{quiz_id}/questions/{q1_id}",
        headers={"Authorization": f"Bearer {teacher1_jwt}"},
        json=edit_payload
    )
    assert resp.status_code == 200, f"Expected 200 for update, got {resp.status_code}: {resp.text}"
    updated_q = resp.json()["data"]
    assert updated_q["questionText"] == edit_payload["questionText"], "Question text mismatch"
    assert updated_q["marks"] == 4, "Marks mismatch"
    print("✓ Teacher 1 successfully updated Question 1 via PUT /api/teacher/quizzes/{quizId}/questions/{questionId}")

    # Step 2b: Verify persistence via GET /api/teacher/quizzes/{quizId}
    resp = requests.get(
        f"{BASE_URL}/teacher/quizzes/{quiz_id}",
        headers={"Authorization": f"Bearer {teacher1_jwt}"}
    )
    assert resp.status_code == 200, f"Expected 200 for quiz fetch, got {resp.status_code}: {resp.text}"
    fetched_quiz = resp.json()["data"]
    assert fetched_quiz["totalMarks"] == 7, f"Expected totalMarks 7 (4+3), got {fetched_quiz['totalMarks']}"
    found_q1 = next((q for q in fetched_quiz["questions"] if q["id"] == q1_id), None)
    assert found_q1 is not None, "Question 1 not found in fetched quiz"
    assert found_q1["questionText"] == edit_payload["questionText"], "Database persistence failed"
    print("✓ Question edits verified persisted in database and reloaded via GET /api/teacher/quizzes/{quizId}")

    # Step 2c: Verify unauthorized teacher rejected (403)
    resp = requests.put(
        f"{BASE_URL}/teacher/quizzes/{quiz_id}/questions/{q1_id}",
        headers={"Authorization": f"Bearer {teacher2_jwt}"},
        json=edit_payload
    )
    assert resp.status_code == 403, f"Expected 403 for unauthorized teacher, got {resp.status_code}"
    print("✓ Unauthorized teacher 2 update correctly rejected with 403 Forbidden")

    # Step 2d: Verify duplicate options rejected (400)
    bad_opts = dict(edit_payload)
    bad_opts["optionB"] = bad_opts["optionA"]
    resp = requests.put(
        f"{BASE_URL}/teacher/quizzes/{quiz_id}/questions/{q1_id}",
        headers={"Authorization": f"Bearer {teacher1_jwt}"},
        json=bad_opts
    )
    assert resp.status_code == 400, f"Expected 400 for duplicate options, got {resp.status_code}"
    print("✓ Duplicate option choices correctly rejected with 400 Bad Request")

    # Step 2e: Delete Question 2 and verify totalMarks recalculation
    resp = requests.delete(
        f"{BASE_URL}/teacher/quizzes/{quiz_id}/questions/{q2_id}",
        headers={"Authorization": f"Bearer {teacher1_jwt}"}
    )
    assert resp.status_code == 200, f"Expected 200 for question deletion, got {resp.status_code}: {resp.text}"
    print("✓ Question 2 deleted successfully")

    # Re-fetch quiz to confirm Q2 gone and totalMarks is 4
    resp = requests.get(
        f"{BASE_URL}/teacher/quizzes/{quiz_id}",
        headers={"Authorization": f"Bearer {teacher1_jwt}"}
    )
    fetched_quiz = resp.json()["data"]
    assert len(fetched_quiz["questions"]) == 1, f"Expected 1 question, got {len(fetched_quiz['questions'])}"
    assert fetched_quiz["totalMarks"] == 4, f"Expected totalMarks 4, got {fetched_quiz['totalMarks']}"
    print("✓ Verified totalMarks recalculated from 7 to 4 upon question deletion")

    # ========================================================
    # TEST GAP-04: Self-Service Password Reset
    # ========================================================
    log_step("3. Testing GAP-04: Self-Service Password Reset")

    # Step 3a: Initiate forgot-password request
    resp = requests.post(
        f"{BASE_URL}/auth/forgot-password",
        json={"email": test_student_email}
    )
    assert resp.status_code == 200, f"Expected 200 for forgot-password, got {resp.status_code}: {resp.text}"
    assert "dispatched" in resp.json()["message"].lower(), "Expected dispatch message"
    print("✓ Forgot password request completed with anti-enumeration 200 response")

    # Step 3b: Check database for generated token
    token_rows = run_psql_json(f"""
        SELECT id, token_hash, consumed, expiry_date
        FROM password_reset_tokens
        WHERE user_id = '{student_id}'
        ORDER BY created_at DESC
        LIMIT 1
    """)
    assert len(token_rows) > 0, "Password reset token record not found in database"
    token_id = token_rows[0]["id"]
    consumed = token_rows[0]["consumed"]
    assert not consumed, "Token should not be marked consumed yet"
    print(f"✓ Verified cryptographically hashed token persisted in PostgreSQL (Token ID: {token_id})")

    # Create a deterministic token in DB for explicit verification
    import base64
    raw_test_token = f"reset-token-{uuid.uuid4().hex}"
    raw_hash = hashlib.sha256(raw_test_token.encode('utf-8')).digest()
    det_hash = base64.urlsafe_b64encode(raw_hash).decode('utf-8').rstrip('=')
    run_psql(f"""
        INSERT INTO password_reset_tokens (id, user_id, token_hash, expiry_date, consumed, created_at)
        VALUES ('{uuid.uuid4()}', '{student_id}', '{det_hash}', NOW() + INTERVAL '2 hours', false, NOW());
    """)

    # Step 3c: Reset password using token
    new_student_pw = "NewAwesomeStudentPass2026!"
    resp = requests.post(
        f"{BASE_URL}/auth/reset-password",
        json={"token": raw_test_token, "newPassword": new_student_pw}
    )
    assert resp.status_code == 200, f"Expected 200 for reset-password, got {resp.status_code}: {resp.text}"
    print("✓ Password successfully reset via POST /api/auth/reset-password")

    # Step 3d: Verify new password allows login
    new_student_jwt, _ = login(test_student_email, new_student_pw)
    assert new_student_jwt is not None, "Login with new password failed"
    print("✓ Login succeeded using new password")

    # Step 3e: Verify old password rejected
    resp = requests.post(f"{BASE_URL}/auth/login", json={"email": test_student_email, "password": "StudentPass123!"})
    assert resp.status_code == 401, f"Expected 401 for old password, got {resp.status_code}"
    print("✓ Old password correctly rejected with 401 Unauthorized")

    # Step 3f: Verify token reuse rejected (400)
    resp = requests.post(
        f"{BASE_URL}/auth/reset-password",
        json={"token": raw_test_token, "newPassword": "AnotherPassword999!"}
    )
    assert resp.status_code == 400, f"Expected 400 for reused token, got {resp.status_code}"
    assert "already been used" in resp.json()["message"].lower(), "Expected reused token error"
    print("✓ Token reuse attempt correctly rejected with 400 Bad Request")

    # ========================================================
    # TEST GAP-05: Admin Faculty-Subject Assignment
    # ========================================================
    log_step("4. Testing GAP-05: Admin Faculty-Subject Assignment")

    # Step 4a: Admin lists current teachers for subject
    resp = requests.get(
        f"{BASE_URL}/admin/subjects/{sub_id}/teachers",
        headers={"Authorization": f"Bearer {admin_jwt}"}
    )
    assert resp.status_code == 200, f"Expected 200 for subject teachers, got {resp.status_code}: {resp.text}"
    assigned_list = resp.json()["data"]
    assert len(assigned_list) == 1, f"Expected 1 assigned teacher, got {len(assigned_list)}"
    assert assigned_list[0]["email"] == "teacher1_enr@learnpulse.ai", "Assigned teacher email mismatch"
    print(f"✓ Current assigned teachers retrieved via GET /api/admin/subjects/{sub_id}/teachers")

    # Step 4b: Admin assigns Teacher 2 to subject
    resp = requests.post(
        f"{BASE_URL}/admin/subjects/{sub_id}/teachers",
        headers={"Authorization": f"Bearer {admin_jwt}"},
        json={"teacherId": teacher2_id}
    )
    assert resp.status_code == 200, f"Expected 200 for teacher assignment, got {resp.status_code}: {resp.text}"
    print(f"✓ Teacher 2 successfully assigned via POST /api/admin/subjects/{sub_id}/teachers")

    # Verify both teachers now assigned
    resp = requests.get(
        f"{BASE_URL}/admin/subjects/{sub_id}/teachers",
        headers={"Authorization": f"Bearer {admin_jwt}"}
    )
    assigned_list = resp.json()["data"]
    assert len(assigned_list) == 2, f"Expected 2 assigned teachers, got {len(assigned_list)}"
    emails = {t["email"] for t in assigned_list}
    assert "teacher1_enr@learnpulse.ai" in emails and "teacher2_enr@learnpulse.ai" in emails, "Assigned emails set mismatch"
    print("✓ Verified both Teacher 1 and Teacher 2 are now listed as assigned faculty")

    # Step 4c: Duplicate assignment rejected (409 Conflict)
    resp = requests.post(
        f"{BASE_URL}/admin/subjects/{sub_id}/teachers",
        headers={"Authorization": f"Bearer {admin_jwt}"},
        json={"teacherId": teacher2_id}
    )
    assert resp.status_code == 409, f"Expected 409 for duplicate assignment, got {resp.status_code}: {resp.text}"
    print("✓ Duplicate teacher assignment correctly rejected with 409 Conflict")

    # Step 4d: Remove Teacher 2 from subject
    resp = requests.delete(
        f"{BASE_URL}/admin/subjects/{sub_id}/teachers/{teacher2_id}",
        headers={"Authorization": f"Bearer {admin_jwt}"}
    )
    assert resp.status_code == 200, f"Expected 200 for teacher removal, got {resp.status_code}: {resp.text}"
    print("✓ Teacher 2 removed from subject via DELETE /api/admin/subjects/{sub_id}/teachers/{teacher2_id}")

    # Verify only Teacher 1 remains
    resp = requests.get(
        f"{BASE_URL}/admin/subjects/{sub_id}/teachers",
        headers={"Authorization": f"Bearer {admin_jwt}"}
    )
    assigned_list = resp.json()["data"]
    assert len(assigned_list) == 1, f"Expected 1 remaining assigned teacher, got {len(assigned_list)}"
    assert assigned_list[0]["email"] == "teacher1_enr@learnpulse.ai"
    print("✓ Verified subject faculty list accurately reflects removal")

    log_step("ALL MILESTONE 16.2 TESTS PASSED SUCCESSFULLY!")
    print("\nSummary:")
    print("  - GAP-03 (AI Quiz Edit Persistence): VERIFIED FIXED")
    print("  - GAP-04 (Self-Service Password Reset): VERIFIED FIXED")
    print("  - GAP-05 (Admin Faculty-Subject Assignment): VERIFIED FIXED")

if __name__ == "__main__":
    run()
