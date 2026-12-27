import React, { useState } from "react";

import {
  SecurityConfig,
  isSecuritySupported,
  validatePassword,
  getPasswordStrength,
  runSecuritySelfTest,
} from "./security";

// ==========================================
// ASSESSMENT PRO — SECURITY CENTRE
// ==========================================

type Props = {
  config: SecurityConfig | null;
  onEnable: (password: string, minutes: number) => Promise<void>;
  onChangePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<void>;
  onChangeTimeout: (minutes: number) => Promise<void>;
  onLock: () => void;
};

type Panel = "setup" | "password" | "timeout" | null;

const icons = {
  shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zm-4-11 3 3 5-5",
  warning: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11zm0-15v5m0 4h.01",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  key: "M14 3a6 6 0 1 1-4 10L3 20v-4l3-3h3l2-2a6 6 0 0 1 3-8z",
  timer: "M9 2h6m-3 5v6l4 2M12 5a9 9 0 1 0 0 18 9 9 0 0 0 0-18z",
  database:
    "M3 6a9 3 0 0 0 18 0 9 3 0 0 0-18 0zm0 0v6a9 3 0 0 0 18 0V6M3 12v6a9 3 0 0 0 18 0v-6",
  test: "M9 3h6m-5 0v7L4 19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2l-6-9V3M7 15h10",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  eyeOff:
    "m3 3 18 18M10 5c7-1 12 7 12 7s-1 2-4 4M6 6c-3 2-4 6-4 6s4 7 10 7c2 0 4-1 5-2",
  check: "m4 12 5 5L20 6",
  chevron: "m9 6 6 6-6 6",
  close: "m6 6 12 12M18 6 6 18",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8h.01",
};

type IconName = keyof typeof icons;

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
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
      <path d={icons[name]} />
    </svg>
  );
}

// ==========================================
// PASSWORD INPUT
// ==========================================

