import React, { useState, useEffect, useRef } from "react";

// ==========================================
// ASSESSMENT PRO
// SECURE LOCK SCREEN — VERSION 1
// ==========================================

type Props = {
  onUnlock: (password: string) => Promise<void>;
  reason?: "startup" | "manual" | "inactivity";
};

const paths = {
  shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zm-4-11 3 3 5-5",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  eyeOff:
    "m3 3 18 18M10 5c7-1 12 7 12 7s-1 2-4 4M6 6c-3 2-4 6-4 6s4 7 10 7c2 0 4-1 5-2",
  warning: "M12 3 2 21h20L12 3zm0 6v5m0 3h.01",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8h.01",
};

type IconName = keyof typeof paths;

function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

// ==========================================
// LOCK SCREEN COMPONENT
// ==========================================

export default function LockScreen({ onUnlock, reason = "startup" }: Props) {
  const [password, setPassword] = useState("");

  const [visible, setVisible] = useState(false);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [attempts, setAttempts] = useState(0);

  const [blockedUntil, setBlockedUntil] = useState(0);

  const [remaining, setRemaining] = useState(0);

  const [showHelp, setShowHelp] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const busyRef = useRef(false);

  const mountedRef = useRef(true);

  // ========================================
  // COMPONENT LIFECYCLE
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // ========================================
  // TEMPORARY ATTEMPT COOLDOWN
  // ========================================

  useEffect(() => {
    function updateCountdown() {
      const seconds = Math.max(
        0,
        Math.ceil((blockedUntil - Date.now()) / 1000)
      );

      setRemaining(seconds);
    }

    updateCountdown();

    if (blockedUntil <= Date.now()) {
      return;
    }

    const timer = window.setInterval(updateCountdown, 250);

    return () => {
      window.clearInterval(timer);
    };
  }, [blockedUntil]);

  // ========================================
  // UNLOCK APPLICATION
  // ========================================

  async function handleUnlock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      busyRef.current ||
      Date.now() < blockedUntil ||
      !password ||
      password.length > 256
    ) {
      return;
    }

    busyRef.current = true;

    setBusy(true);
    setError("");
    setVisible(false);

    const submittedPassword = password;

    // Remove the password from the input.
    setPassword("");

    try {
      await onUnlock(submittedPassword);

      if (mountedRef.current) {
        setAttempts(0);
        setBlockedUntil(0);
        setRemaining(0);
      }
    } catch {
      if (!mountedRef.current) return;

      const nextAttempts = attempts + 1;

      setAttempts(nextAttempts);

      // Temporary cooldown after repeated
      // unsuccessful unlock attempts.
      if (nextAttempts >= 5) {
        const delay = Math.min(300, 30 * Math.pow(2, nextAttempts - 5));

        setBlockedUntil(Date.now() + delay * 1000);

        setRemaining(delay);

        setError(
          "Too many unsuccessful attempts. Please wait before trying again."
        );
      } else {
        setError(
          "Unable to unlock. Check your password. If the problem continues, your security data may be damaged."
        );
      }
    } finally {
      busyRef.current = false;

      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }

  const description =
    reason === "inactivity"
      ? "Your application was locked automatically to protect your records."
      : reason === "manual"
      ? "Your application is locked. Enter your password to continue."
      : "Enter your password to access your assessment records.";

  return (
    <main className="ap-lock-screen">
      <style>{css}</style>

      <div className="ap-lock-wrapper">
        {/* APPLICATION BRANDING */}

        <header className="ap-lock-brand">
          <div className="ap-lock-logo">
            <Icon name="shield" size={39} />
          </div>

          <h1>Assessment Pro</h1>

          <p>Continuous Assessment Assistant</p>
        </header>

        {/* PASSWORD CARD */}

        <section className="ap-lock-card" aria-labelledby="ap-lock-title">
          <div className="ap-lock-card-header">
            <div className="ap-lock-symbol">
              <Icon name="lock" size={30} />
            </div>

            <h2 id="ap-lock-title">
              {reason === "startup" ? "Welcome back" : "Application locked"}
            </h2>

            <p>{description}</p>
          </div>

          <form onSubmit={handleUnlock}>
            <label htmlFor="ap-unlock-password" className="ap-lock-label">
              Password
            </label>

            <div className="ap-lock-input">
              <Icon name="lock" size={19} />

              <input
                ref={inputRef}
                id="ap-unlock-password"
                type={visible ? "text" : "password"}
                value={password}
                placeholder="Enter your password"
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={256}
                disabled={busy || remaining > 0}
                aria-invalid={!!error}
                aria-describedby={error ? "ap-lock-error" : undefined}
                onChange={(event) => {
                  setPassword(event.target.value);

                  if (remaining === 0) {
                    setError("");
                  }
                }}
              />

              <button
                type="button"
                className="ap-lock-visibility"
                aria-label={visible ? "Hide password" : "Show password"}
                disabled={busy || remaining > 0}
                onClick={() => setVisible((previous) => !previous)}
              >
                <Icon name={visible ? "eyeOff" : "eye"} size={21} />
              </button>
            </div>

            {/* ERROR MESSAGE */}

            {error && (
              <div id="ap-lock-error" className="ap-lock-error" role="alert">
                <Icon name="warning" size={20} />

                <span>{error}</span>
              </div>
            )}

            {/* TEMPORARY COOLDOWN */}

            {remaining > 0 && (
              <div className="ap-lock-countdown" role="status">
                Try again in{" "}
                <strong>
                  {Math.floor(remaining / 60)}:
                  {String(remaining % 60).padStart(2, "0")}
                </strong>
              </div>
            )}

            {/* UNLOCK BUTTON */}

            <button
              type="submit"
              className="ap-lock-submit"
              disabled={busy || !password || remaining > 0}
            >
              {busy ? (
                <>
                  <span className="ap-lock-spinner" aria-hidden="true" />
                  Unlocking...
                </>
              ) : (
                <>
                  Unlock Assessment Pro
                  <Icon name="arrow" size={19} />
                </>
              )}
            </button>
          </form>

          {/* PASSWORD RECOVERY INFORMATION */}

          <button
            type="button"
            className="ap-lock-help-button"
            aria-expanded={showHelp}
            onClick={() => setShowHelp((previous) => !previous)}
          >
            Forgot your password?
          </button>

          {showHelp && (
            <div className="ap-lock-help">
              <Icon name="info" size={20} />

              <div>
                <strong>Password recovery</strong>

                <p>
                  Your password is used to decrypt your confidential records.
                </p>

                <p>
                  There is no online account or automatic password recovery
                  service.
                </p>

                <p>
                  Keep any existing backups safe. Do not clear your browser
                  storage or reset the application, as this could permanently
                  delete your records.
                </p>
              </div>
            </div>
          )}

          {/* SECURITY FOOTER */}

          <div className="ap-lock-protection">
            <Icon name="shield" size={18} />

            <span>AES-256-GCM local protection</span>
          </div>
        </section>

        <footer className="ap-lock-footer">
          <p>Your records. Your device. Your privacy.</p>

          <small>No online account required</small>
        </footer>
      </div>
    </main>
  );
}

