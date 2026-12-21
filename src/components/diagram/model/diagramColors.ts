import type { ColorScheme } from "./colorSchemes";
import type { DiagramLayout } from "./layout";
import type { DiagramEdge, DiagramNode, NodeType } from "./nodesAndEdges";

const GOLDEN_RATIO_CONJUGATE = 0.618033988749895;
const GROUP_FILL_BACKGROUND_MIX = 0.8;

// Loggers sit between a colored source and a colored destination, so they stay neutral
const COLORED_NODE_TYPES: NodeType[] = ["source", "destination"];

function greatestCommonDivisor(first: number, second: number): number {
    return second === 0 ? first : greatestCommonDivisor(second, first % second);
}

/**
 * About 0.618 of the list (the golden ratio), so consecutive nodes land far apart, and sharing no factor with
 * colorCount, so every color is used once before any repeats.
 */
function colorStep(colorCount: number): number {
    const targetStep = Math.round(colorCount * GOLDEN_RATIO_CONJUGATE);
    const steps = Array.from({ length: colorCount }, (_, stepIndex) => stepIndex + 1);
    const stepsNearestFirst = steps.sort((first, second) => Math.abs(first - targetStep) - Math.abs(second - targetStep));
    return stepsNearestFirst.find((step) => greatestCommonDivisor(step, colorCount) === 1)!;
}

function pickColor(colors: readonly string[], index: number): string {
    return colors[(index * colorStep(colors.length)) % colors.length];
}

function hexToRgb(hexColor: string): number[] {
    const hexDigits = hexColor.replace("#", "");
    return [0, 2, 4].map((channelStart) => parseInt(hexDigits.slice(channelStart, channelStart + 2), 16));
}

function rgbToHex(channels: number[]): string {
    return `#${channels.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;
}

function mixColors(color: string, otherColor: string, amount: number): string {
    const otherChannels = hexToRgb(otherColor);
    return rgbToHex(hexToRgb(color).map((channel, channelIndex) => channel + (otherChannels[channelIndex] - channel) * amount));
}

export interface DiagramColors {
    groupColors: string[];
    nodeBorderColors: Map<string, string>;
    edgeColors: Map<string, string>;
}

function assignNodeBorderColors(layout: DiagramLayout, nodes: DiagramNode[], colorScheme: ColorScheme): Map<string, string> {
    const coloredNodeIds = new Set(nodes.filter((node) => COLORED_NODE_TYPES.includes(node.nodeType)).map((node) => node.id));
    const coloredNodeShapes = layout.nodes.filter((nodeShape) => coloredNodeIds.has(nodeShape.id));
    return new Map(coloredNodeShapes.map((nodeShape, coloredNodeIndex) =>
        [nodeShape.id, pickColor(colorScheme.nodeColors, coloredNodeIndex)]));
}

// An edge shares the color of the source it leaves, or else the destination it reaches
function assignEdgeColors(edges: DiagramEdge[], nodeBorderColors: Map<string, string>, colorScheme: ColorScheme): Map<string, string> {
    return new Map(edges.map((edge) => [
        edge.id,
        nodeBorderColors.get(edge.tailNodeId) ?? nodeBorderColors.get(edge.headNodeId) ?? colorScheme.defaultEdgeColor,
    ]));
}

/**
 * The colors of a diagram's groups, node borders and edges. The diagram service only supplies the layout; every
 * color on screen and in the exports comes from here. Loggers have no entry in nodeBorderColors and use the color
 * scheme's default border color.
 */
export function assignDiagramColors(
    layout: DiagramLayout, nodes: DiagramNode[], edges: DiagramEdge[], colorScheme: ColorScheme,
): DiagramColors {
    const groupColors = layout.groups.map((_, groupIndex) => mixColors(
        pickColor(colorScheme.nodeColors, groupIndex), colorScheme.backgroundColor, GROUP_FILL_BACKGROUND_MIX));
    const nodeBorderColors = assignNodeBorderColors(layout, nodes, colorScheme);
    const edgeColors = assignEdgeColors(edges, nodeBorderColors, colorScheme);
    return { groupColors, nodeBorderColors, edgeColors };
}
