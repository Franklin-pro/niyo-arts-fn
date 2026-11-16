"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpOutlined, CloseOutlined, MenuOutlined } from "@ant-design/icons";
import { Button, Drawer, Result, Spin } from "antd";
import { useAuth } from "@/components/site-provider";
import { AdminSidebar } from "./admin-sidebar";

export function AdminLayoutShell({ children }: { children: React.ReactNode }) {
  const { user, authLoading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  if (authLoading)
    return (
      <div className="admin-auth-loading" role="status">
        <Spin size="large" />
        <span>Checking administrator access…</span>
      </div>
    );
  if (!user) {
    return (
      <Result
        status="403"
        title="Sign in required"
        subTitle="Sign in with an administrator account to continue."
        extra={
          <Link href="/login">
            <Button type="primary" icon={<ArrowUpOutlined />}>
              Sign in
            </Button>
          </Link>
        }
      />
    );
  }
  if (user.role !== "admin") {
    return (
      <Result
        status="403"
        title="Access denied"
        subTitle="This area is restricted to administrator accounts."
      />
    );
  }

  return (
    <div className="adm">
      <header className="adm-mobile-header">
        <Button
          type="text"
          aria-label={menuOpen ? "Close admin " : "Open Admin"}
          aria-expanded={menuOpen}
          icon={menuOpen ? <CloseOutlined /> : <MenuOutlined />}
          onClick={() => setMenuOpen((open) => !open)}
        />
        <span>Admin</span>
      </header>
      <AdminSidebar />
      <Drawer
        title="Admin portal"
        placement="left"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        size={280}
        className="adm-mobile-drawer"
        styles={{ body: { padding: 0 } }}
      >
        <AdminSidebar onNavigate={() => setMenuOpen(false)} />
      </Drawer>
      <main className="adm-main">{children}</main>
    </div>
  );
}
