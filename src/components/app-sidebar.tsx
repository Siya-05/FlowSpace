"use client";

import {
  FolderOpen, KeyIcon, HistoryIcon,
  LogOutIcon
} from "lucide-react";

import Link from "next/link";
import Image from "next/image"
import { useRouter, usePathname } from "next/navigation"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";

const menuItems = [
  {
    title: "Main Menu",
    items: [
      {
        title: "Workflows",
        icon: FolderOpen,
        url: "/workflows",
      },
      {
        title: "Credentials",
        icon: KeyIcon,
        url: "/credentials",
      },
      {
        title: "Executions",
        icon: HistoryIcon,
        url: "/executions",
      },
    ],
  },
];

import { authClient } from "@/lib/auth-client";

export const AppSidebar = () => {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <Sidebar collapsible="icon">
  <SidebarMenuItem>
    <SidebarMenuButton asChild className="gap-x-4 h-10 px-4">
      <Link href="/" prefetch>
        <Image src="/logos/logo.svg" alt="FlowSpace" width={30} height={30} />
        <span className="font-semibold text-sm"> FlowSpace </span>
      </Link>
    </SidebarMenuButton>
  </SidebarMenuItem>
      <SidebarContent>
        {menuItems.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      tooltip={item.title}
                      isActive={
                        item.url === "/"
                         ? pathname === "/"
                         : pathname.startsWith(item.url)
                      }
                      asChild
                      className="gap-x-4 h-10 px-4"
                    >
                      <Link href={item.url} prefetch>
                        <item.icon className="size-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
     <SidebarMenu>
  
      
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip="Sign Out"
          className="gap-x-4 h-10 px-4"
          onClick={() =>
              authClient.signOut({
                fetchOptions: {
                  onSuccess: () => {
                    router.push("/login")
                  },
                },
              })
            }
        >
          <LogOutIcon className="h-4 w-4" />
          <span>Sign Out</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  </SidebarFooter>

    </Sidebar>
  );
};
