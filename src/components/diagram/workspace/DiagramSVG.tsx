import clsx from "clsx";
import type { ColorScheme } from "@/components/diagram/model/colorSchemes";
import type { DiagramColors } from "@/components/diagram/model/diagramColors";
import type { DiagramLayout, TextShape } from "@/components/diagram/model/layout";
import classes from "./DiagramSVG.module.css";

interface DiagramSVGProps {
    layout: DiagramLayout;
    colors: DiagramColors;
    colorScheme: ColorScheme;
    highlightedIds?: Set<string>;
    filterDatapathIds?: Set<string>;
}

function DiagramText({ label }: { label: TextShape | null }) {
    if (!label) {
        return null;
    }
    return (
        <text
            x={label.x}
            y={label.y}
            textAnchor={label.anchor}
            fontFamily={`${label.fontFamily},sans-serif`}
            fontSize={label.fontSize}
        >
            {label.text}
        </text>
    );
}

/**
 * Draws the diagram as SVG from the Graphviz layout. Colors come from the color scheme; the highlight and fade are
 * CSS classes, so they show over any color scheme. Each node carries its id in data-node-id for click handling.
 * It takes the layout as a prop instead of calling useDiagram, because the exports render it with
 * renderToStaticMarkup, which runs outside the diagram session's provider.
 */
export function DiagramSVG({
    layout, colors, colorScheme, highlightedIds = new Set(), filterDatapathIds = new Set(),
}: DiagramSVGProps) {
    // An empty filter shows the whole diagram
    function isFaded(id: string): boolean {
        return filterDatapathIds.size > 0 && !filterDatapathIds.has(id);
    }

    function nodeOrEdgeClassName(baseClassName: string, id: string): string {
        return clsx(baseClassName, highlightedIds.has(id) && classes.highlighted, isFaded(id) && classes.faded);
    }

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={`${layout.width}pt`}
            height={`${layout.height}pt`}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            fill={colorScheme.textColor}
        >
            {layout.groups.map((group, groupIndex) => (
                <g key={groupIndex}>
                    <path d={group.outlinePath} fill={colors.groupColors[groupIndex]} stroke={colors.groupColors[groupIndex]} />
                    <DiagramText label={group.label} />
                </g>
            ))}
            {layout.edges.map((edge) => {
                // assignEdgeColors gives every edge a color
                const edgeColor = colors.edgeColors.get(edge.id)!;
                return (
                    <g
                        key={edge.id}
                        className={nodeOrEdgeClassName(classes.edge, edge.id)}
                        stroke={edgeColor}
                        strokeWidth={edge.lineWidth}
                    >
                        <path d={edge.linePath} fill="none" />
                        <polygon points={edge.arrowheadPoints} fill={edgeColor} />
                    </g>
                );
            })}
            {layout.nodes.map((node) => (
                <g key={node.id} data-node-id={node.id} className={nodeOrEdgeClassName(classes.node, node.id)}>
                    <path
                        d={node.outlinePath}
                        fill={colorScheme.nodeFillColor}
                        stroke={colors.nodeBorderColors.get(node.id) ?? colorScheme.defaultNodeBorderColor}
                        strokeWidth={node.borderWidth}
                    />
                    <DiagramText label={node.label} />
                </g>
            ))}
        </svg>
    );
}
