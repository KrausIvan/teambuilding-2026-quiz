import type { Metadata } from "next";
import DisplayApp from "@/components/display/DisplayApp";

export const metadata: Metadata = {
  title: "SMWORKS RISKuj — Display",
};

export default function DisplayPage() {
  return <DisplayApp />;
}
