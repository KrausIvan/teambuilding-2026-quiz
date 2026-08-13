import type { Metadata } from "next";
import HostApp from "@/components/host/HostApp";

export const metadata: Metadata = {
  title: "SMWORKS RISKuj — Host",
};

export default function HostPage() {
  return <HostApp />;
}
