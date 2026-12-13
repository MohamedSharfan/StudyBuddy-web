import GraphLab, { type GraphLabProps } from "./GraphLab";
import GeoLab, { type GeoLabProps } from "./GeoLab";
import StatLab, { type StatLabProps } from "./StatLab";
import NumberLab, { type NumberLabProps } from "./NumberLab";
import MarkIt, { type MarkItProps } from "./MarkIt";
import SciPhysics, { type SciPhysicsProps } from "./SciPhysics";
import SciLife, { type SciLifeProps } from "./SciLife";
import SciLabel, { type SciLabelProps } from "./SciLabel";

/** Every interactive widget of the Mathematics notes. The content build writes one as ```graph {json}```. */
export type MathsWidgetProps = GraphLabProps | GeoLabProps | StatLabProps | NumberLabProps | MarkItProps | SciPhysicsProps | SciLifeProps | SciLabelProps;

export function MathsWidget(props: MathsWidgetProps) {
  switch (props.kind) {
    case "line":
    case "parabola":
    case "pair":
      return <GraphLab {...props} />;
    case "triangle":
    case "circle":
    case "trig":
    case "pythagoras":
    case "similar":
      return <GeoLab {...props} />;
    case "pie":
    case "histogram":
    case "mean":
    case "dice":
    case "coin":
      return <StatLab {...props} />;
    case "inequality":
    case "venn":
      return <NumberLab {...props} />;
    case "mark":
      return <MarkIt {...props} />;
    case "motion":
    case "force":
    case "moments":
    case "pressure":
    case "ohm":
    case "resistors":
    case "lens":
    case "wave":
      return <SciPhysics {...props} />;
    case "atom":
    case "ph":
    case "foodtest":
    case "balance":
    case "rate":
    case "punnett":
    case "photosynthesis":
    case "particles":
      return <SciLife {...props} />;
    case "label":
      return <SciLabel {...props} />;
    default:
      return null;
  }
}
