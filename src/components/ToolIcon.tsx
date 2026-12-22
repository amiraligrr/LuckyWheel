import {
  CircleDot,
  Coins,
  Disc3,
  Dices,
  Hash,
  List,
  ListChecks,
  Scale,
  Spade,
  Users,
  type LucideProps,
} from "lucide-react";

const ICONS: Record<string, typeof Disc3> = {
  wheel: Disc3,
  dice: Dices,
  coins: Coins,
  hash: Hash,
  listChecks: ListChecks,
  list: List,
  spade: Spade,
  users: Users,
  scale: Scale,
  circle: CircleDot,
};

export function ToolIcon({ name, size = 18, ...props }: { name: string } & LucideProps) {
  const Icon = ICONS[name] ?? CircleDot;
  return <Icon size={size} {...props} />;
}
