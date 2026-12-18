import { PosShell } from "@/features/shell/components/PosShell";

/**
 * Authenticated/register shell shared by every POS route.
 */
export default function PosLayout({ children }: { children: React.ReactNode }) {
  return <PosShell>{children}</PosShell>;
}
