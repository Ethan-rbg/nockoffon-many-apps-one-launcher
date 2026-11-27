// Signed-in affordance: shows who is signed in and how to get out.
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { signOut, useAuthState } from "@/lib/auth-session";

function initials(name: string) {
  return (
    name
      .split(/[\s.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("") || "?"
  );
}

export function AccountMenu() {
  const { user } = useAuthState();
  const queryClient = useQueryClient();
  if (!user) return null;

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = meta[k];
      if (typeof v === "string" && v) return v;
    }
    return "";
  };
  const name = pick("full_name", "name", "user_name") || user.email || "Account";
  const avatar = pick("avatar_url") || undefined;

  const leave = async () => {
    try {
      await signOut(queryClient);
    } catch {
      toast.error("Couldn't sign out. Try again.");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Account for ${name}`}
        className="flex h-8 items-center gap-2 rounded-full border bg-card pl-1 pr-2 text-sm hover:bg-accent"
      >
        <Avatar className="h-6 w-6">
          {avatar ? <AvatarImage src={avatar} alt="" /> : null}
          <AvatarFallback className="text-[11px]">{initials(name)}</AvatarFallback>
        </Avatar>
        <span className="max-w-28 truncate">{name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
          {user.email}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={leave} className="gap-2">
          <LogOut size={14} />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
