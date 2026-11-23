
import Link from "next/link";

export default function Sidebar({ title = "Dashboard", links = [] }) {
  return (
    <aside className="sidebar">
      <h2>{title}</h2>

      <nav className="sidebar-links">
        {links.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
