import {
  Atom,
  BookA,
  Briefcase,
  Calculator,
  ChartLine,
  FlaskConical,
  Globe,
  Leaf,
  Monitor,
  Sprout,
  Wrench,
  BookOpen,
  CircleHelp,
  Coins,
  Crown,
  Flame,
  Frame,
  Landmark,
  Languages,
  Layers,
  Library,
  Palette,
  ScrollText,
  Shirt,
  Sigma,
  Sticker,
  Trophy,
  type LucideProps,
} from "lucide-react";

const MAP = {
  atom: Atom,
  "book-a": BookA,
  briefcase: Briefcase,
  calculator: Calculator,
  chart: ChartLine,
  flask: FlaskConical,
  globe: Globe,
  leaf: Leaf,
  monitor: Monitor,
  sprout: Sprout,
  wrench: Wrench,
  "book-open": BookOpen,
  "circle-help": CircleHelp,
  coins: Coins,
  crown: Crown,
  flame: Flame,
  frame: Frame,
  landmark: Landmark,
  languages: Languages,
  layers: Layers,
  library: Library,
  palette: Palette,
  "scroll-text": ScrollText,
  shirt: Shirt,
  sigma: Sigma,
  sticker: Sticker,
  trophy: Trophy,
} as const;

// Subject icons that are pictures rather than Lucide line icons (files in /public/subjects).
const IMAGES: Record<string, string> = {
  islam: "/subjects/islam.png",
  history: "/subjects/history.png",
  maths: "/subjects/maths.png",
  science: "/subjects/science.png",
  tamil: "/subjects/tamil.png",
  english: "/subjects/english.png",
};

// `ringSize`: diameter for a picture icon placed inside a ring, so it fills the circle. Line icons ignore it.
export function Icon({ name, ringSize, ...props }: { name: string; ringSize?: number } & LucideProps) {
  const src = IMAGES[name];
  if (src) {
    const size = ringSize ?? props.size ?? 24;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        aria-hidden
        width={Number(size)}
        height={Number(size)}
        className={`${props.className ?? ""} block shrink-0 rounded-full object-cover`}
        style={{ width: size, height: size }}
      />
    );
  }
  const C = MAP[name as keyof typeof MAP] ?? BookOpen;
  return <C {...props} />;
}
