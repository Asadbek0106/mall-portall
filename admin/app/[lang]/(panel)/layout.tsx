import type { ReactNode } from "react";

import AppShell from "../../../components/AppShell";
import { SessionProvider } from "../../../components/Session";

// Every page in (panel) needs a logged-in, verified staff user (checked again by the server on every call).
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
