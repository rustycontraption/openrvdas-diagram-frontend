export type LightOrDark = "light" | "dark";

export type PaletteName = "classic" | "viridis";

export interface DiagramPalette {
    // Given to sources and destinations, and to the edges that leave or reach them
    nodeColors: readonly string[];
    nodeFillColor: string;
    // For loggers, which sit between a colored source and a colored destination
    defaultNodeBorderColor: string;
    defaultEdgeColor: string;
    textColor: string;
    // What the diagram is shown on; group boxes are tinted toward it
    backgroundColor: string;
}

const LIGHT_BACKGROUND_COLOR = "#FFFFFF";
const DARK_BACKGROUND_COLOR = "#1E1E1E";

// The light values match openrvdas-diagram's color_schemes.py; the dark values were retuned here for readability. The tool calls
// them color schemes; here they are palettes, because Mantine already uses "color scheme" for light and dark
export const PALETTES: Record<PaletteName, Record<LightOrDark, DiagramPalette>> = {
    classic: {
        light: {
            // Seven evenly spaced hues around the color wheel, dark enough to show up on white
            nodeColors: ["#BD0F0F", "#BDA40F", "#41BD0F", "#0FBD72", "#0F72BD", "#410FBD", "#BD0FA4"],
            nodeFillColor: "#FFFFFF",
            defaultNodeBorderColor: "#000000",
            defaultEdgeColor: "#555555",
            textColor: "#000000",
            backgroundColor: LIGHT_BACKGROUND_COLOR,
        },
        dark: {
            // The same seven hues desaturated to an even lightness, because saturated colors glare on a dark background
            nodeColors: ["#F28B82", "#F2C46D", "#8CCF7E", "#5FC9B5", "#7AB4F5", "#B39DF0", "#EE8FC8"],
            nodeFillColor: "#26282C",
            // Dimmer than the colored nodes, so the neutral loggers don't compete with them
            defaultNodeBorderColor: "#8A8F98",
            defaultEdgeColor: "#7A7F87",
            textColor: "#E3E5E8",
            backgroundColor: DARK_BACKGROUND_COLOR,
        },
    },
    viridis: {
        light: {
            // Samples of matplotlib's viridis colormap, leaving out the pale yellow end that is hard to see on white
            nodeColors: ["#440154", "#45337D", "#365D8C", "#27818D", "#22A485", "#53C468", "#FFCF20"],
            nodeFillColor: "#FFFFFF",
            defaultNodeBorderColor: "#333333",
            defaultEdgeColor: "#666666",
            textColor: "#1A1A1A",
            backgroundColor: LIGHT_BACKGROUND_COLOR,
        },
        dark: {
            // Samples of viridis from blue-teal to lime, leaving out the purple end that has too little contrast on a
            // dark background. Light blue and lavender replace the yellow end, which tints group boxes a murky olive
            nodeColors: ["#2C728E", "#21908D", "#27AD81", "#5DC863", "#AADC32", "#8AB8E6", "#A99BE0"],
            nodeFillColor: "#26282C",
            defaultNodeBorderColor: "#8A8F98",
            defaultEdgeColor: "#7A7F87",
            textColor: "#E3E5E8",
            backgroundColor: DARK_BACKGROUND_COLOR,
        },
    },
};

export const PALETTE_NAME_OPTIONS: { value: PaletteName; label: string }[] = [
    { value: "classic", label: "Classic" },
    { value: "viridis", label: "Viridis" },
];

export const DEFAULT_PALETTE_NAME: PaletteName = "classic";

export function isPaletteName(value: unknown): value is PaletteName {
    return typeof value === "string" && value in PALETTES;
}
