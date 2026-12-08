import {
  Bus,
  Coffee,
  HeartPulse,
  ShoppingBag,
  Tag,
  TrainFront,
  Utensils,
  Zap,
} from "lucide-react";
import type { ShortcutIconName } from "@/features/transactions/types";

export function ShortcutIcon({
  icon,
  className = "h-4 w-4",
}: {
  icon: ShortcutIconName;
  className?: string;
}) {
  switch (icon) {
    case "train":
      return <TrainFront className={className} />;
    case "coffee":
      return <Coffee className={className} />;
    case "utensils":
      return <Utensils className={className} />;
    case "shopping-bag":
      return <ShoppingBag className={className} />;
    case "bus":
      return <Bus className={className} />;
    case "zap":
      return <Zap className={className} />;
    case "heart-pulse":
      return <HeartPulse className={className} />;
    case "tag":
    default:
      return <Tag className={className} />;
  }
}
