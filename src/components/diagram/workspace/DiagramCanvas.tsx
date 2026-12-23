import { useMemo, useRef, useState, type MouseEvent, type PointerEvent, type Ref } from "react";
import { ActionIcon } from "@mantine/core";
import { FaTerminal } from "react-icons/fa";
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchRef } from "react-zoom-pan-pinch";
import type { DiagramPalette } from "@/components/diagram/model/palettes";
import type { DiagramColors } from "@/components/diagram/model/diagramColors";
import type { NodeShape } from "@/components/diagram/model/layout";
import { findDatapathIds } from "@/components/diagram/model/nodesAndEdges";
import { useDiagram } from "@/components/diagram/session/DiagramSessionProvider";
import { DiagramSVG } from "./DiagramSVG";
import { NodeInfoModal } from "./NodeInfoModal";
import classes from "./DiagramCanvas.module.css";

const MINIMUM_ZOOM = 0.05;
// A press that moves further than this is a pan, not a click
const CLICK_MOVE_TOLERANCE_PIXELS = 5;
const NODE_SELECTOR = "[data-node-id]";
// The diagram is laid out in points and drawn in CSS pixels
const PIXELS_PER_POINT = 4 / 3;

interface DiagramCanvasProps {
    colors: DiagramColors;
    palette: DiagramPalette;
    filterDatapathIds: Set<string>;
    zoomControlsRef?: Ref<ReactZoomPanPinchRef>;
    canvasElementRef?: Ref<HTMLDivElement>;
}

interface NodeInfoButtonProps {
    nodeShape: NodeShape;
    borderColor: string;
    onClick: (event: MouseEvent<HTMLButtonElement>) => void;
}

function NodeInfoButton({ nodeShape, borderColor, onClick }: NodeInfoButtonProps) {
    return (
        <ActionIcon
            className={classes.nodeInfoButton}
            style={{
                left: nodeShape.bounds.right * PIXELS_PER_POINT,
                top: nodeShape.bounds.top * PIXELS_PER_POINT,
                // Browsers round border widths down to whole pixels but not shadows, so the
                // outline is a shadow to match the node's SVG border at every zoom
                border: "none",
                boxShadow: `inset 0 0 0 ${nodeShape.borderWidth * PIXELS_PER_POINT}px ${borderColor}`,
            }}
            radius={0}
            size="sm"
            aria-label="Show node details"
            onClick={onClick}
        >
            <FaTerminal />
        </ActionIcon>
    );
}

/**
 * Shows the diagram with zoom and pan. It keeps which node was clicked, highlights the datapaths through that
 * node, and fades the nodes and edges the filter leaves out. Hovering a node shows a button that opens its details.
 */
export function DiagramCanvas({
    colors, palette, filterDatapathIds, zoomControlsRef, canvasElementRef,
}: DiagramCanvasProps) {
    const diagram = useDiagram();
    const mouseDownRef = useRef<{ x: number; y: number } | null>(null);
    const [clickedNodeId, setClickedNodeId] = useState<string | null>(null);
    const highlightedIds = useMemo(
        () => findDatapathIds(diagram.datapaths, clickedNodeId ? [clickedNodeId] : []),
        [diagram.datapaths, clickedNodeId],
    );
    const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
    const [infoNodeId, setInfoNodeId] = useState<string | null>(null);
    // Only loggers have a config to show, so only they get the details button
    const isLoggerHovered = diagram.nodes.some((node) => node.id === hoveredNodeId && node.nodeType === "logger");
    const hoveredNodeShape = isLoggerHovered
        ? diagram.layout.nodes.find((nodeShape) => nodeShape.id === hoveredNodeId)
        : undefined;

    function handleNodeClick(nodeId: string) {
        setClickedNodeId(nodeId);
    }

    function handleBackgroundClick() {
        setClickedNodeId(null);
    }

    function trackHoveredNode(event: PointerEvent<HTMLDivElement>) {
        if (!(event.target instanceof Element)) {
            return;
        }
        // The button sits partly outside its node, so moving onto it keeps the node hovered
        if (event.target.closest(`.${classes.nodeInfoButton}`)) {
            return;
        }
        setHoveredNodeId(event.target.closest<SVGGElement>(NODE_SELECTOR)?.dataset.nodeId ?? null);
    }

    function openNodeInfo(event: MouseEvent<HTMLButtonElement>, nodeId: string) {
        // Otherwise the canvas would take the click as a click on the background
        event.stopPropagation();
        setInfoNodeId(nodeId);
    }

    function rememberMouseDown(event: PointerEvent<HTMLDivElement>) {
        mouseDownRef.current = { x: event.clientX, y: event.clientY };
    }

    function wasPointerMoved(event: MouseEvent<HTMLDivElement>) {
        const mouseDown = mouseDownRef.current;
        return mouseDown !== null
            && Math.hypot(event.clientX - mouseDown.x, event.clientY - mouseDown.y) > CLICK_MOVE_TOLERANCE_PIXELS;
    }

    function reportCanvasClick(event: MouseEvent<HTMLDivElement>) {
        if (wasPointerMoved(event)) {
            return;
        }
        // The click can land on the node's border, fill or label text, so find the node group that holds it
        const nodeElement = event.target instanceof Element ? event.target.closest<SVGGElement>(NODE_SELECTOR) : null;
        if (nodeElement?.dataset.nodeId) {
            handleNodeClick(nodeElement.dataset.nodeId);
        } else {
            handleBackgroundClick();
        }
    }

    // The modal is outside the canvas element, because React passes clicks in a portal up to the canvas
    return (
        <>
            <div
                className={classes.canvas}
                ref={canvasElementRef}
                onPointerDown={rememberMouseDown}
                onClick={reportCanvasClick}
                onPointerOver={trackHoveredNode}
                onPointerLeave={() => setHoveredNodeId(null)}
            >
                <TransformWrapper
                    ref={zoomControlsRef}
                    minScale={MINIMUM_ZOOM}
                    limitToBounds={false}
                    fitOnInit="contain"
                    wheel={{ step: 0.1 }}
                    smooth={false}
                    panning={{ excluded: [classes.nodeInfoButton] }}
                >
                    <TransformComponent wrapperClass={classes.canvasViewport}>
                        <div className={classes.diagramArea}>
                            <div
                                role="img"
                                aria-label="Generated OpenRVDAS logger architecture diagram"
                                className={classes.diagram}
                            >
                                <DiagramSVG
                                    layout={diagram.layout}
                                    colors={colors}
                                    palette={palette}
                                    highlightedIds={highlightedIds}
                                    filterDatapathIds={filterDatapathIds}
                                />
                            </div>
                            {hoveredNodeShape && (
                                <NodeInfoButton
                                    nodeShape={hoveredNodeShape}
                                    borderColor={colors.nodeBorderColors.get(hoveredNodeShape.id) ?? palette.defaultNodeBorderColor}
                                    onClick={(event) => openNodeInfo(event, hoveredNodeShape.id)}
                                />
                            )}
                        </div>
                    </TransformComponent>
                </TransformWrapper>
            </div>
            <NodeInfoModal nodeId={infoNodeId} onClose={() => setInfoNodeId(null)} />
        </>
    );
}
