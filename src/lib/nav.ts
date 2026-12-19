export type NavItem = {
  href: string;
  label: string;
  icon: string;
  badgeKey?: "incidents" | "notifications" | "tasks" | "requests" | "approvals" | "users";
};

export type NavGroup = { title: string; items: NavItem[] };

export const NAV: Record<"citizen" | "official" | "authority", NavGroup[]> = {
  citizen: [
    {
      title: "My workspace",
      items: [
        { href: "/citizen/dashboard", label: "Overview", icon: "home" },
        { href: "/citizen/report", label: "Report Emergency", icon: "sos" },
        { href: "/citizen/reports", label: "My Reports", icon: "file" },
        { href: "/citizen/track", label: "Track Incident", icon: "route" },
        { href: "/citizen/shelters", label: "Find Shelters", icon: "tent" },
      ],
    },
    {
      title: "Stay informed",
      items: [
        { href: "/citizen/alerts", label: "Disaster Alerts", icon: "alert", badgeKey: "notifications" },
        { href: "/citizen/preparedness", label: "Preparedness Centre", icon: "shield" },
        { href: "/citizen/assistant", label: "AI Assistant", icon: "sparkles" },
        { href: "/citizen/notifications", label: "Notifications", icon: "bell", badgeKey: "notifications" },
        { href: "/citizen/profile", label: "Profile", icon: "user" },
      ],
    },
  ],
  official: [
    {
      title: "Operations",
      items: [
        { href: "/official/dashboard", label: "Overview", icon: "home" },
        { href: "/official/incidents", label: "Assigned Incidents", icon: "sos", badgeKey: "incidents" },
        { href: "/official/tasks", label: "My Tasks", icon: "checklist", badgeKey: "tasks" },
        { href: "/official/resources", label: "Resource Requests", icon: "box" },
        { href: "/official/map", label: "Operations Map", icon: "map" },
      ],
    },
    {
      title: "Account",
      items: [
        { href: "/official/notifications", label: "Notifications", icon: "bell", badgeKey: "notifications" },
        { href: "/official/profile", label: "Profile & Availability", icon: "user" },
      ],
    },
  ],
  authority: [
    {
      title: "Command",
      items: [
        { href: "/authority", label: "Command Centre", icon: "home" },
        { href: "/authority/incidents", label: "Incident Management", icon: "sos", badgeKey: "incidents" },
        { href: "/authority/map", label: "Disaster Map", icon: "map" },
        { href: "/authority/risk", label: "Risk Assessment", icon: "radar" },
      ],
    },
    {
      title: "Response assets",
      items: [
        { href: "/authority/teams", label: "Rescue Teams", icon: "users" },
        { href: "/authority/volunteers", label: "Volunteers", icon: "heart" },
        { href: "/authority/resources", label: "Resource Management", icon: "box", badgeKey: "requests" },
        { href: "/authority/shelters", label: "Shelter Management", icon: "tent" },
      ],
    },
    {
      title: "Intelligence",
      items: [
        { href: "/authority/alerts", label: "Alert Management", icon: "alert" },
        { href: "/authority/analytics", label: "Analytics", icon: "chart" },
        { href: "/authority/users", label: "User Management", icon: "shield", badgeKey: "approvals" },
        { href: "/authority/audit", label: "Audit Logs", icon: "scroll" },
      ],
    },
  ],
};
