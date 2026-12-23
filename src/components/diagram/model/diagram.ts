import { getNodesAndDatapaths, type Datapath, type DiagramEdge, type DiagramNode } from "./nodesAndEdges";
import { layOutDot, type DiagramLayout } from "./layout";
import type { GraphmlFormats, LoggerConfig } from "@/components/diagram/api/types";

export interface Diagram {
    id: number;
    // The diagram service's DOT supplies the layout only; the browser colors it
    dot: string;
    layout: DiagramLayout;
    nodes: DiagramNode[];
    edges: DiagramEdge[];
    datapaths: Datapath[];
    graphml: Record<GraphmlFormats, string>;
    summary: string;
    loggerConfigs: LoggerConfig;
}

// The parts of a diagram that come from the diagram service; everything else is rebuilt from them
export type SavedDiagram = Pick<Diagram, "dot" | "graphml" | "summary" | "loggerConfigs">;

// Reads the nodes and datapaths from the GraphML, and lays out the DOT to draw them
export async function buildDiagram(savedDiagram: SavedDiagram, id: number): Promise<Diagram> {
    const { nodes, edges, datapaths } = getNodesAndDatapaths(savedDiagram.graphml.generic);
    const layout = await layOutDot(savedDiagram.dot);
    return { ...savedDiagram, id, layout, nodes, edges, datapaths };
}