// ==========================================
// LOCK SCREEN DESIGN
// ==========================================

const css = `
  
  .ap-lock-screen {
    --lock-blue: #315b99;
    --lock-ink: #203653;
    --lock-muted: #728198;
    --lock-border: #dce4ef;
  
    position: fixed;
    inset: 0;
    z-index: 99999;
  
    display: flex;
    align-items: safe center;
    justify-content: center;
  
    width: 100%;
    min-height: 100vh;
    min-height: 100dvh;
  
    padding: 24px;
    overflow-y: auto;
  
    background:
      radial-gradient(
        ellipse at top left,
        #e2ebf9 0%,
        transparent 55%
      ),
      radial-gradient(
        ellipse at bottom right,
        #e8e5f5 0%,
        transparent 50%
      ),
      #f3f6fb;
  
    color: var(--lock-ink);
    font-family: inherit;
  }
  
  .ap-lock-screen * {
    box-sizing: border-box;
  }
  
  .ap-lock-screen h1,
  .ap-lock-screen h2,
  .ap-lock-screen p {
    margin: 0;
  }
  
  .ap-lock-screen svg {
    flex-shrink: 0;
  }
  
  .ap-lock-screen button,
  .ap-lock-screen input {
    font-family: inherit;
  }
  
  .ap-lock-screen button {
    cursor: pointer;
    touch-action: manipulation;
  }
  
  .ap-lock-screen button:disabled {
    cursor: not-allowed;
    opacity: .55;
  }
  
  .ap-lock-screen button:focus-visible,
  .ap-lock-screen input:focus-visible {
    outline: 3px solid #92b5e7;
    outline-offset: 3px;
  }
  
  /* MAIN WRAPPER */
  
  .ap-lock-wrapper {
    width: 100%;
    max-width: 440px;
    margin: auto;
  }
  
  /* BRANDING */
  
  .ap-lock-brand {
    text-align: center;
    margin-bottom: 26px;
  }
  
  .ap-lock-logo {
    display: grid;
    place-items: center;
  
    width: 76px;
    height: 76px;
  
    margin: 0 auto 17px;
  
    background:
      linear-gradient(
        145deg,
        #4775b6,
        #274d87
      );
  
    color: white;
    border-radius: 23px;
  
    box-shadow:
      0 8px 24px #315b9930;
  }
  
  .ap-lock-brand h1 {
    font-size: 29px;
    font-weight: 800;
    letter-spacing: -.9px;
    color: var(--lock-ink);
  }
  
  .ap-lock-brand p {
    font-size: 12px;
    color: var(--lock-muted);
    margin-top: 7px;
    letter-spacing: .2px;
  }
  
  /* WHITE PASSWORD CARD */
  
  .ap-lock-card {
    background: white;
  
    border: 1px solid
      var(--lock-border);
  
    border-radius: 23px;
  
    padding: 28px;
  
    box-shadow:
      0 15px 45px #2036530d;
  }
  
  .ap-lock-card-header {
    text-align: center;
    margin-bottom: 25px;
  }
  
  .ap-lock-symbol {
    display: grid;
    place-items: center;
  
    width: 61px;
    height: 61px;
  
    margin: 0 auto 15px;
  
    background: #e8effb;
    color: var(--lock-blue);
  
    border-radius: 50%;
  }
  
  .ap-lock-card-header h2 {
    font-size: 23px;
    font-weight: 750;
    letter-spacing: -.4px;
  }
  
  .ap-lock-card-header p {
    font-size: 13px;
    line-height: 1.7;
    color: var(--lock-muted);
    margin-top: 9px;
  }
  
  /* PASSWORD INPUT */
  
  .ap-lock-label {
    display: block;
    font-size: 13px;
    font-weight: 700;
    margin-bottom: 9px;
  }
  
  .ap-lock-input {
    display: flex;
    align-items: center;
  
    width: 100%;
    min-height: 53px;
  
    gap: 9px;
    padding-left: 13px;
  
    border: 1px solid
      var(--lock-border);
  
    border-radius: 12px;
  
    background: #f6f8fb;
    color: var(--lock-muted);
  }
  
  .ap-lock-input:focus-within {
    border-color: #779ed4;
    box-shadow:
      0 0 0 3px #315b9910;
  }
  
  .ap-lock-screen .ap-lock-input input {
    flex: 1;
    width: 100%;
    min-width: 0;
    min-height: 51px;
  
    margin: 0;
    padding: 10px 0;
  
    border: 0;
    border-radius: 0;
  
    background: transparent;
  
    font-size: 16px;
    color: var(--lock-ink);
  }
  
  .ap-lock-input input::placeholder {
    color: #9aa8ba;
    font-size: 13px;
  }
  
  .ap-lock-screen .ap-lock-visibility {
    display: grid;
    place-items: center;
  
    width: 46px;
    height: 46px;
  
    flex-shrink: 0;
  
    background: transparent;
    border: 0;
    color: var(--lock-muted);
    padding: 0;
  }
  
  /* UNLOCK BUTTON */
  
  .ap-lock-screen .ap-lock-submit {
    display: flex;
    align-items: center;
    justify-content: center;
  
    width: 100%;
    min-height: 51px;
  
    gap: 10px;
    padding: 13px;
    margin-top: 17px;
  
    background:
      linear-gradient(
        135deg,
        #3d6bad,
        #315b99
      );
  
    color: white;
  
    border: 0;
    border-radius: 12px;
  
    font-size: 14px;
    font-weight: 700;
  
    box-shadow:
      0 5px 14px #315b991c;
  }
  
  .ap-lock-screen
  .ap-lock-submit:not(:disabled):active {
    transform: scale(.99);
  }
  
  /* ERROR MESSAGE */
  
  .ap-lock-error {
    display: flex;
    align-items: flex-start;
  
    gap: 9px;
    padding: 12px;
    margin-top: 12px;
  
    background: #fff0f3;
    color: #b84c63;
  
    border: 1px solid #f5dce2;
    border-radius: 10px;
  
    font-size: 12px;
    line-height: 1.6;
  }
  
  .ap-lock-countdown {
    padding: 12px;
    margin-top: 10px;
  
    background: #fff3db;
    color: #946c26;
  
    border-radius: 9px;
  
    font-size: 13px;
    text-align: center;
  }
  
  .ap-lock-countdown strong {
    font-variant-numeric: tabular-nums;
  }
  
  /* PASSWORD HELP */
  
  .ap-lock-screen .ap-lock-help-button {
    display: block;
  
    margin: 17px auto 0;
    padding: 8px;
  
    background: transparent;
    border: 0;
  
    color: var(--lock-blue);
  
    font-size: 12px;
    font-weight: 600;
  }
  
  .ap-lock-help {
    display: flex;
    align-items: flex-start;
  
    gap: 9px;
    margin-top: 10px;
    padding: 13px;
  
    background: #edf3fd;
    color: #315b99;
  
    border-radius: 10px;
  
    font-size: 12px;
    line-height: 1.7;
  }
  
  .ap-lock-help p {
    margin-top: 7px;
  }
  
  /* PROTECTION INDICATOR */
  
  .ap-lock-protection {
    display: flex;
    align-items: center;
    justify-content: center;
  
    gap: 7px;
  
    padding-top: 18px;
    margin-top: 18px;
  
    border-top: 1px solid #edf1f6;
  
    color: #238260;
  
    font-size: 11px;
    font-weight: 600;
  }
  
  /* FOOTER */
  
  .ap-lock-footer {
    text-align: center;
    padding: 24px 0 5px;
    color: var(--lock-muted);
  }
  
  .ap-lock-footer p {
    font-size: 12px;
    font-weight: 600;
  }
  
  .ap-lock-footer small {
    display: block;
    font-size: 11px;
    margin-top: 7px;
  }
  
  /* LOADING ANIMATION */
  
  .ap-lock-spinner {
    display: inline-block;
  
    width: 18px;
    height: 18px;
  
    border: 2px solid #ffffff60;
    border-top-color: white;
  
    border-radius: 50%;
  
    animation:
      ap-lock-spin .8s linear infinite;
  }
  
  @keyframes ap-lock-spin {
    to {
      transform: rotate(360deg);
    }
  }
  
  /* MOBILE AND TABLET SUPPORT */
  
  @media (max-width: 480px) {
    .ap-lock-screen {
      padding: 18px;
    }
  
    .ap-lock-card {
      padding: 22px 18px;
      border-radius: 19px;
    }
  
    .ap-lock-brand h1 {
      font-size: 25px;
    }
  
    .ap-lock-card-header h2 {
      font-size: 21px;
    }
  
    .ap-lock-logo {
      width: 66px;
      height: 66px;
    }
  }
  
  @media (max-height: 650px) {
    .ap-lock-brand {
      margin-bottom: 17px;
    }
  
    .ap-lock-logo {
      width: 57px;
      height: 57px;
      margin-bottom: 10px;
    }
  
    .ap-lock-card {
      padding-top: 19px;
      padding-bottom: 19px;
    }
  
    .ap-lock-footer {
      padding-top: 15px;
    }
  }
  
  @media (prefers-reduced-motion: reduce) {
    .ap-lock-spinner {
      animation: none;
    }
  
    .ap-lock-screen * {
      transition: none !important;
    }
  }
  
  `;
