import type { Graphviz } from "@hpcc-js/wasm-graphviz";

// Graphviz's own SVG leaves this margin, in points, around the drawing
const PAGE_MARGIN_POINTS = 4;
const DEFAULT_LINE_WIDTH = 1;
const POINTS_PER_INCH = 72;
const TEXT_ANCHORS = { l: "start", c: "middle", r: "end" } as const;

export interface TextShape {
    x: number;
    y: number;
    text: string;
    anchor: "start" | "middle" | "end";
    fontSize: number;
    fontFamily: string;
}

export interface Bounds {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export interface GroupShape {
    outlinePath: string;
    label: TextShape | null;
}

export interface NodeShape {
    // The GraphML id, which the DOT gives each node as its id attribute
    id: string;
    outlinePath: string;
    borderWidth: number;
    label: TextShape | null;
    bounds: Bounds;
}

export interface EdgeShape {
    // The GraphML id, like "e0"
    id: string;
    linePath: string;
    lineWidth: number;
    arrowheadPoints: string;
}

// Shapes are listed in Graphviz's order, which is also the order its SVG draws them in
export interface DiagramLayout {
    // In points, with the margin Graphviz's SVG adds
    width: number;
    height: number;
    groups: GroupShape[];
    nodes: NodeShape[];
    edges: EdgeShape[];
}

// The parts of Graphviz's JSON output (its xdot drawing operations) that the diagram uses
type Point = [number, number];

interface DrawOperation {
    op: string;
    points?: Point[];
    pt?: Point;
    text?: string;
    align?: keyof typeof TEXT_ANCHORS;
    size?: number;
    face?: string;
    style?: string;
}

interface GraphvizObject {
    name: string;
    id?: string;
    // A node's center as "x,y" in points, and its size in inches
    pos?: string;
    width?: string;
    height?: string;
    // Only subgraphs list their nodes
    nodes?: number[];
    _draw_?: DrawOperation[];
    _ldraw_?: DrawOperation[];
}

interface GraphvizEdge {
    // The GraphML id, which the DOT gives every edge
    id: string;
    _draw_?: DrawOperation[];
    _hdraw_?: DrawOperation[];
}

interface GraphvizJson {
    bb: string;
    objects?: GraphvizObject[];
    edges?: GraphvizEdge[];
}

let graphvizLoading: Promise<Graphviz> | null = null;

// The WebAssembly build of Graphviz is large, so it is only downloaded the first time a diagram is drawn
function loadGraphviz(): Promise<Graphviz> {
    graphvizLoading ??= import("@hpcc-js/wasm-graphviz").then(({ Graphviz }) => Graphviz.load());
    return graphvizLoading;
}

/**
 * Graphviz measures y upward from the bottom of the drawing and SVG measures it downward from the top, so every
 * point is flipped against the drawing's height and moved in by the margin.
 */
function createPointConverter(drawingHeight: number) {
    return ([x, y]: Point): Point => [
        roundToHundredths(x + PAGE_MARGIN_POINTS),
        roundToHundredths(drawingHeight - y + PAGE_MARGIN_POINTS),
    ];
}

// Graphviz writes two decimals, and the flip would otherwise add floating-point noise to the exported SVG
function roundToHundredths(value: number): number {
    return Math.round(value * 100) / 100;
}

type ConvertPoint = ReturnType<typeof createPointConverter>;

function isBezier(operation: DrawOperation): boolean {
    return operation.op === "B" || operation.op === "b";
}

// A Graphviz Bézier is a start point followed by three points for each curve
function bezierToPath(points: Point[], convertPoint: ConvertPoint, isClosed: boolean): string {
    const [start, ...curvePoints] = points.map(convertPoint);
    const curves = [];
    for (let pointIndex = 0; pointIndex < curvePoints.length; pointIndex += 3) {
        curves.push(`C ${curvePoints.slice(pointIndex, pointIndex + 3).map((point) => point.join(" ")).join(", ")}`);
    }
    return [`M ${start.join(" ")}`, ...curves, ...(isClosed ? ["Z"] : [])].join(" ");
}

function readBezierPath(operations: DrawOperation[], convertPoint: ConvertPoint, isClosed: boolean): string {
    const bezier = operations.find(isBezier);
    return bezier?.points ? bezierToPath(bezier.points, convertPoint, isClosed) : "";
}

function readPolygonPoints(operations: DrawOperation[], convertPoint: ConvertPoint): string {
    const polygon = operations.find((operation) => operation.op === "P" || operation.op === "p");
    return (polygon?.points ?? []).map((point) => convertPoint(point).join(",")).join(" ");
}

// The last line width set before drawing, from a style like "setlinewidth(3)"
function readLineWidth(operations: DrawOperation[]): number {
    const lineWidthStyles = operations
        .map((operation) => operation.style?.match(/^setlinewidth\(([\d.]+)\)$/)?.[1])
        .filter((lineWidth) => lineWidth !== undefined);
    return lineWidthStyles.length > 0 ? Number(lineWidthStyles.at(-1)) : DEFAULT_LINE_WIDTH;
}

// Text is drawn in the font set by the last font operation before it
function readText(operations: DrawOperation[], convertPoint: ConvertPoint): TextShape | null {
    const textOperation = operations.find((operation) => operation.op === "T");
    if (!textOperation?.pt || textOperation.text === undefined) {
        return null;
    }
    const fontOperation = operations
        .slice(0, operations.indexOf(textOperation))
        .findLast((operation) => operation.op === "F");
    const [x, y] = convertPoint(textOperation.pt);
    return {
        x,
        y,
        text: textOperation.text,
        anchor: TEXT_ANCHORS[textOperation.align ?? "c"],
        fontSize: fontOperation?.size ?? 14,
        fontFamily: fontOperation?.face ?? "Helvetica",
    };
}

function readNodeBounds(node: GraphvizObject, convertPoint: ConvertPoint): Bounds {
    const [centerX, centerY] = convertPoint((node.pos ?? "0,0").split(",").map(Number) as Point);
    const halfWidth = Number(node.width ?? 0) * POINTS_PER_INCH / 2;
    const halfHeight = Number(node.height ?? 0) * POINTS_PER_INCH / 2;
    return {
        left: centerX - halfWidth,
        top: centerY - halfHeight,
        right: centerX + halfWidth,
        bottom: centerY + halfHeight,
    };
}

function readGroup(group: GraphvizObject, convertPoint: ConvertPoint): GroupShape {
    return {
        outlinePath: readBezierPath(group._draw_ ?? [], convertPoint, true),
        label: readText(group._ldraw_ ?? [], convertPoint),
    };
}

// A node is drawn by its HTML table label, so its outline, border and text are all in the label's operations
function readNode(node: GraphvizObject, convertPoint: ConvertPoint): NodeShape {
    const labelOperations = node._ldraw_ ?? [];
    return {
        // The DOT gives every node its GraphML id; only subgraphs, which aren't read here, have none
        id: node.id!,
        outlinePath: readBezierPath(labelOperations, convertPoint, true),
        borderWidth: readLineWidth(labelOperations),
        label: readText(labelOperations, convertPoint),
        bounds: readNodeBounds(node, convertPoint),
    };
}

function readEdge(edge: GraphvizEdge, convertPoint: ConvertPoint): EdgeShape {
    const lineOperations = edge._draw_ ?? [];
    return {
        id: edge.id,
        linePath: readBezierPath(lineOperations, convertPoint, false),
        lineWidth: readLineWidth(lineOperations),
        arrowheadPoints: readPolygonPoints(edge._hdraw_ ?? [], convertPoint),
    };
}

// Lays out the DOT with Graphviz and keeps only the shapes the diagram draws
export async function layOutDot(dot: string): Promise<DiagramLayout> {
    const graphviz = await loadGraphviz();
    const layoutJson: GraphvizJson = JSON.parse(graphviz.layout(dot, "json"));
    const [, , drawingWidth, drawingHeight] = layoutJson.bb.split(",").map(Number);
    const convertPoint = createPointConverter(drawingHeight);
    const objects = layoutJson.objects ?? [];
    const subgraphs = objects.filter((object) => object.nodes !== undefined);
    const nodes = objects.filter((object) => object.nodes === undefined);

    return {
        width: drawingWidth + 2 * PAGE_MARGIN_POINTS,
        height: drawingHeight + 2 * PAGE_MARGIN_POINTS,
        // Graphviz only draws a box around subgraphs whose name starts with "cluster"
        groups: subgraphs.filter((subgraph) => subgraph.name.startsWith("cluster"))
            .map((group) => readGroup(group, convertPoint)),
        nodes: nodes.map((node) => readNode(node, convertPoint)),
        edges: (layoutJson.edges ?? []).map((edge) => readEdge(edge, convertPoint)),
    };
}
