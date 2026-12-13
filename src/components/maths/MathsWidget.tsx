import GraphLab, { type GraphLabProps } from "./GraphLab";
import GeoLab, { type GeoLabProps } from "./GeoLab";
import StatLab, { type StatLabProps } from "./StatLab";
import NumberLab, { type NumberLabProps } from "./NumberLab";
import MarkIt, { type MarkItProps } from "./MarkIt";

/** Every interactive widget of the Mathematics notes. The content build writes one as ```graph {json}```. */
export type MathsWidgetProps = GraphLabProps | GeoLabProps | StatLabProps | NumberLabProps | MarkItProps;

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
    default:
      return null;
  }
}
