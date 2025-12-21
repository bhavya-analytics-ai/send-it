"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

type Tone = "flirty" | "ragebait" | "trash talk" | "block speedrun";

const API_BASE = "http://127.0.0.1:8000";

const MAX_CLICKS = 3;
const WINDOW_MS = 60_000;

function nowMs() {
  return Date.now();
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export default function TextInput() {
  const [text, setText] = useState("");
  const [tone, setTone] = useState<Tone>("flirty");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<string[]>([]);

  // Rate limit tracking: store click timestamps
  const clickTimesRef = useRef<number[]>([]);
  const [cooldownMs, setCooldownMs] = useState(0);

  // Abort in-flight rewrite
  const inFlightRef = useRef<AbortController | null>(null);

  // Keep a timer ticking while on cooldown
  useEffect(() => {
    if (cooldownMs <= 0) return;

    const t = setInterval(() => {
      const times = clickTimesRef.current.filter((ts) => nowMs() - ts < WINDOW_MS);
      clickTimesRef.current = times;

      if (times.length < MAX_CLICKS) {
        setCooldownMs(0);
        return;
      }

      const oldest = times[0];
      const remaining = WINDOW_MS - (nowMs() - oldest);
      setCooldownMs(clamp(remaining, 0, WINDOW_MS));
    }, 200);

    return () => clearInterval(t);
  }, [cooldownMs]);

  const rateState = useMemo(() => {
    const times = clickTimesRef.current.filter((ts) => nowMs() - ts < WINDOW_MS);
    clickTimesRef.current = times;

    const used = times.length;
    const left = MAX_CLICKS - used;

    if (left > 0) {
      return {
        used,
        left,
        locked: false,
        nextInMs: 0,
      };
    }

    const oldest = times[0] ?? nowMs();
    const nextInMs = clamp(WINDOW_MS - (nowMs() - oldest), 0, WINDOW_MS);

    return {
      used,
      left: 0,
      locked: true,
      nextInMs,
    };
  }, [results, loading, cooldownMs, text, tone]);

  function registerClickOrLock(): { ok: boolean; nextInMs: number } {
    const t = nowMs();
    const times = clickTimesRef.current.filter((ts) => t - ts < WINDOW_MS);

    if (times.length >= MAX_CLICKS) {
      const oldest = times[0];
      const nextInMs = clamp(WINDOW_MS - (t - oldest), 0, WINDOW_MS);
      clickTimesRef.current = times;
      setCooldownMs(nextInMs);
      return { ok: false, nextInMs };
    }

    times.push(t);
    clickTimesRef.current = times;

    const left = MAX_CLICKS - times.length;
    if (left <= 0) {
      const oldest = times[0];
      const nextInMs = clamp(WINDOW_MS - (t - oldest), 0, WINDOW_MS);
      setCooldownMs(nextInMs);
    }

    return { ok: true, nextInMs: 0 };
  }

  async function rewriteOnce() {
    const clean = text.trim();
    if (!clean) {
      setResults((prev) => ["⚠️ Type something first.", ...prev]);
      return;
    }

    // client-side rate limit (3 per minute)
    const rl = registerClickOrLock();
    if (!rl.ok) {
      const s = Math.ceil(rl.nextInMs / 1000);
      setResults((prev) => [`⏳ Rate limit: wait ${s}s.`, ...prev]);
      return;
    }

    // Abort previous request if any (prevents piling)
    if (inFlightRef.current) {
      inFlightRef.current.abort();
    }

    const controller = new AbortController();
    inFlightRef.current = controller;

    // Hard timeout so UI never hangs
    const timeoutId = setTimeout(() => controller.abort(), 12_000);

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/rewrite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ text: clean, tone }),
      });

      const data = (await res.json().catch(() => null)) as { rewritten?: string } | null;

      const rewritten = data?.rewritten?.trim();
      if (!rewritten) {
        setResults((prev) => ["⚠️ Couldn't rewrite. Try again.", ...prev]);
        return;
      }

      setResults((prev) => [rewritten, ...prev]);
    } catch (err: any) {
      if (err?.name === "AbortError") {
        setResults((prev) => ["⚠️ Request aborted / timed out. Try again.", ...prev]);
      } else {
        setResults((prev) => ["⚠️ Couldn't rewrite. Try again.", ...prev]);
      }
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
      // only clear if it's still the same controller
      if (inFlightRef.current === controller) {
        inFlightRef.current = null;
      }
    }
  }

  function clearAll() {
    if (inFlightRef.current) inFlightRef.current.abort();
    inFlightRef.current = null;
    setLoading(false);
    setResults([]);
    setText("");
  }

  const locked = rateState.locked || cooldownMs > 0;
  const nextIn = locked ? Math.ceil((cooldownMs > 0 ? cooldownMs : rateState.nextInMs) / 1000) : 0;

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "24px 16px" }}>
      <h1 style={{ textAlign: "center", marginBottom: 18, letterSpacing: 1 }}>SEND IT</h1>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste your message..."
        style={{
          width: "100%",
          minHeight: 130,
          padding: 14,
          fontSize: 16,
          borderRadius: 8,
          border: "1px solid #222",
          outline: "none",
          resize: "vertical",
        }}
      />

      <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
        {(["flirty", "ragebait", "trash talk", "block speedrun"] as Tone[]).map((t) => {
          const active = tone === t;
          return (
            <button
              key={t}
              onClick={() => setTone(t)}
              style={{
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #222",
                background: active ? "#000" : "#fff",
                color: active ? "#fff" : "#000",
                cursor: "pointer",
              }}
            >
              {t}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 12, alignItems: "center" }}>
        <button
          onClick={rewriteOnce}
          disabled={loading || locked}
          style={{
            padding: "10px 18px",
            borderRadius: 6,
            border: "1px solid #000",
            background: loading || locked ? "#111" : "#000",
            color: "#fff",
            cursor: loading || locked ? "not-allowed" : "pointer",
            minWidth: 120,
          }}
        >
          {loading ? "Rewriting..." : locked ? "Wait..." : "Rewrite"}
        </button>

        <button
          onClick={clearAll}
          style={{
            padding: "10px 18px",
            borderRadius: 6,
            border: "1px solid #222",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          Clear
        </button>

        <div style={{ marginLeft: "auto", fontSize: 13, opacity: 0.85 }}>
          <span style={{ fontWeight: 600 }}>3 clicks / 1 min</span>
          <span style={{ marginLeft: 10 }}>
            {locked ? `next in ${nextIn}s` : `${rateState.left} left`}
          </span>
        </div>
      </div>

      {/* Countdown bar */}
      <div style={{ marginTop: 10 }}>
        <div
          style={{
            height: 6,
            width: "100%",
            background: "#eee",
            borderRadius: 99,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              width: locked ? `${(1 - (cooldownMs / WINDOW_MS)) * 100}%` : "100%",
              background: "#000",
              transition: "width 0.2s linear",
            }}
          />
        </div>
      </div>

      <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 10 }}>
        {results.map((r, idx) => (
          <div
            key={`${idx}-${r.slice(0, 20)}`}
            style={{
              border: "1px solid #222",
              borderRadius: 8,
              padding: 14,
              fontSize: 15,
              background: "#fff",
            }}
          >
            {r}
          </div>
        ))}
      </div>
    </div>
  );
}
