import { FoundationPageManagement } from "@/features/foundation/foundation-page-management";
import { EventManagement } from "@/features/foundation/event-management";
import { Tabs } from "antd";

export default function AdminFoundationPage() {
  return <Tabs
    defaultActiveKey="page"
    items={[
      { key: "page", label: "Foundation page", children: <FoundationPageManagement /> },
      { key: "events", label: "Foundation events", children: <EventManagement /> },
    ]}
  />;
}
