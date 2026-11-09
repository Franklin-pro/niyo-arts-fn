"use client";

import Link from "next/link";
import { Button, Result } from "antd";

// Catches render errors in any route segment. The real error is not shown to the
// visitor, because it can contain internal details; Next logs it on the server.
export default function RouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="page-intro" role="alert" style={{ padding: "4rem 1rem" }}>
      <Result
        status="error"
        title="Something went wrong"
        subTitle="This page could not be displayed. Please try again, or go back to the home page."
        extra={[
          <Button key="retry" type="primary" onClick={() => reset()}>Try again</Button>,
          <Link key="home" href="/"><Button>Back to home</Button></Link>,
        ]}
      />
    </main>
  );
}
