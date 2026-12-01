import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";
import "../styles/theme.css";
import BootstrapClient from "@/components/common/BootstrapClient";

export const metadata = {
  title: "MentorHub — Student & Learning Progress Platform",
  description:
    "Private mentoring platform for managing students, courses, attendance, tasks, and daily learning reports.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <BootstrapClient />
        {children}
      </body>
    </html>
  );
}
