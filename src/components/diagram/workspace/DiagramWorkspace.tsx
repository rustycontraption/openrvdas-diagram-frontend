'use client'

import { useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useRouter } from "next/navigation";
import { Alert, useComputedColorScheme } from "@mantine/core";
import { useLocalStorage } from "@mantine/hooks";
import type { ReactZoomPanPinchRef } from "react-zoom-pan-pinch";
import { COLOR_SCHEMES, DEFAULT_COLOR_SCHEME_FAMILY, isColorSchemeFamily } from "@/components/diagram/model/colorSchemes";
import { assignDiagramColors } from "@/components/diagram/model/diagramColors";
import { findDatapathIds } from "@/components/diagram/model/nodesAndEdges";
import { useDiagram } from "@/components/diagram/session/DiagramSessionProvider";
import { ColorSchemeSettings } from "./ColorSchemeSettings";
import { DiagramCanvas } from "./DiagramCanvas";
import { DiagramSVG } from "./DiagramSVG";
import { DOWNLOAD_FILE_STEM, convertSvgToPngBlob, createGraphmlBlob, createSvgBlob, downloadBlob } from "./downloads";
import { NodeFilters } from "./NodeFilters";
import { SettingsPanel } from "./SettingsPanel";
import { WorkspaceToolbar } from "./WorkspaceToolbar";
import classes from "./DiagramWorkspace.module.css";

const ZOOM_ANIMATION_MILLISECONDS = 200;
const COLOR_SCHEME_FAMILY_STORAGE_KEY = "openrvdas-diagram:color-scheme-family";

/**
 * The toolbar, canvas and settings for the current diagram. It owns the workspace state, including which nodes are
 * in the filter, and passes it to its children as props; they read the diagram itself with useDiagram. The page gives
 * it a new key for each new diagram, which resets the filter, the clicked node and the zoom.
 */
export function DiagramWorkspace() {
    const diagram = useDiagram();
    const router = useRouter();
    const zoomControlsRef = useRef<ReactZoomPanPinchRef>(null);
    const canvasElementRef = useRef<HTMLDivElement>(null);
    const theme = useComputedColorScheme("light");
    const [isSettingsOpen, setIsSettingsOpen] = useLocalStorage({ key: "openrvdas-diagram:settings-open", defaultValue: false });
    const [workspaceErrorMessage, setWorkspaceErrorMessage] = useState<string | null>(null);
    const [filterNodeIds, setFilterNodeIds] = useState<string[]>([]);
    const [storedColorSchemeFamily, setColorSchemeFamily] = useLocalStorage<string>({
        key: COLOR_SCHEME_FAMILY_STORAGE_KEY,
        defaultValue: DEFAULT_COLOR_SCHEME_FAMILY,
    });

    const colorSchemeFamily = isColorSchemeFamily(storedColorSchemeFamily) ? storedColorSchemeFamily : DEFAULT_COLOR_SCHEME_FAMILY;
    const colorScheme = COLOR_SCHEMES[colorSchemeFamily][theme];
    const diagramColors = useMemo(
        () => assignDiagramColors(diagram.layout, diagram.nodes, diagram.edges, colorScheme),
        [diagram.layout, diagram.nodes, diagram.edges, colorScheme],
    );
    const filterDatapathIds = useMemo(
        () => findDatapathIds(diagram.datapaths, filterNodeIds),
        [diagram.datapaths, filterNodeIds],
    );

    // Exports are drawn without the on-screen highlight and fade
    function renderExportSvgText(): string {
        return renderToStaticMarkup(
            <DiagramSVG
                layout={diagram.layout}
                colors={diagramColors}
                colorScheme={colorScheme}
            />,
        );
    }

    async function exportFile(formatName: string, fileName: string, createFile: () => Blob | Promise<Blob>) {
        try {
            downloadBlob(await createFile(), fileName);
        } catch (error) {
            console.error(error);
            setWorkspaceErrorMessage(`The ${formatName} file could not be created.`);
        }
    }

    function handleExportSvg() {
        return exportFile("SVG", `${DOWNLOAD_FILE_STEM}.svg`,
            () => createSvgBlob(renderExportSvgText()));
    }

    function handleExportPng() {
        // The SVG is transparent, so the PNG gets the background it is shown on
        const backgroundColor = canvasElementRef.current
            ? getComputedStyle(canvasElementRef.current).backgroundColor
            : "white";
        return exportFile("PNG", `${DOWNLOAD_FILE_STEM}.png`,
            () => convertSvgToPngBlob(renderExportSvgText(), backgroundColor));
    }

    function handleExportGraphml() {
        return exportFile("GraphML", `${DOWNLOAD_FILE_STEM}.graphml`, () => createGraphmlBlob(diagram.graphml.generic));
    }

    function handleExportYed() {
        return exportFile("yEd", `${DOWNLOAD_FILE_STEM}-yed.graphml`, () => createGraphmlBlob(diagram.graphml.yed));
    }

    return (
        <div className={classes.workspace}>
            <WorkspaceToolbar
                isSettingsOpen={isSettingsOpen}
                onEditFiles={() => router.push("/")}
                onZoomIn={() => zoomControlsRef.current?.zoomIn(undefined, ZOOM_ANIMATION_MILLISECONDS)}
                onZoomOut={() => zoomControlsRef.current?.zoomOut(undefined, ZOOM_ANIMATION_MILLISECONDS)}
                onFitToScreen={() => zoomControlsRef.current?.fitToView({ animationTime: ZOOM_ANIMATION_MILLISECONDS })}
                onExportSvg={handleExportSvg}
                onExportPng={handleExportPng}
                onExportGraphml={handleExportGraphml}
                onExportYed={handleExportYed}
                onToggleSettings={() => setIsSettingsOpen((wasOpen) => !wasOpen)}
            />
            {workspaceErrorMessage && (
                <Alert withCloseButton onClose={() => setWorkspaceErrorMessage(null)} radius={0}>
                    {workspaceErrorMessage}
                </Alert>
            )}
            <div className={classes.body}>
                <DiagramCanvas
                    ref={zoomControlsRef}
                    canvasElementRef={canvasElementRef}
                    colors={diagramColors}
                    colorScheme={colorScheme}
                    filterDatapathIds={filterDatapathIds}
                />
                <SettingsPanel isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)}>
                    <ColorSchemeSettings
                        colorSchemeFamily={colorSchemeFamily}
                        onColorSchemeFamilyChange={setColorSchemeFamily}
                    />
                    <NodeFilters
                        filterNodeIds={filterNodeIds}
                        setFilterNodeIds={setFilterNodeIds}
                    />
                </SettingsPanel>
            </div>
        </div>
    );
}
