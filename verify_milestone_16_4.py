#!/usr/bin/env python3
"""
Verify Milestone 16.4: Final Audit Remediation
Exercises live Docker backend (http://localhost:8080) and frontend (http://localhost:3000).
"""

import sys
import uuid
import json
import urllib.request
import urllib.error

BACKEND_BASE = "http://localhost:8080"
FRONTEND_BASE = "http://localhost:3000"

def make_request(method, path, data=None, token=None, base=BACKEND_BASE):
    url = f"{base}{path}"
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    body = json.dumps(data).encode("utf-8") if data is not None else None
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            status = resp.status
            resp_body = resp.read().decode("utf-8")
            try:
                parsed = json.loads(resp_body)
            except Exception:
                parsed = resp_body
            return status, parsed
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            parsed = json.loads(err_body)
        except Exception:
            parsed = err_body
        return e.code, parsed

def register_or_login(email, password, role="STUDENT", first="Test", last="User"):
    # Try register
    reg_data = {
        "email": email,
        "password": password,
        "role": role,
        "firstName": first,
        "lastName": last,
        "enrollmentNumber": f"ENR-{uuid.uuid4().hex[:6]}" if role == "STUDENT" else None
    }
    status, res = make_request("POST", "/api/auth/register", reg_data)
    if status == 201:
        return res["data"]["accessToken"], res["data"]["user"]["id"] if "user" in res.get("data", {}) else res["data"].get("userId")
    
    # Try login
    login_data = {"email": email, "password": password}
    status, res = make_request("POST", "/api/auth/login", login_data)
    if status == 200:
        token = res["data"]["accessToken"]
        user_id = res["data"].get("userId") or res["data"].get("user", {}).get("id")
        return token, user_id
    raise RuntimeError(f"Failed to authenticate {email}: {res}")

