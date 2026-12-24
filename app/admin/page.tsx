
import type { Metadata } from "next";
import AdminDashboard from "./admin-dashboard";

export const metadata: Metadata = {
  title: "Guest feedback | Seamless Hotels and Apartments",
  description:
    "Review guest feedback for Seamless Hotels and Apartments.",
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: "Guest feedback | Seamless Hotels and Apartments",
    description:
      "Review guest feedback for Seamless Hotels and Apartments.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
