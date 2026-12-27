import React, { ReactNode } from "react";

export default function SecurityProvider({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}

export function ConnectedSecurityCentre() {
  return (
    <div
      style={{
        padding: 25,
        background: "#ffffff",
        borderRadius: 18,
        border: "1px solid #dce4ef",
        color: "#203653",
      }}
    >
      <h2>Privacy & Local Storage</h2>

      <p>Assessment Pro uses local browser storage.</p>

      <hr />

      <p>Application access: Open</p>
      <p>Password protection: Disabled</p>
      <p>Automatic locking: Disabled</p>
      <p>Local data encryption: Disabled</p>
      <p>Online account: Not required</p>

      <div
        style={{
          padding: 16,
          marginTop: 20,
          background: "#fff3db",
          borderRadius: 12,
          lineHeight: 1.7,
          color: "#8b672b",
        }}
      >
        Remember to export regular backups. Clearing browser data may delete
        your locally stored assessment records.
      </div>
    </div>
  );
}
