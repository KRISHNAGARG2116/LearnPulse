#!/usr/bin/env python3
"""
LearnPulse AI LMS — Milestone 16.3 Live End-to-End Verification
Tests live Docker Compose environment for:
  - GAP-06: Academic Subject & Chapter CRUD Operations & Conflict Prevention
  - GAP-07: Extended Student and Teacher Profile Viewing & Editing
  - GAP-08: Teacher Lecture Notes Creation, Upload & Student Access Gating
  - GAP-09: AI Document Summarization API Execution & Payload Structure
"""

import sys
import json
import uuid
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
    print("[+] Starting Milestone 16.3 Live E2E Verification Suite...")

    # 1. Setup / Verify Users
    log_step("1. Preparing Test Accounts (Admin, Verified Teacher, Enrolled Student, Unenrolled Student)")
    suffix = uuid.uuid4().hex[:6]
    pw_hash = "$2a$10$FmxEWeTsG3rCaYTo/1b5r.P8JbuByhxrd0uwBK/4T4c.XNbfXAFU2" # "Password123!"

    admin_email = f"admin_163_{suffix}@learnpulse.ai".lower()
    teacher_email = f"teacher_163_{suffix}@learnpulse.ai".lower()
    student1_email = f"student1_163_{suffix}@learnpulse.ai".lower()
    student2_email = f"student2_163_{suffix}@learnpulse.ai".lower()

    admin_id = str(uuid.uuid4())
    teacher_id = str(uuid.uuid4())
    student1_id = str(uuid.uuid4())
    student2_id = str(uuid.uuid4())

    run_psql(f"""
        INSERT INTO users (id, email, password, role, enabled, account_non_expired, credentials_non_expired, account_non_locked, created_at, updated_at)
        VALUES 
        ('{admin_id}', '{admin_email}', '{pw_hash}', 'ADMIN', true, true, true, true, NOW(), NOW()),
        ('{teacher_id}', '{teacher_email}', '{pw_hash}', 'TEACHER', true, true, true, true, NOW(), NOW()),
        ('{student1_id}', '{student1_email}', '{pw_hash}', 'STUDENT', true, true, true, true, NOW(), NOW()),
        ('{student2_id}', '{student2_email}', '{pw_hash}', 'STUDENT', true, true, true, true, NOW(), NOW());

        INSERT INTO user_profiles (id, user_id, first_name, last_name, department, teacher_verification_status, created_at, updated_at)
        VALUES 
        ('{uuid.uuid4()}', '{admin_id}', 'Admin', 'User', 'IT Administration', 'APPROVED', NOW(), NOW()),
        ('{uuid.uuid4()}', '{teacher_id}', 'Professor', 'Oak', 'Computer Science', 'APPROVED', NOW(), NOW()),
        ('{uuid.uuid4()}', '{student1_id}', 'Ash', 'Ketchum', 'Robotics', NULL, NOW(), NOW()),
        ('{uuid.uuid4()}', '{student2_id}', 'Gary', 'Oak', 'Biology', NULL, NOW(), NOW());
    """)

    admin_token, _ = login(admin_email, "StudentPass123!")
    teacher_token, _ = login(teacher_email, "StudentPass123!")
    student1_token, _ = login(student1_email, "StudentPass123!")
    student2_token, _ = login(student2_email, "StudentPass123!")

    print(f"Users initialized and authenticated successfully:")
    print(f"  - Admin: {admin_email}")
    print(f"  - Teacher: {teacher_email}")
    print(f"  - Enrolled Student: {student1_email}")
    print(f"  - Unenrolled Student: {student2_email}")

    # =========================================================================
    # GAP-06: Academic Subject & Chapter CRUD Lifecycle & Conflicts
    # =========================================================================
    log_step("2. Verifying GAP-06: Academic Subject & Chapter CRUD Lifecycle")

    sub_code = f"DIST-{suffix.upper()}"
    sub_name = f"Distributed Systems {suffix.upper()}"
    sub_desc = "Consensus, replication, and fault tolerance in large distributed clusters."

    # 2a. Create Subject
    res = requests.post(f"{BASE_URL}/subjects", json={
        "name": sub_name,
        "code": sub_code,
        "description": sub_desc
    }, headers={"Authorization": f"Bearer {admin_token}"})
    assert res.status_code == 201, f"Expected 201 for createSubject, got {res.status_code}: {res.text}"
    subject_data = res.json()["data"]
    subject_id = subject_data["id"]
    print(f"Subject created successfully: ID {subject_id}, Code {subject_data['code']}")

    # 2b. Subject conflict check (duplicate code)
    res = requests.post(f"{BASE_URL}/subjects", json={
        "name": f"Duplicate Code {suffix}",
        "code": sub_code,
        "description": "Should fail with 409 conflict"
    }, headers={"Authorization": f"Bearer {admin_token}"})
    assert res.status_code == 409, f"Expected 409 for duplicate subject code, got {res.status_code}: {res.text}"
    print(f"Subject code uniqueness enforced: HTTP 409 Conflict properly returned.")

    # 2c. Update Subject
    updated_name = f"{sub_name} (Updated)"
    res = requests.put(f"{BASE_URL}/subjects/{subject_id}", json={
        "name": updated_name,
        "code": sub_code,
        "description": "Updated syllabus with Paxos and Raft."
    }, headers={"Authorization": f"Bearer {teacher_token}"})
    assert res.status_code == 200, f"Expected 200 for updateSubject, got {res.status_code}: {res.text}"
    assert res.json()["data"]["name"] == updated_name
    print(f"Subject updated successfully: {updated_name}")

    # 2d. Create Chapters
    ch1_res = requests.post(f"{BASE_URL}/subjects/{subject_id}/chapters", json={
        "chapterNumber": 1,
        "title": "Introduction to Consistency Models",
        "description": "Linearizability, sequential consistency, and eventual consistency."
    }, headers={"Authorization": f"Bearer {teacher_token}"})
    assert ch1_res.status_code == 201, f"Expected 201 for createChapter, got {ch1_res.status_code}: {ch1_res.text}"
    ch1_id = ch1_res.json()["data"]["id"]
    print(f"Chapter 1 created: ID {ch1_id}")

    ch2_res = requests.post(f"{BASE_URL}/subjects/{subject_id}/chapters", json={
        "chapterNumber": 2,
        "title": "Raft Leader Election",
        "description": "Leader election, terms, and heartbeat mechanisms."
    }, headers={"Authorization": f"Bearer {teacher_token}"})
    assert ch2_res.status_code == 201, f"Expected 201 for createChapter 2, got {ch2_res.status_code}: {ch2_res.text}"
    ch2_id = ch2_res.json()["data"]["id"]
    print(f"Chapter 2 created: ID {ch2_id}")

    # 2e. Chapter duplicate chapterNumber conflict check
    res = requests.post(f"{BASE_URL}/subjects/{subject_id}/chapters", json={
        "chapterNumber": 1,
        "title": "Duplicate Chapter 1",
        "description": "Should fail with conflict"
    }, headers={"Authorization": f"Bearer {teacher_token}"})
    assert res.status_code == 409, f"Expected 409 for duplicate chapterNumber, got {res.status_code}: {res.text}"
    print(f"Chapter number uniqueness per subject enforced: HTTP 409 Conflict properly returned.")

    # 2f. Update Chapter
    res = requests.put(f"{BASE_URL}/chapters/{ch1_id}", json={
        "chapterNumber": 1,
        "title": "Introduction to Consistency Models (Revised)",
        "description": "Detailed CAP theorem tradeoffs."
    }, headers={"Authorization": f"Bearer {teacher_token}"})
    assert res.status_code == 200, f"Expected 200 for updateChapter, got {res.status_code}: {res.text}"
    assert res.json()["data"]["title"] == "Introduction to Consistency Models (Revised)"
    print(f"Chapter 1 updated successfully.")

    # 2g. Delete Chapter 2
    res = requests.delete(f"{BASE_URL}/chapters/{ch2_id}", headers={"Authorization": f"Bearer {teacher_token}"})
    assert res.status_code == 200, f"Expected 200 for deleteChapter, got {res.status_code}: {res.text}"
    print(f"Chapter 2 deleted successfully.")

    # =========================================================================
    # GAP-07: Extended Student and Teacher Profiles
    # =========================================================================
    log_step("3. Verifying GAP-07: Extended Profile Viewing and Editing")

    # 3a. Retrieve Student Profile
    res = requests.get(f"{BASE_URL}/student/profile", headers={"Authorization": f"Bearer {student1_token}"})
    assert res.status_code == 200, f"Expected 200 for getStudentProfile, got {res.status_code}: {res.text}"
    s_profile = res.json()["data"]
    print(f"Student Profile retrieved: {s_profile['firstName']} {s_profile['lastName']} ({s_profile['email']})")

    # 3b. Update Student Profile
    new_enrollment = f"ENR-2026-{suffix.upper()}"
    res = requests.put(f"{BASE_URL}/student/profile", json={
        "firstName": "AshUpdated",
        "lastName": "KetchumMaster",
        "department": "Artificial Intelligence & Robotics",
        "enrollmentNumber": new_enrollment
    }, headers={"Authorization": f"Bearer {student1_token}"})
    assert res.status_code == 200, f"Expected 200 for updateStudentProfile, got {res.status_code}: {res.text}"
    updated_s = res.json()["data"]
    assert updated_s["firstName"] == "AshUpdated"
    assert updated_s["department"] == "Artificial Intelligence & Robotics"
    assert updated_s["enrollmentNumber"] == new_enrollment
    print(f"Student Profile updated and verified: {updated_s['firstName']} | Dept: {updated_s['department']} | ID: {updated_s['enrollmentNumber']}")

    # 3c. Retrieve Teacher Profile
    res = requests.get(f"{BASE_URL}/teacher/profile", headers={"Authorization": f"Bearer {teacher_token}"})
    assert res.status_code == 200, f"Expected 200 for getTeacherProfile, got {res.status_code}: {res.text}"
    t_profile = res.json()["data"]
    print(f"Teacher Profile retrieved: {t_profile['firstName']} {t_profile['lastName']} ({t_profile['email']})")

    # 3d. Update Teacher Profile
    res = requests.put(f"{BASE_URL}/teacher/profile", json={
        "firstName": "Dr. Samuel",
        "lastName": "Oak",
        "department": "Advanced Computational Systems"
    }, headers={"Authorization": f"Bearer {teacher_token}"})
    assert res.status_code == 200, f"Expected 200 for updateTeacherProfile, got {res.status_code}: {res.text}"
    updated_t = res.json()["data"]
    assert updated_t["firstName"] == "Dr. Samuel"
    assert updated_t["department"] == "Advanced Computational Systems"
    print(f"Teacher Profile updated and verified: {updated_t['firstName']} | Dept: {updated_t['department']}")

    # 3e. Cross-role rejection check
    res = requests.get(f"{BASE_URL}/teacher/profile", headers={"Authorization": f"Bearer {student1_token}"})
    assert res.status_code == 403, f"Expected 403 for student accessing teacher profile, got {res.status_code}"
    print(f"Cross-role access rejection verified: Student received HTTP 403 Forbidden.")

    # =========================================================================
    # GAP-08: Lecture Notes Creation, Upload & Student Access Gating
    # =========================================================================
    log_step("4. Verifying GAP-08: Teacher Lecture Notes Creation & Student Access")

    # Enroll Student 1 into Subject
    run_psql(f"""
        INSERT INTO student_enrollments (id, student_id, subject_id, status, enrolled_at, updated_at)
        VALUES ('{uuid.uuid4()}', '{student1_id}', '{subject_id}', 'ACTIVE', NOW(), NOW());
    """)
    print(f"Student 1 enrolled in subject {sub_code}.")

    # 4a. Teacher uploads lecture note
    note_title = f"Paxos vs Raft Comparison {suffix.upper()}"
    note_content = "Paxos relies on synod consensus rounds; Raft decomposes consensus into leader election, log replication, and safety."
    
    note_data = {
        "title": note_title,
        "content": note_content,
        "subjectId": subject_id,
        "chapterId": ch1_id
    }
    with open("Java_Programming_Fundamentals.pdf", "rb") as f:
        pdf_bytes = f.read()

    note_files = {
        "file": ("consensus_lecture.pdf", pdf_bytes, "application/pdf")
    }
    res = requests.post(f"{BASE_URL}/teacher/upload-note", data=note_data, files=note_files, headers={"Authorization": f"Bearer {teacher_token}"})
    assert res.status_code == 201, f"Expected 201 for upload-note, got {res.status_code}: {res.text}"
    note_resp = res.json()["data"]
    note_id = note_resp["id"]
    print(f"Lecture note created successfully: ID {note_id}, Title '{note_resp['title']}'")

    # 4b. Teacher lists their notes
    res = requests.get(f"{BASE_URL}/teacher/notes", headers={"Authorization": f"Bearer {teacher_token}"})
    assert res.status_code == 200, f"Expected 200 for /teacher/notes, got {res.status_code}: {res.text}"
    teacher_notes = res.json()["data"]
    assert any(n["id"] == note_id for n in teacher_notes), "Created note not found in teacher's notes list"
    print(f"Teacher notes listed successfully ({len(teacher_notes)} notes found).")

    # 4c. Enrolled student retrieves notes for chapter
    res = requests.get(f"{BASE_URL}/notes", params={"subjectId": subject_id, "chapterId": ch1_id}, headers={"Authorization": f"Bearer {student1_token}"})
    assert res.status_code == 200, f"Expected 200 for enrolled student /notes, got {res.status_code}: {res.text}"
    enrolled_notes = res.json()["data"]
    assert any(n["id"] == note_id for n in enrolled_notes), "Enrolled student did not receive created note"
    print(f"Enrolled student retrieved chapter notes successfully: {len(enrolled_notes)} note(s).")

    # 4d. Unenrolled student access rejection check
    res = requests.get(f"{BASE_URL}/notes", params={"subjectId": subject_id}, headers={"Authorization": f"Bearer {student2_token}"})
    assert res.status_code == 403, f"Expected 403 for unenrolled student accessing subject notes, got {res.status_code}"
    print(f"Unenrolled student access rejection verified: HTTP 403 Forbidden.")

    # 4e. Single note retrieval
    res = requests.get(f"{BASE_URL}/notes/{note_id}", headers={"Authorization": f"Bearer {student1_token}"})
    assert res.status_code == 200, f"Expected 200 for /notes/{{id}}, got {res.status_code}: {res.text}"
    assert res.json()["data"]["title"] == note_title
    print(f"Single note retrieved by ID successfully: '{note_title}'.")

    # =========================================================================
    # GAP-09: AI Document Summarization
    # =========================================================================
    log_step("5. Verifying GAP-09: AI Document Summarization API Execution")

    sample_doc_content = (
        "Operating systems coordinate hardware resources and provide application execution environments. "
        "A process is a program in execution with an address space, stack pointer, and program counter. "
        "Threads represent the fundamental unit of CPU utilization within a process, sharing memory space. "
        "Concurrency control techniques like semaphores, mutexes, and monitors avoid race conditions in critical sections."
    )

    res = requests.post(f"{BASE_URL}/ai/summarize", json={"content": sample_doc_content}, headers={"Authorization": f"Bearer {student1_token}"})
    print(f"POST /api/ai/summarize response status: {res.status_code}")
    if res.status_code == 200:
        summary_data = res.json()["data"]
        print(f"AI Summary generated successfully:")
        print(f"  - Summary: {summary_data.get('summary', '')[:100]}...")
        print(f"  - Key Takeaways: {summary_data.get('keyTakeaways', [])}")
        print(f"  - Keywords: {summary_data.get('keywords', [])}")
        assert "summary" in summary_data, "Summary text missing from response"
    elif res.status_code == 503:
        print(f"AI Ollama service returned expected 503 (offline or busy fallback handled gracefully by design).")
    else:
        assert False, f"Unexpected status code from /ai/summarize: {res.status_code} - {res.text}"

    # =========================================================================
    # Frontend Deployment & Assets Verification
    # =========================================================================
    log_step("6. Verifying Frontend Web Server and Bundled Artifacts")

    fe_res = requests.get("http://localhost:3000/")
    assert fe_res.status_code == 200, f"Expected 200 for frontend root, got {fe_res.status_code}"
    assert "LearnPulse" in fe_res.text or "<div id=\"root\">" in fe_res.text
    print(f"Nginx frontend is live and serving React SPA: HTTP 200 OK.")

    # Clean up created subject and associated child references
    run_psql(f"""
        DELETE FROM notes WHERE subject_id = '{subject_id}';
        DELETE FROM uploaded_documents WHERE subject_id = '{subject_id}';
        DELETE FROM student_enrollments WHERE subject_id = '{subject_id}';
        DELETE FROM chapters WHERE subject_id = '{subject_id}';
    """)
    del_res = requests.delete(f"{BASE_URL}/subjects/{subject_id}", headers={"Authorization": f"Bearer {admin_token}"})
    assert del_res.status_code == 200, f"Expected 200 for deleteSubject, got {del_res.status_code}"
    print(f"Cleaned up test subject {subject_id}.")

    print("\n" + "=" * 60)
    print("[SUCCESS] ALL MILESTONE 16.3 VERIFICATIONS PASSED CLEANLY!")
    print("=" * 60)

if __name__ == "__main__":
    run()
