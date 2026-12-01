"use client";

import Script from "next/script";
import { useState } from "react";

type PaddleClient = {
  Environment: { set: (environment: "sandbox") => void };
  Initialize: (args: { token: string; checkout?: { settings?: { displayMode: "overlay" } } }) => void;
};

declare global { interface Window { Paddle?: PaddleClient } }

export function CheckoutLoader({token,sandbox}:{token:string;sandbox:boolean}) {
  const [status,setStatus] = useState("Opening secure checkout…");
  return <>
    <Script src="https://cdn.paddle.com/paddle/v2/paddle.js" strategy="afterInteractive" onLoad={() => {
      try {
        const Paddle = window.Paddle;
        if (!Paddle) throw new Error("Paddle.js unavailable");
        if (sandbox) Paddle.Environment.set("sandbox");
        Paddle.Initialize({token,checkout:{settings:{displayMode:"overlay"}}});
        const tx = new URLSearchParams(window.location.search).get("_ptxn");
        if (!tx) setStatus("No payment transaction was supplied. Return to Settings → Billing to begin checkout.");
        else setStatus("If the payment window did not open, reload this page or check browser pop-up protection.");
        // Paddle.js automatically handles a _ptxn payment link when initialized.
      } catch {
        setStatus("Paddle checkout could not load. Check the token, sandbox setting and approved domain.");
      }
    }} onError={() => setStatus("Paddle checkout script could not be loaded. Try again.")} />
    <p role="status" className="text-sm text-[var(--text-secondary)]">{status}</p>
  </>;
}
