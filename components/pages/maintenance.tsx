"use client";

import Image from "next/image";

export function MaintenancePage() {
  return (
    <main className="maintenance-page" role="alert">
      <Image src="/niyo-arts-rn-v.png" alt="Niyo Arts Gallery" width={180} height={103} priority />
      <p className="maintenance-kicker">Niyo Arts / Service update</p>
      <h1>We’ll be back soon</h1>
      <p className="maintenance-copy">
        Our services are temporarily unavailable while we carry out maintenance. Please check back shortly.
      </p>
      <button className="maintenance-retry" type="button" onClick={() => window.location.reload()}>
        Try again
      </button>
    </main>
  );
}
