//! Auth basics (criteria 5–9), driven by the handler list so each entry is checked against a real extractor.

use super::*;
use crate::auth::Claims;

fn is_auth(path: &str) -> bool {
    path.starts_with("/api/auth")
}

/// No cookie, garbage, an expired token and a token signed with another secret, all for Alice's real id.
fn bad_cookies(alice: &User) -> Vec<Option<String>> {
    let claims = Claims { user_id: alice.id as i64, public_id: alice.public_id.clone(), name: alice.name.clone(), session_version: 0, auth_at: None, iat: 0, exp: None };
    let now = chrono::Utc::now().timestamp();
    let month_ago = now - 31 * 24 * 60 * 60;
    let expired = Keys::new(SECRET).sign(&claims, month_ago, month_ago);
    let foreign = Keys::new("another-secret").sign(&claims, now, now);
    [None, Some("garbage"), Some(expired.as_str()), Some(foreign.as_str())].map(|t| t.map(|t| format!("{SESSION_COOKIE}={t}"))).into()
}

/// Criteria 5 and 6.
#[tokio::test]
async fn requests_without_a_valid_session_are_refused() {
    let fx = two_houses().await;
    let (before_a, before_b) = (fingerprint(&fx.state, fx.a.id).await, fingerprint(&fx.state, fx.b.id).await);
    let gated: Vec<_> = HANDLERS.iter().filter(|h| matches!(h.2, Guard::House | Guard::Session)).collect();
    assert_eq!((gated.iter().filter(|h| !is_auth(h.1)).count(), gated.iter().filter(|h| is_auth(h.1)).count()), (57, 5));
    for cookie in bad_cookies(&fx.alice) {
        for (method, path, _) in &gated {
            let res = request(&fx.app, method, &fill(path), cookie.as_deref(), body_for(method)).await;
            if is_auth(path) {
                res.refused(401, "NOT_AUTHENTICATED");
            } else {
                assert_eq!(res.is(401).text, r#"{"error":"Not authenticated"}"#);
            }
        }
    }
    unchanged(&fx.state, fx.a.id, &before_a).await;
    unchanged(&fx.state, fx.b.id, &before_b).await;
}

/// Criterion 7.
#[tokio::test]
async fn a_revoked_session_is_refused_everywhere() {
    let fx = two_houses().await;
    let alice = fx.alice.in_house(fx.a.id);
    alice.send("POST", "/api/auth/logout-all", json!({})).await.is(200);
    let before = fingerprint(&fx.state, fx.a.id).await;
    let session: Vec<_> = HANDLERS.iter().filter(|h| matches!(h.2, Guard::House | Guard::Session)).collect();
    assert_eq!(session.len(), 62);
    for (method, path, _) in session {
        let res = alice.send(method, &fill(path), body_for(method)).await.refused(401, "SESSION_REVOKED");
        assert_eq!(res.cookie(SESSION_COOKIE).as_deref(), Some(""), "{method} {path} must clear the session cookie");
    }
    unchanged(&fx.state, fx.a.id, &before).await;
}

/// Criterion 8.
#[tokio::test]
async fn a_person_without_a_house_gets_no_group() {
    let (app, _) = server();
    let loner = register(&app, "Lone", &suffix()).await;
    let house: Vec<_> = HANDLERS.iter().filter(|h| h.2 == Guard::House).collect();
    assert_eq!(house.len(), 48);
    for (method, path, _) in house {
        loner.send(method, &fill(path), body_for(method)).await.refused(403, "NO_GROUP");
    }
}

/// Criterion 9 (the suite never sets CRON_SECRET; a wrong bearer is refused either way).
#[tokio::test]
async fn cron_routes_need_their_bearer() {
    let fx = two_houses().await;
    let (before_a, before_b) = (fingerprint(&fx.state, fx.a.id).await, fingerprint(&fx.state, fx.b.id).await);
    let cron: Vec<_> = HANDLERS.iter().filter(|h| h.2 == Guard::Bearer).collect();
    assert_eq!(cron.len(), 2);
    for (method, path, _) in cron {
        request(&fx.app, method, path, None, Value::Null).await.refused(401, "CRON_UNAUTHORIZED");
        request(&fx.app, method, path, Some(&fx.alice.cookie()), Value::Null).await.refused(401, "CRON_UNAUTHORIZED");
        let wrong = Request::builder().method(*method).uri(*path).header(header::AUTHORIZATION, "Bearer not-the-secret").body(Body::empty()).unwrap();
        assert_eq!(fx.app.clone().oneshot(wrong).await.unwrap().status(), StatusCode::UNAUTHORIZED, "{method} {path} with a wrong bearer");
    }
    unchanged(&fx.state, fx.a.id, &before_a).await;
    unchanged(&fx.state, fx.b.id, &before_b).await;
}

/// A page number far past the data is an empty page, not an overflow (panic in debug, negative OFFSET in release).
#[tokio::test]
async fn a_huge_page_number_is_an_empty_page() {
    let fx = two_houses().await;
    let res = fx.alice.get("/api/expenses?page=9223372036854775807&pageSize=100000").await.is(200);
    assert_eq!(res.body["expenses"], Value::Array(vec![]));
}

/// Password guessing against one account is capped per username: a per-IP limit alone is beaten by rotating the
/// client-supplied X-Real-IP header (Cloudflare passes it through to the origin).
#[tokio::test]
async fn guessing_one_password_is_rate_limited_per_username() {
    let (app, _) = server();
    let victim = register(&app, "Guess", &suffix()).await;
    let attempt = || request(&app, "POST", "/api/auth/login", None, json!({ "username": victim.username, "password": "wrong1234x" }));
    let right = || request(&app, "POST", "/api/auth/login", None, json!({ "username": victim.username, "password": "pass1234word" }));
    for _ in 0..12 {
        right().await.is(200); // correct logins are not counted
    }
    for _ in 0..10 {
        attempt().await.refused(401, "INVALID_CREDENTIALS");
    }
    attempt().await.refused(429, "RATE_LIMITED");
}

/// The form clears notes by sending `notes: null`; a body without the key keeps them (spec of PUT /api/expenses).
#[tokio::test]
async fn null_notes_clear_an_expense_note() {
    let fx = two_houses().await;
    let alice = fx.alice.in_house(fx.a.id);
    let body = |notes: Value| json!({ "description": "Notes", "amount": 3, "payerId": alice.id, "notes": notes });
    let id = alice.send("POST", "/api/expenses", body(json!("keep me"))).await.is(201).body["expense"]["publicId"].as_str().unwrap().to_string();
    let path = format!("/api/expenses/{id}");
    let mut without = body(Value::Null);
    without.as_object_mut().unwrap().remove("notes");
    assert_eq!(alice.send("PUT", &path, without).await.is(200).body["expense"]["notes"], json!("keep me"));
    assert_eq!(alice.send("PUT", &path, body(Value::Null)).await.is(200).body["expense"]["notes"], Value::Null);
}

/// A tiny amount that rounds to 0.00 is refused, for an expense and for a payment.
#[tokio::test]
async fn amounts_that_round_to_zero_are_refused() {
    let fx = two_houses().await;
    let alice = fx.alice.in_house(fx.a.id);
    alice.send("POST", "/api/expenses", json!({ "description": "x", "amount": 1e-10, "payerId": alice.id })).await.refused(400, "AMOUNT_INVALID");
    alice.send("POST", "/api/settlements", json!({ "fromUserId": fx.bea.id, "toUserId": alice.id, "amount": 1e-10 })).await.refused(400, "AMOUNT_INVALID");
    let rule = json!({ "description": "x", "amount": 1e-10, "payerId": alice.id, "dayOfMonth": 5 });
    alice.send("POST", "/api/recurring-expenses", rule).await.refused(400, "AMOUNT_INVALID");
}

/// An id that is not an integer is the caller's mistake (400), not a server failure.
#[tokio::test]
async fn non_integer_payer_or_participant_is_refused() {
    let fx = two_houses().await;
    let alice = fx.alice.in_house(fx.a.id);
    let message = "Payer or participant is not a member of this house";
    let bodies = [
        json!({ "description": "x", "amount": 1, "payerId": alice.id.to_string() }),
        json!({ "description": "x", "amount": 1, "payerId": alice.id, "splitEqually": false, "participants": [{ "userId": alice.id.to_string(), "amount": 1 }] }),
    ];
    let valid = json!({ "description": "x", "amount": 1, "payerId": alice.id });
    let id = alice.send("POST", "/api/expenses", valid).await.is(201).body["expense"]["publicId"].as_str().unwrap().to_string();
    for body in bodies {
        alice.send("POST", "/api/expenses", body.clone()).await.refused(400, message);
        alice.send("PUT", &format!("/api/expenses/{id}"), body).await.refused(400, message);
    }
}

/// A payment is deleted only by who recorded it, who paid it, or a house admin (the same rule as expenses).
#[tokio::test]
async fn only_the_recorder_payer_or_admin_deletes_a_payment() {
    let fx = two_houses().await;
    let (alice, bea) = (fx.alice.in_house(fx.a.id), fx.bea.in_house(fx.a.id));
    let record = |who: &User, from: i32, to: i32| {
        let who = who.clone();
        async move {
            let res = who.send("POST", "/api/settlements", json!({ "fromUserId": from, "toUserId": to, "amount": 5 })).await.is(201);
            format!("/api/settlements/{}", res.body["settlement"]["publicId"].as_str().unwrap())
        }
    };
    // Bea (not an admin) is only the recipient of what Alice recorded and paid: refused.
    let path = record(&alice, alice.id, bea.id).await;
    bea.send("DELETE", &path, Value::Null).await.refused(403, "NOT_SETTLEMENT_OWNER");
    alice.send("DELETE", &path, Value::Null).await.is(200);
    // Bea recorded it (Alice paid): allowed without being an admin.
    let path = record(&bea, alice.id, bea.id).await;
    bea.send("DELETE", &path, Value::Null).await.is(200);
    // Bea paid it (Alice recorded it): allowed too.
    let path = record(&alice, bea.id, alice.id).await;
    bea.send("DELETE", &path, Value::Null).await.is(200);
}

/// Joining waits for a leave in progress: read before the last admin's exit, the joiner would come in as a plain
/// member of a house with no admin. The test plays the leave by hand (same lock as `remove_member`).
#[tokio::test]
async fn joining_while_the_last_admin_leaves_makes_the_joiner_admin() {
    let (app, state) = server();
    let sfx = suffix();
    let (alice, bea, carl) = (register(&app, "Alice", &sfx).await, register(&app, "Bea", &sfx).await, register(&app, "Carl", &sfx).await);
    // A first join (Bea) and a rejoin (Carl, who had left) take different branches.
    for (joiner, rejoin) in [(bea, false), (carl, true)] {
        let (house, _, code) = create_house(&alice, &format!("Race {sfx} {rejoin}")).await;
        if rejoin {
            join(&joiner, &code).await;
            joiner.in_house(house).send("POST", "/api/groups/active/leave", Value::Null).await.is(200);
        }
        let mut db = state.pool.get().await.expect("connection");
        let tx = db.transaction().await.expect("transaction");
        tx.execute(r#"SELECT 1 FROM "Group" WHERE "id" = $1 FOR UPDATE"#, &[&house]).await.expect("lock");
        tx.execute(r#"UPDATE "GroupMember" SET "leftAt" = now() WHERE "groupId" = $1 AND "userId" = $2"#, &[&house, &alice.id]).await.expect("leave");
        let joining = tokio::spawn({
            let (joiner, code) = (joiner.clone(), code.clone());
            async move { join(&joiner, &code).await }
        });
        tokio::time::sleep(std::time::Duration::from_millis(500)).await;
        tx.commit().await.expect("commit");
        joining.await.expect("join");
        let role: String = db
            .query_one(r#"SELECT "role"::text FROM "GroupMember" WHERE "groupId" = $1 AND "userId" = $2 AND "leftAt" IS NULL"#, &[&house, &joiner.id])
            .await
            .expect("membership")
            .get(0);
        assert_eq!(role, "ADMIN", "rejoin: {rejoin}");
    }
}
