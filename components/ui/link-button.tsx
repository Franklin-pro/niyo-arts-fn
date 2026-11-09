"use client";

import { Button } from "antd";
import type { ButtonProps } from "antd";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

type LinkButtonProps = Omit<ButtonProps, "href"> & { href: string };

function isModifiedClick(event: MouseEvent<HTMLElement>) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

/**
 * An antd Button that is an <a href> (so middle-click and "copy link" still work)
 * but navigates inside the app for same-site paths. A plain `href` on Button
 * triggers a full page reload, which throws away client state and re-downloads
 * the app.
 */
export function LinkButton({ href, onClick, target, ...props }: LinkButtonProps) {
  const router = useRouter();
  const isInternal = href.startsWith("/") && !href.startsWith("//") && !target;

  return (
    <Button
      {...props}
      href={href}
      target={target}
      onClick={(event) => {
        onClick?.(event);
        if (isInternal && !event.defaultPrevented && !isModifiedClick(event)) {
          event.preventDefault();
          router.push(href);
        }
      }}
    />
  );
}
