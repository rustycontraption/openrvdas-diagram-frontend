const GRAPHML_MIME_TYPE = "application/xml";

export type NodeType = "source" | "logger" | "destination";

export interface DiagramNode {
    // The GraphML id, like "logger::file_a.yaml::gyro1". The SVG gives the node's <g> the same id
    id: string;
    // The text shown in the node box, which can repeat (two YAML files can each have a logger with the same name)
    label: string;
    nodeType: NodeType;
}

export interface DiagramEdge {
    // The GraphML id, like "e0". The SVG gives the edge's <g> the same id
    id: string;
    tailNodeId: string;
    headNodeId: string;
}

// One per source: the source and everything downstream of it
export interface Datapath {
    nodes: DiagramNode[];
    edges: DiagramEdge[];
}

export interface DiagramGraph {
    nodes: DiagramNode[];
    edges: DiagramEdge[];
    datapaths: Datapath[];
}

function parseGraphml(graphmlText: string): XMLDocument {
    const graphmlDocument = new DOMParser().parseFromString(graphmlText, GRAPHML_MIME_TYPE);
    if (graphmlDocument.querySelector("parsererror")) {
        throw new Error("The diagram's GraphML is not valid XML.");
    }
    return graphmlDocument;
}

function readNodeData(nodeElement: Element, key: string): string {
    return nodeElement.querySelector(`:scope > data[key="${key}"]`)?.textContent ?? "";
}

function buildDiagramNode(nodeElement: Element): DiagramNode {
    return {
        id: nodeElement.id,
        label: readNodeData(nodeElement, "label"),
        nodeType: readNodeData(nodeElement, "nodeType") as NodeType,
    };
}

function buildDiagramEdge(edgeElement: Element): DiagramEdge {
    return {
        id: edgeElement.id,
        tailNodeId: edgeElement.getAttribute("source") ?? "",
        headNodeId: edgeElement.getAttribute("target") ?? "",
    };
}

function groupEdgesByTailNodeId(edges: DiagramEdge[]): Map<string, DiagramEdge[]> {
    const outgoingEdgesByNodeId = new Map<string, DiagramEdge[]>();
    for (const edge of edges) {
        const outgoingEdges = outgoingEdgesByNodeId.get(edge.tailNodeId) ?? [];
        outgoingEdges.push(edge);
        outgoingEdgesByNodeId.set(edge.tailNodeId, outgoingEdges);
    }
    return outgoingEdgesByNodeId;
}

// A source is a node that no edge points into
function findSourceNodes(nodes: DiagramNode[], edges: DiagramEdge[]): DiagramNode[] {
    const nodeIdsWithIncomingEdges = new Set(edges.map((edge) => edge.headNodeId));
    return nodes.filter((node) => !nodeIdsWithIncomingEdges.has(node.id));
}

function walkDatapath(
    sourceNode: DiagramNode,
    nodesById: Map<string, DiagramNode>,
    outgoingEdgesByNodeId: Map<string, DiagramEdge[]>,
): Datapath {
    const datapath: Datapath = { nodes: [sourceNode], edges: [] };
    const visitedNodeIds = new Set([sourceNode.id]);
    for (let visitIndex = 0; visitIndex < datapath.nodes.length; visitIndex++) {
        for (const edge of outgoingEdgesByNodeId.get(datapath.nodes[visitIndex].id) ?? []) {
            datapath.edges.push(edge);
            if (!visitedNodeIds.has(edge.headNodeId)) {
                visitedNodeIds.add(edge.headNodeId);
                datapath.nodes.push(nodesById.get(edge.headNodeId)!);
            }
        }
    }
    return datapath;
}

export function getNodesAndDatapaths(graphmlText: string): DiagramGraph {
    const graphmlDocument = parseGraphml(graphmlText);
    const nodes = [...graphmlDocument.querySelectorAll("node")].map(buildDiagramNode);
    const edges = [...graphmlDocument.querySelectorAll("edge")].map(buildDiagramEdge);

    const nodesById = new Map(nodes.map((node) => [node.id, node]));
    const outgoingEdgesByNodeId = groupEdgesByTailNodeId(edges);
    const datapaths = findSourceNodes(nodes, edges)
        .map((sourceNode) => walkDatapath(sourceNode, nodesById, outgoingEdgesByNodeId));
    return { nodes, edges, datapaths };
}

// The ids of every node and edge on a datapath that passes through one of the selected nodes
export function findDatapathIds(datapaths: Datapath[], selectedNodeIds: string[]): Set<string> {
    const selectedDatapaths = datapaths.filter((datapath) =>
        datapath.nodes.some((node) => selectedNodeIds.includes(node.id)));
    const selectedNodesAndEdges = selectedDatapaths.flatMap((datapath) => [...datapath.nodes, ...datapath.edges]);
    return new Set(selectedNodesAndEdges.map((nodeOrEdge) => nodeOrEdge.id));
}
