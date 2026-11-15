import { Globe, Lock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PostAccess } from "@/lib/db/schema";

export function AccessBadge({
  access,
  tierName,
}: {
  access: PostAccess;
  tierName?: string | null;
}) {
  if (access === "public")
    return (
      <Badge variant="outline">
        <Globe /> Veřejné
      </Badge>
    );
  if (access === "members")
    return (
      <Badge variant="outline">
        <Users /> Pro členy
      </Badge>
    );
  return (
    <Badge variant="brand">
      <Lock /> {tierName ? `Od úrovně ${tierName}` : "Pro platící členy"}
    </Badge>
  );
}