function PasswordInput({
  label,
  value,
  onChange,
  disabled,
  autoComplete = "new-password",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="sec-field">
      <span>{label}</span>

      <div className="sec-password-input">
        <input
          type={visible ? "text" : "password"}
          value={value}
          maxLength={256}
          disabled={disabled}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
        />

        <button
          type="button"
          disabled={disabled}
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((old) => !old)}
        >
          <Icon name={visible ? "eyeOff" : "eye"} />
        </button>
      </div>
    </label>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function SecurityCentre({
  config,
  onEnable,
  onChangePassword,
  onChangeTimeout,
  onLock,
}: Props) {
  const [panel, setPanel] = useState<Panel>(null);

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");

  const [minutes, setMinutes] = useState(config?.autoLockMinutes ?? 5);

  const [busy, setBusy] = useState(false);

  const [acknowledged, setAcknowledged] = useState(false);

  const [message, setMessage] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);

  const supported = isSecuritySupported();

  const enabled = config !== null;

  const strength = getPasswordStrength(password);

  const passwordErrors = validatePassword(password);

  const matches = password === confirmPassword;

  function clearPasswords() {
    setPassword("");
    setConfirmPassword("");
    setCurrentPassword("");
    setAcknowledged(false);
  }

  function openPanel(next: Panel) {
    if (busy) return;

    clearPasswords();
    setMinutes(config?.autoLockMinutes ?? 5);
    setMessage(null);
    setPanel(next);
  }

  function closePanel() {
    if (busy) return;

    clearPasswords();
    setPanel(null);
  }

  async function enableProtection() {
    if (
      busy ||
      enabled ||
      !supported ||
      !acknowledged ||
      passwordErrors.length > 0 ||
      !matches
    ) {
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      await onEnable(password, minutes);

      clearPasswords();
      setPanel(null);

      setMessage({
        type: "success",
        text: "Security setup completed successfully.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Security setup failed.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function changePassword() {
    if (
      busy ||
      !enabled ||
      !currentPassword ||
      passwordErrors.length > 0 ||
      !matches ||
      password === currentPassword
    ) {
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      await onChangePassword(currentPassword, password);

      clearPasswords();
      setPanel(null);

      setMessage({
        type: "success",
        text: "Password changed successfully.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Could not change the password.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function saveTimeout() {
    if (busy || !enabled) return;

    setBusy(true);
    setMessage(null);

    try {
      await onChangeTimeout(minutes);

      setPanel(null);

      setMessage({
        type: "success",
        text: "Automatic lock settings updated.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error instanceof Error ? error.message : "Could not update settings.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function testSecurity() {
    if (busy || !supported) return;

    setBusy(true);

    setMessage({
      type: "info",
      text: "Running encryption tests...",
    });

    try {
      const result = await runSecuritySelfTest();

      setMessage({
        type: result.passed ? "success" : "error",
        text: result.message,
      });
    } catch {
      setMessage({
        type: "error",
        text: "Security test failed.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sec-container">
      <style>{css}</style>

      {/* HEADER */}

      <header className="sec-header">
        <div className="sec-header-icon">
          <Icon name="shield" size={29} />
        </div>

        <div>
          <h1>Security Centre</h1>
          <p>Privacy &amp; data protection</p>
        </div>
      </header>

      {/* BROWSER WARNING */}

      {!supported && (
        <div className="sec-message sec-error">
          <Icon name="warning" />

          <span>
            Encryption requires HTTPS and a supported browser. Open the secure
            version of Assessment Pro.
          </span>
        </div>
      )}

      {/* PROTECTION STATUS */}

      <section className="sec-status">
        <div
          className={"sec-status-icon " + (enabled ? "sec-green" : "sec-amber")}
        >
          <Icon name={enabled ? "shield" : "warning"} size={37} />
        </div>

        <h2>{enabled ? "Protection enabled" : "Protection not configured"}</h2>

        <p>
          {enabled
            ? "Security is configured for this device."
            : "Set up security to protect confidential pupil records."}
        </p>

        {enabled ? (
          <span className="sec-encryption-label">
            <Icon name="lock" size={15} />
            AES-256-GCM
          </span>
        ) : (
          <button
            type="button"
            className="sec-primary"
            disabled={!supported || busy}
            onClick={() => openPanel("setup")}
          >
            <Icon name="shield" />
            Set up protection
          </button>
        )}
      </section>

      {/* STATUS MESSAGES */}

      {message && (
        <div
          className={"sec-message sec-" + message.type}
          role="status"
          aria-live="polite"
        >
          <Icon
            name={
              message.type === "success"
                ? "check"
                : message.type === "error"
                ? "warning"
                : "info"
            }
          />

          <span>{message.text}</span>
        </div>
      )}

      {/* SECURITY FEATURES */}

      <h2 className="sec-section-title">Security settings</h2>

      <div className="sec-options">
        <div className="sec-option">
          <div className="sec-feature-icon sec-blue">
            <Icon name="lock" size={23} />
          </div>

          <div className="sec-option-text">
            <strong>Password protection</strong>

            <small>{enabled ? "Password configured" : "Not configured"}</small>
          </div>

          <span className={enabled ? "sec-enabled" : "sec-disabled"}>
            {enabled ? "Enabled" : "Off"}
          </span>
        </div>

        <div className="sec-option">
          <div className="sec-feature-icon sec-green">
            <Icon name="database" size={23} />
          </div>

          <div className="sec-option-text">
            <strong>Data encryption</strong>

            <small>AES-256-GCM local encryption</small>
          </div>

          <span className={enabled ? "sec-enabled" : "sec-disabled"}>
            {enabled ? "Configured" : "Off"}
          </span>
        </div>

        <button
          type="button"
          className="sec-option"
          disabled={!enabled || busy}
          onClick={() => openPanel("timeout")}
        >
          <div className="sec-feature-icon sec-purple">
            <Icon name="timer" size={23} />
          </div>

          <div className="sec-option-text">
            <strong>Automatic lock</strong>

            <small>
              After {config?.autoLockMinutes ?? 5} minutes of inactivity
            </small>
          </div>

          <Icon name="chevron" />
        </button>

        <button
          type="button"
          className="sec-option"
          disabled={!enabled || busy}
          onClick={() => openPanel("password")}
        >
          <div className="sec-feature-icon sec-orange">
            <Icon name="key" size={23} />
          </div>

          <div className="sec-option-text">
            <strong>Change password</strong>

            <small>Update your security credentials</small>
          </div>

          <Icon name="chevron" />
        </button>

        <button
          type="button"
          className="sec-option"
          disabled={!supported || busy}
          onClick={testSecurity}
        >
          <div className="sec-feature-icon sec-cyan">
            <Icon name="test" size={23} />
          </div>

          <div className="sec-option-text">
            <strong>Security self-test</strong>

            <small>Verify encryption and password functionality</small>
          </div>

          <Icon name="chevron" />
        </button>
      </div>

      {/* LOCK APPLICATION */}

      <button
        type="button"
        className="sec-primary sec-lock-now"
        disabled={!enabled || busy}
        onClick={onLock}
      >
        <Icon name="lock" />
        Lock application now
      </button>

      {/* PRIVACY INFORMATION */}

      <section className="sec-information">
        <Icon name="info" size={22} />

        <div>
          <h3>Important security information</h3>

          <p>
            Keep your password somewhere safe. Forgotten passwords cannot be
            recovered automatically.
          </p>

          <p>
            Encryption does not replace backups or protect against malicious
            software on an unlocked device.
          </p>

          <p>Existing unencrypted backup files must be protected separately.</p>
        </div>
      </section>

      {/* SETUP / PASSWORD / TIMEOUT PANEL */}

      {panel && (
        <section className="sec-editor">
          <div className="sec-editor-heading">
            <h2>
              {panel === "setup"
                ? "Set up protection"
                : panel === "password"
                ? "Change password"
                : "Automatic lock"}
            </h2>

            <button
              type="button"
              className="sec-close"
              aria-label="Close security settings"
              disabled={busy}
              onClick={closePanel}
            >
              <Icon name="close" />
            </button>
          </div>

          {panel === "password" && (
            <PasswordInput
              label="Current password"
              value={currentPassword}
              onChange={setCurrentPassword}
              disabled={busy}
              autoComplete="current-password"
            />
          )}

          {(panel === "setup" || panel === "password") && (
            <>
              <PasswordInput
                label={panel === "setup" ? "Create password" : "New password"}
                value={password}
                onChange={setPassword}
                disabled={busy}
              />

              <div className="sec-strength">
                <div className="sec-strength-track">
                  <div
                    style={{
                      width: (strength.score / 6) * 100 + "%",
                      background: strength.colour,
                    }}
                  />
                </div>

                <small
                  style={{
                    color: strength.colour,
                  }}
                >
                  {password ? strength.label : "Enter a password"}
                </small>
              </div>

              <p className="sec-hint">
                Use a long, unique password or a passphrase of at least 12
                characters.
              </p>

              {password &&
                passwordErrors.map((error) => (
                  <p key={error} className="sec-field-error">
                    {error}
                  </p>
                ))}

              <PasswordInput
                label="Confirm password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                disabled={busy}
              />

              {confirmPassword && !matches && (
                <p className="sec-field-error">Passwords do not match.</p>
              )}
            </>
          )}

          {(panel === "setup" || panel === "timeout") && (
            <label className="sec-field">
              <span>Automatic lock duration</span>

              <select
                value={minutes}
                disabled={busy}
                onChange={(e) => setMinutes(Number(e.target.value))}
              >
                <option value={1}>1 minute</option>

                <option value={5}>5 minutes</option>

                <option value={10}>10 minutes</option>

                <option value={15}>15 minutes</option>

                <option value={30}>30 minutes</option>

                <option value={60}>60 minutes</option>
              </select>
            </label>
          )}

          {panel === "setup" && (
            <label className="sec-confirmation">
              <input
                type="checkbox"
                checked={acknowledged}
                disabled={busy}
                onChange={(e) => setAcknowledged(e.target.checked)}
              />

              <span>
                I have backed up my existing records and understand that losing
                my password could make encrypted data unrecoverable.
              </span>
            </label>
          )}

          {message?.type === "error" && (
            <div className="sec-message sec-error" role="alert">
              <Icon name="warning" />
              <span>{message.text}</span>
            </div>
          )}

          <div className="sec-editor-actions">
            <button
              type="button"
              className="sec-secondary"
              disabled={busy}
              onClick={closePanel}
            >
              Cancel
            </button>

            {panel === "setup" && (
              <button
                type="button"
                className="sec-primary"
                disabled={
                  busy ||
                  !supported ||
                  !acknowledged ||
                  passwordErrors.length > 0 ||
                  !matches
                }
                onClick={enableProtection}
              >
                {busy ? "Securing records..." : "Enable protection"}
              </button>
            )}

            {panel === "password" && (
              <button
                type="button"
                className="sec-primary"
                disabled={
                  busy ||
                  !currentPassword ||
                  passwordErrors.length > 0 ||
                  !matches ||
                  password === currentPassword
                }
                onClick={changePassword}
              >
                {busy ? "Updating..." : "Change password"}
              </button>
            )}

            {panel === "timeout" && (
              <button
                type="button"
                className="sec-primary"
                disabled={busy}
                onClick={saveTimeout}
              >
                {busy ? "Saving..." : "Save settings"}
              </button>
            )}
          </div>
        </section>
      )}

      <footer className="sec-footer">
        <Icon name="shield" size={15} />
        Local protection · No online account required
      </footer>
    </div>
  );
}

// ==========================================
// SECURITY CENTRE DESIGN
// ==========================================

const css = `

.sec-container {
  --sec-ink: #243952;
  --sec-muted: #728198;
  --sec-border: #e0e7ef;
  --sec-blue: #315b99;
  color: var(--sec-ink);
  font-family: inherit;
  min-width: 0;
  container-type: inline-size;
}

.sec-container * {
  box-sizing: border-box;
}

.sec-container h1,
.sec-container h2,
.sec-container h3,
.sec-container p {
  margin: 0;
}

.sec-container svg {
  flex-shrink: 0;
}

.sec-container button,
.sec-container input,
.sec-container select {
  font-family: inherit;
}

.sec-container button {
  cursor: pointer;
  touch-action: manipulation;
}

.sec-container button:disabled {
  opacity: .45;
  cursor: not-allowed;
}

.sec-container button:focus-visible,
.sec-container input:focus-visible,
.sec-container select:focus-visible {
  outline: 3px solid #92b5e7;
  outline-offset: 2px;
}

/* HEADER */

.sec-header {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 20px;
}

.sec-header-icon {
  display: grid;
  place-items: center;
  width: 51px;
  height: 51px;
  flex-shrink: 0;
  border-radius: 15px;
  background: #e8effb;
  color: #315b99;
}

.sec-header h1 {
  font-size: 25px;
  letter-spacing: -.6px;
}

.sec-header p {
  color: var(--sec-muted);
  font-size: 12px;
  margin-top: 5px;
}

/* SECURITY STATUS */

.sec-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  background: white;
  border: 1px solid var(--sec-border);
  border-radius: 17px;
  padding: 25px 18px;
  gap: 12px;
}

.sec-status-icon {
  display: grid;
  place-items: center;
  width: 76px;
  height: 76px;
  border-radius: 50%;
}

.sec-status h2 {
  font-size: 21px;
}

.sec-status p {
  font-size: 13px;
  color: var(--sec-muted);
  line-height: 1.7;
  max-width: 420px;
}

.sec-encryption-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 13px;
  border-radius: 9px;
  background: #e5f5ec;
  color: #238260;
  font-size: 12px;
  font-weight: 700;
}

/* COLOURS */

.sec-blue {
  background: #e8effb;
  color: #315b99;
}

.sec-green {
  background: #e5f5ec;
  color: #238260;
}

.sec-amber {
  background: #fff3db;
  color: #a47a28;
}

.sec-purple {
  background: #f2eafa;
  color: #7951a8;
}

.sec-orange {
  background: #fff0e3;
  color: #b36b35;
}

.sec-cyan {
  background: #e4f3f7;
  color: #287d91;
}

/* SECURITY OPTIONS */

.sec-section-title {
  font-size: 18px;
  margin: 24px 0 12px !important;
}

.sec-options {
  display: grid;
  gap: 10px;
}

.sec-container .sec-option {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 76px;
  padding: 13px;
  border: 1px solid var(--sec-border);
  border-radius: 13px;
  background: white;
  color: var(--sec-ink);
  text-align: left;
}

.sec-feature-icon {
  display: grid;
  place-items: center;
  width: 43px;
  height: 43px;
  border-radius: 12px;
  flex-shrink: 0;
}

.sec-option-text {
  flex: 1;
  min-width: 0;
}

.sec-option-text strong {
  display: block;
  font-size: 14px;
  font-weight: 700;
}

.sec-option-text small {
  display: block;
  color: var(--sec-muted);
  font-size: 11px;
  margin-top: 5px;
  line-height: 1.5;
}

.sec-enabled,
.sec-disabled {
  font-size: 10px;
  font-weight: 700;
  padding: 6px 9px;
  border-radius: 7px;
}

.sec-enabled {
  background: #e5f5ec;
  color: #238260;
}

.sec-disabled {
  background: #edf1f6;
  color: #728198;
}

/* BUTTONS */

.sec-container .sec-primary,
.sec-container .sec-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 46px;
  border-radius: 10px;
  padding: 12px 18px;
  font-size: 13px;
  font-weight: 700;
}

.sec-container .sec-primary {
  background: #315b99;
  color: white;
  border: 1px solid #315b99;
}

.sec-container .sec-secondary {
  background: #f1f4f8;
  color: #536b8b;
  border: 1px solid var(--sec-border);
}

.sec-container .sec-lock-now {
  width: 100%;
  margin: 17px 0;
}

/* INFORMATION */

.sec-information {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 15px;
  background: #edf3fd;
  color: #315b99;
  border: 1px solid #dce6f5;
  border-radius: 13px;
}

.sec-information h3 {
  font-size: 13px;
  margin-bottom: 8px;
}

.sec-information p {
  color: #536b8b;
  font-size: 12px;
  line-height: 1.7;
  margin-top: 7px;
}

/* MESSAGES */

.sec-message {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  border-radius: 10px;
  padding: 13px;
  font-size: 12px;
  line-height: 1.7;
  margin: 12px 0;
}

.sec-success {
  background: #e5f5ec;
  color: #238260;
}

.sec-error {
  background: #fff0f3;
  color: #b84c63;
}

.sec-info {
  background: #e8effb;
  color: #315b99;
}

/* SETTINGS EDITOR */

.sec-editor {
  background: white;
  border: 1px solid var(--sec-border);
  border-radius: 15px;
  padding: 20px;
  margin-top: 20px;
  box-shadow: 0 4px 18px #2439520d;
}

.sec-editor-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.sec-editor-heading h2 {
  font-size: 18px;
}

.sec-container .sec-close {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 9px;
  border: 1px solid var(--sec-border);
  background: #f1f4f8;
  color: #728198;
}

.sec-field {
  display: block;
  margin-bottom: 15px;
}

.sec-field > span {
  display: block;
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 7px;
}

.sec-password-input {
  display: flex;
  align-items: center;
  border: 1px solid var(--sec-border);
  background: #f6f8fb;
  border-radius: 10px;
  overflow: hidden;
}

.sec-container .sec-password-input input {
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: 48px;
  border: 0;
  background: transparent;
  padding: 12px;
  margin: 0;
  color: var(--sec-ink);
  font-size: 16px;
}

.sec-container .sec-password-input button {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  background: transparent;
  border: 0;
  color: #728198;
  padding: 0;
}

.sec-container .sec-field select {
  width: 100%;
  min-height: 46px;
  border: 1px solid var(--sec-border);
  background: #f6f8fb;
  border-radius: 10px;
  color: var(--sec-ink);
  padding: 10px 12px;
  font-size: 14px;
}

/* PASSWORD STRENGTH */

.sec-strength {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.sec-strength-track {
  flex: 1;
  height: 7px;
  background: #edf1f6;
  border-radius: 10px;
  overflow: hidden;
}

.sec-strength-track > div {
  height: 100%;
  border-radius: 10px;
  transition: width .2s;
}

.sec-strength small {
  font-size: 11px;
  font-weight: 700;
}

.sec-hint {
  font-size: 11px;
  color: var(--sec-muted);
  line-height: 1.7;
  margin-bottom: 15px !important;
}

.sec-field-error {
  font-size: 12px;
  color: #b84c63;
  margin: 8px 0 !important;
}

/* BACKUP CONFIRMATION */

.sec-confirmation {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 13px;
  border-radius: 10px;
  background: #fff3db;
  color: #8b672b;
  font-size: 12px;
  line-height: 1.7;
  margin: 15px 0;
}

.sec-confirmation input {
  width: 19px;
  height: 19px;
  flex-shrink: 0;
  accent-color: #315b99;
  margin: 2px 0 0;
}

.sec-editor-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 20px;
}

/* FOOTER */

.sec-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 7px;
  padding: 22px 5px;
  color: var(--sec-muted);
  font-size: 11px;
  text-align: center;
}

/* RESPONSIVE DESIGN */

@container (max-width: 480px) {
  .sec-header h1 {
    font-size: 22px;
  }

  .sec-status h2 {
    font-size: 18px;
  }

  .sec-editor {
    padding: 14px;
  }

  .sec-editor-actions button {
    flex: 1;
  }

  .sec-container .sec-option {
    gap: 9px;
    padding: 11px;
  }

  .sec-feature-icon {
    width: 39px;
    height: 39px;
  }

  .sec-option-text strong {
    font-size: 13px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sec-container * {
    transition: none !important;
  }
}

`;