def run_tests():
    print("=" * 70)
    print("LEARNPULSE AI LMS - MILESTONE 16.4 LIVE E2E VERIFICATION")
    print("=" * 70)

    passed = 0
    total = 0

    suffix = uuid.uuid4().hex[:6]
    student_email = f"student_16_4_{suffix}@learnpulse.ai"
    teacher_email = f"teacher_16_4_{suffix}@learnpulse.ai"
    admin_email = "admin@learnpulse.ai"
    password = "Password123!"

    print("\n[STEP 1] Provisioning test users...")
    student_token, student_id = register_or_login(student_email, password, "STUDENT", "Student", "16.4")
    print(f"  ✓ Student: {student_email} (ID: {student_id})")

    teacher_token, teacher_id = register_or_login(teacher_email, password, "TEACHER", "Teacher", "16.4")
    print(f"  ✓ Teacher: {teacher_email} (ID: {teacher_id})")

    admin_token, admin_id = register_or_login(admin_email, password, "ADMIN", "Admin", "Master")
    print(f"  ✓ Admin: {admin_email} (ID: {admin_id})")

    # Verify Teacher so they can create curriculum/quizzes
    make_request("POST", f"/api/admin/teachers/{teacher_id}/approve", token=admin_token)

    # -------------------------------------------------------------
    # GAP-15: Student Self-Enrollment
    # -------------------------------------------------------------
    total += 1
    print("\n[TEST 1] GAP-15: Student Self-Enrollment Workflow")
    # Admin creates subject
    subj_data = {"name": f"Cloud Computing {suffix}", "code": f"CC{suffix[:4].upper()}", "description": "Distributed architectures"}
    s, subj_res = make_request("POST", "/api/subjects", subj_data, admin_token)
    assert s in (200, 201), f"Failed to create subject: {subj_res}"
    subject_id = subj_res["data"]["id"]

    # Student self-enrolls
    s, enr_res = make_request("POST", f"/api/student/enrollment/subjects/{subject_id}", token=student_token)
    if s in (200, 201) and enr_res.get("status") == "success" and enr_res["data"]["status"] == "ACTIVE":
        print(f"  ✓ GAP-15 PASSED: Student successfully self-enrolled in subject {subject_id}")
        passed += 1
    else:
        print(f"  ✗ GAP-15 FAILED: {s} - {enr_res}")

    # -------------------------------------------------------------
    # GAP-10: Single-Question Answer Reveal Practice Mode
    # -------------------------------------------------------------
    total += 1
    print("\n[TEST 2] GAP-10: Practice Mode Single-Question Reveal")
    # Teacher creates chapter and quiz
    chap_data = {"title": f"Intro to Cloud {suffix}", "description": "Cloud primitives", "chapterNumber": 1}
    s, chap_res = make_request("POST", f"/api/subjects/{subject_id}/chapters", chap_data, teacher_token)
    chapter_id = chap_res["data"]["id"]

    quiz_data = {
        "title": f"Cloud Quiz {suffix}",
        "subjectId": subject_id,
        "chapterId": chapter_id,
        "quizType": "CHAPTER_QUIZ",
        "timeLimit": 15,
        "totalMarks": 10,
        "questions": [
            {
                "questionText": "What does IaaS stand for?",
                "optionA": "Infrastructure as a Service",
                "optionB": "Internet as a Service",
                "optionC": "Integration as a Service",
                "optionD": "Information as a Service",
                "correctAnswer": "A",
                "explanation": "IaaS stands for Infrastructure as a Service, providing virtualized computing resources.",
                "marks": 5
            }
        ]
    }
    s, quiz_res = make_request("POST", "/api/teacher/create-quiz", quiz_data, teacher_token)
    assert s in (200, 201), f"Failed to create quiz: {quiz_res}"
    quiz_id = quiz_res["data"]["id"]
    question_id = quiz_res["data"]["questions"][0]["id"]

    # Publish quiz
    make_request("POST", f"/api/teacher/quizzes/{quiz_id}/publish", token=teacher_token)

    # Student practice mode reveal
    reveal_data = {"selectedOption": "A"}
    s, rev_res = make_request("POST", f"/api/quizzes/{quiz_id}/questions/{question_id}/reveal", reveal_data, student_token)
    if (s == 200 and rev_res.get("status") == "success" and
        rev_res["data"]["correctAnswer"] == "A" and
        rev_res["data"]["isCorrect"] is True and
        rev_res["data"]["explanation"]):
        print(f"  ✓ GAP-10 PASSED: Practice mode question reveal returned correctAnswer='A', isCorrect=True, explanation='{rev_res['data']['explanation']}'")
        passed += 1
    else:
        print(f"  ✗ GAP-10 FAILED: {s} - {rev_res}")

    # -------------------------------------------------------------
    # GAP-11: Admin User Profile Editing
    # -------------------------------------------------------------
    total += 1
    print("\n[TEST 3] GAP-11: Admin User Administrative Profile Editing")
    profile_edit = {
        "firstName": "Alexander",
        "lastName": "Turing",
        "department": "Computer Science & AI",
        "enrollmentNumber": f"ALX-{suffix}"
    }
    s, prof_res = make_request("PATCH", f"/api/admin/users/{student_id}", profile_edit, admin_token)
    if (s == 200 and prof_res.get("status") == "success" and
        prof_res["data"]["firstName"] == "Alexander" and
        prof_res["data"]["department"] == "Computer Science & AI"):
        print(f"  ✓ GAP-11 PASSED: Admin successfully updated profile (Alexander Turing, Computer Science & AI)")
        passed += 1
    else:
        print(f"  ✗ GAP-11 FAILED: {s} - {prof_res}")

    # -------------------------------------------------------------
    # EXT-01: Admin Analytics Endpoint
    # -------------------------------------------------------------
    total += 1
    print("\n[TEST 4] EXT-01: Admin Analytics Live Fallback / API Check")
    s, summary_res = make_request("GET", "/api/admin/analytics/summary", token=admin_token)
    if s == 200 and summary_res.get("status") == "success" and "totalUsers" in summary_res.get("data", {}):
        print(f"  ✓ EXT-01 PASSED: Platform summary returned totalUsers={summary_res['data']['totalUsers']}")
        passed += 1
    else:
        print(f"  ✗ EXT-01 FAILED: {s} - {summary_res}")

    # -------------------------------------------------------------
    # EXT-03: Student Flashcard Persistence
    # -------------------------------------------------------------
    total += 1
    print("\n[TEST 5] EXT-03: Student Flashcard Persistence")
    fc_data = {
        "deckTitle": f"Cloud Concepts {suffix}",
        "question": "What is Cloud Elasticity?",
        "answer": "The ability to dynamically scale resources up or down on demand."
    }
    s, fc_save = make_request("POST", "/api/student/flashcards", fc_data, student_token)
    assert s in (200, 201), f"Flashcard save failed: {fc_save}"
    fc_id = fc_save["data"]["id"]

    s, fc_list = make_request("GET", "/api/student/flashcards", token=student_token)
    found_fc = any(item["id"] == fc_id for item in fc_list.get("data", []))

    # Clean up flashcard
    s_del, _ = make_request("DELETE", f"/api/student/flashcards/{fc_id}", token=student_token)

    if found_fc and s_del == 200:
        print(f"  ✓ EXT-03 PASSED: Flashcard saved, retrieved from PostgreSQL, and deleted")
        passed += 1
    else:
        print(f"  ✗ EXT-03 FAILED: found={found_fc}, del_status={s_del}")

    # -------------------------------------------------------------
    # EXT-04: Student Code Explanation Persistence
    # -------------------------------------------------------------
    total += 1
    print("\n[TEST 6] EXT-04: Student Code Explanation History Persistence")
    code_data = {
        "language": "python",
        "codeSnippet": "def fib(n):\n    return n if n <= 1 else fib(n-1) + fib(n-2)",
        "summary": "Recursive Fibonacci generator",
        "timeComplexity": "O(2^n)",
        "spaceComplexity": "O(n)"
    }
    s, code_save = make_request("POST", "/api/student/code-explanations", code_data, student_token)
    assert s in (200, 201), f"Code explanation save failed: {code_save}"
    code_id = code_save["data"]["id"]

    s, code_list = make_request("GET", "/api/student/code-explanations", token=student_token)
    found_code = any(item["id"] == code_id for item in code_list.get("data", []))

    if found_code:
        print(f"  ✓ EXT-04 PASSED: Code explanation record persisted and retrieved from history")
        passed += 1
    else:
        print(f"  ✗ EXT-04 FAILED: found={found_code}")

    # -------------------------------------------------------------
    # EXT-05: Student Study Plan Persistence
    # -------------------------------------------------------------
    total += 1
    print("\n[TEST 7] EXT-05: Student Study Plan Persistence")
    plan_data = {
        "title": f"Midterm Prep {suffix}",
        "examDate": "2026-12-15",
        "dailyHours": 4,
        "subjects": "Cloud Computing, Algorithms",
        "planJson": json.dumps({"schedule": [{"day": 1, "topic": "Virtualization", "hours": 4}]})
    }
    s, plan_save = make_request("POST", "/api/student/study-plans", plan_data, student_token)
    assert s in (200, 201), f"Study plan save failed: {plan_save}"
    plan_id = plan_save["data"]["id"]

    s, plan_list = make_request("GET", "/api/student/study-plans", token=student_token)
    found_plan = any(item["id"] == plan_id for item in plan_list.get("data", []))

    # Clean up plan
    s_del_plan, _ = make_request("DELETE", f"/api/student/study-plans/{plan_id}", token=student_token)

    if found_plan and s_del_plan == 200:
        print(f"  ✓ EXT-05 PASSED: Study plan persisted, retrieved from PostgreSQL, and deleted")
        passed += 1
    else:
        print(f"  ✗ EXT-05 FAILED: found={found_plan}, del_status={s_del_plan}")

    # -------------------------------------------------------------
    # GAP-13 & GAP-14: Frontend Routes Verification
    # -------------------------------------------------------------
    total += 1
    print("\n[TEST 8] GAP-13 & GAP-14: Frontend SPA Routes & Navigation Redirection")
    s_practice, body_practice = make_request("GET", "/student/practice", base=FRONTEND_BASE)
    s_results, body_results = make_request("GET", "/student/results", base=FRONTEND_BASE)

    routes_ok = s_practice == 200 and s_results == 200 and "LearnPulse" in str(body_practice)
    if routes_ok:
        print(f"  ✓ GAP-13 & GAP-14 PASSED: /student/practice and /student/results served with HTTP 200 by Nginx SPA")
        passed += 1
    else:
        print(f"  ✗ GAP-13 & GAP-14 FAILED: s_practice={s_practice}, s_results={s_results}")

    print("\n" + "=" * 70)
    print(f"VERIFICATION SUMMARY: {passed}/{total} tests passed ({round((passed/total)*100)}%)")
    print("=" * 70)

    if passed == total:
        print("\n>>> ALL MILESTONE 16.4 VERIFICATION CHECKS PASSED SUCCESSFULLY! <<<\n")
        return 0
    else:
        print("\n>>> SOME VERIFICATION CHECKS FAILED! <<<\n")
        return 1

if __name__ == "__main__":
    sys.exit(run_tests())
