import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function RegionFlag({ name, image, className }: { name: string; image?: string | null; className?: string }) {
  return (
    <Avatar className={cn("size-14 rounded-lg border", className)}>
      <AvatarImage src={image ?? undefined} alt="" className="object-center" />
      <AvatarFallback className="rounded-lg text-lg font-semibold">{name.charAt(0)}</AvatarFallback>
    </Avatar>
  );
}
