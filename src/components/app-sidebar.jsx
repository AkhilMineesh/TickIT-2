"use client";

import * as React from "react";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  IconChartBar,
  IconDashboard,
  IconHelp,
  IconInnerShadowTop,
  IconListDetails,
  IconReport,
  IconSearch,
  IconSettings,
  IconTicket,
  IconUsers,
  IconBook,
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { getUser } from "@/lib/auth";

import { NavDocuments } from "@/components/nav-documents";
import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function AppSidebar({ ...props }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setUser(getUser());
  }, []);

  // Memoize navigation data to prevent hydration mismatches
  const data = useMemo(
    () => ({
      user: {
        name: mounted ? user?.full_name || "User" : "User",
        email: mounted ? user?.email || "user@example.com" : "user@example.com",
        avatar: "/profile.png",
      },
      navMain: [
        {
          title: "Dashboard",
          url: "/dashboard",
          icon: IconDashboard,
        },
        {
          title: "Tickets",
          url: "/dashboard/tickets",
          icon: IconTicket,
        },
        {
          title: "Analytics",
          url: "/dashboard/reports",
          icon: IconChartBar,
        },
        {
          title: "Team",
          url: "/dashboard/team",
          icon: IconUsers,
        },
        {
          title: "Knowledge Base",
          url: "/dashboard/knowledge-base",
          icon: IconBook,
        },
      ],
      navSecondary: [
        {
          title: "Settings",
          url: "/admin",
          icon: IconSettings,
        },
        {
          title: "Get Help",
          url: "#",
          icon: IconHelp,
        },
        {
          title: "Search",
          url: "#",
          icon: IconSearch,
        },
      ],
      documents: [
        {
          name: "IT Operational Analytics",
          url: "/dashboard/operational-analytics",
          icon: IconReport,
        },
        {
          name: "CSAT Dashboard",
          url: "/dashboard/csat",
          icon: IconReport,
        },
        {
          name: "Predictive Analytics",
          url: "/dashboard/predictive",
          icon: IconChartBar,
        },
      ],
    }),
    [mounted, user]
  ); // Depend on mounted and user for user data, but URLs are stable

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/dashboard">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <img
                    className="rounded-lg"
                    src="/tickit_logo.jpeg"
                    alt="TickIT"
                  />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">TickIT</span>
                  <span className="truncate text-xs text-muted-foreground">
                    Admin Portal
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <div className="flex flex-col gap-2">
          <NavUser user={data.user} />
          <section className="flex flex-row justify-center gap-4 items-center p-2">
            <img
              className="h-8 w-auto object-contain"
              src="/Powergrid-logo.png"
              alt="PowerGrid"
            />
            <img
              className="h-8 w-auto object-contain"
              src="/power.svg"
              alt="Ministry of Power"
            />
          </section>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
