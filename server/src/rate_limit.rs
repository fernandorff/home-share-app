//! In-memory rate limits, per process (design: one instance matches today's limits; two servers on one database
//! give a client at most twice the limit, accepted).

use std::{
    collections::HashMap,
    sync::{LazyLock, Mutex},
    time::{Duration, Instant},
};

/// rateLimit (src/lib/rate-limit.ts): at most `max` hits per window, per key, in this process.
static HITS: LazyLock<Mutex<HashMap<String, Vec<Instant>>>> = LazyLock::new(Default::default);

pub fn allow(key: String, max: usize, window: Duration) -> bool {
    let now = Instant::now();
    let mut hits = HITS.lock().unwrap_or_else(|e| e.into_inner());
    let recent = hits.entry(key).or_default();
    recent.retain(|t| now - *t < window);
    recent.push(now);
    let allowed = recent.len() <= max;
    if hits.len() > 5000 {
        hits.retain(|_, v| v.iter().any(|t| now - *t < window));
    }
    allowed
}

/// True when `key` already has `max` hits inside the window; records nothing (pair it with `allow` on a failure).
pub fn exhausted(key: &str, max: usize, window: Duration) -> bool {
    let now = Instant::now();
    let hits = HITS.lock().unwrap_or_else(|e| e.into_inner());
    hits.get(key).is_some_and(|v| v.iter().filter(|t| now - **t < window).count() >= max)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rate_limit_window() {
        let key = || "test:rate".to_string();
        assert!((0..3).all(|_| allow(key(), 3, Duration::from_secs(60))));
        assert!(!allow(key(), 3, Duration::from_secs(60)));
        assert!(exhausted("test:rate", 3, Duration::from_secs(60)) && !exhausted("test:none", 3, Duration::from_secs(60)));
    }
}
