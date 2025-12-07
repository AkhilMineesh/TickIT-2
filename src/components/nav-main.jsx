"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { IconChevronRight } from "@tabler/icons-react";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

function NavMainContent({ items }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [openItems, setOpenItems] = useState({});

  useEffect(() => {
    // Open items that have active submenu items or should always be open
    const open = {};
    items.forEach((item) => {
      if (item.items) {
        // Always open if alwaysOpen is true, or if it has active submenu items
        const hasActive = item.items.some((subItem) => {
          const [subPath, subQuery] = subItem.url.split("?");
          const statusParam = subQuery?.split("=")[1];
          return (
            pathname === subPath &&
            (statusParam ? searchParams.get("status") === statusParam : true)
          );
        });
        if (item.alwaysOpen || hasActive || pathname === item.url) {
          open[item.title] = true;
        }
      }
    });
    setOpenItems(open);
  }, [pathname, searchParams, items]);

  const toggleItem = (title) => {
    setOpenItems((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          {items.map((item) => {
            const hasSubmenu = item.items && item.items.length > 0;
            const isOpen = openItems[item.title] || false;
            const isActive =
              pathname === item.url ||
              (hasSubmenu &&
                item.items.some((subItem) => {
                  const [subPath] = subItem.url.split("?");
                  return pathname === subPath;
                }));

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  onClick={() => {
                    if (hasSubmenu && !item.alwaysOpen) {
                      toggleItem(item.title);
                    } else if (item.url && item.url !== "#") {
                      router.push(item.url);
                    }
                  }}
                  isActive={isActive}
                  className={cn(hasSubmenu && !item.alwaysOpen && "cursor-pointer")}
                >
                  {item.icon && <item.icon />}
                  <span>{item.title}</span>
                  {hasSubmenu && !item.alwaysOpen && (
                    <IconChevronRight
                      className={cn(
                        "ml-auto transition-transform",
                        isOpen && "rotate-90"
                      )}
                    />
                  )}
                </SidebarMenuButton>
                {hasSubmenu && (isOpen || item.alwaysOpen) && (
                  <SidebarMenuSub>
                    {item.items.map((subItem) => {
                      const [subPath, subQuery] = subItem.url.split("?");
                      const statusParam = subQuery?.split("=")[1];
                      const currentStatus = searchParams.get("status");
                      const subIsActive =
                        pathname === subPath &&
                        (statusParam
                          ? currentStatus === statusParam
                          : !currentStatus);

                      return (
                        <SidebarMenuSubItem key={subItem.title}>
                          <SidebarMenuSubButton asChild isActive={subIsActive}>
                            <a href={subItem.url}>
                              {subItem.icon && <subItem.icon className="size-4 shrink-0" />}
                              <span>{subItem.title}</span>
                            </a>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      );
                    })}
                  </SidebarMenuSub>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

export function NavMain({ items }) {
  return (
    <Suspense fallback={
      <SidebarGroup>
        <SidebarGroupContent className="flex flex-col gap-2">
          <SidebarMenu>
            {/* Loading state */}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    }>
      <NavMainContent items={items} />
    </Suspense>
  );
}
