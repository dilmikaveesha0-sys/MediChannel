
import Link from "next/link";

export default function NotificationBell({ unreadCount = 0 }) {
  return (
    <Link href="/patient/notifications" className="notification-bell">
      <span>Notifications 🔔</span>

      {unreadCount > 0 && (
        <span className="notification-count">
          {unreadCount}
        </span>
      )}
    </Link>
  );
}
