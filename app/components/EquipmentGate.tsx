"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { assetPath } from "../../lib/paths";

// Easter egg: 2 clicks within 1.5 s on the wrapped text opens a code prompt for the lab equipment board.
// Only a hash of the code is kept here. This is a casual filter, not access control:
// the repository is public and /equipment/ itself is reachable by URL.
const REQUIRED_CLICKS = 2;
const WINDOW_MS = 1500;
const CODE_HASH = "cc14141e"; // FNV-1a of the lab code
const BOARD_PATH = "/equipment/";

function fnv1a(text: string) {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text.trim())) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export default function EquipmentGate({ children }: { children: ReactNode }) {
  const clicks = useRef<number[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function handleClick() {
    const now = Date.now();
    clicks.current = [...clicks.current.filter((t) => now - t < WINDOW_MS), now];
    if (clicks.current.length >= REQUIRED_CLICKS) {
      clicks.current = [];
      setCode("");
      setError(false);
      setOpen(true);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (fnv1a(code) === CODE_HASH) {
      window.location.href = assetPath(BOARD_PATH);
    } else {
      setError(true);
      setCode("");
      inputRef.current?.focus();
    }
  }

  return (
    <>
      <span className="equipment-gate-trigger" onClick={handleClick}>{children}</span>
      {open && (
        <div className="equipment-gate-backdrop" onClick={() => setOpen(false)}>
          <form
            className="equipment-gate"
            role="dialog"
            aria-modal="true"
            aria-label="Lab access code"
            onClick={(e) => e.stopPropagation()}
            onSubmit={submit}
          >
            <p className="equipment-gate-title">Lab access</p>
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              name="lab-code"
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
              value={code}
              onChange={(e) => { setCode(e.target.value); setError(false); }}
              placeholder="Code"
              aria-invalid={error}
            />
            {error && <p className="equipment-gate-error">Wrong code</p>}
            <div className="equipment-gate-actions">
              <button type="button" onClick={() => setOpen(false)}>Cancel</button>
              <button type="submit" className="primary">Enter</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
