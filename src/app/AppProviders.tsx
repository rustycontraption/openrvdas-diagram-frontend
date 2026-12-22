'use client';

import { usePathname } from "next/navigation";
import { ActionIcon, Alert, createTheme, MantineProvider, CSSVariablesResolver } from '@mantine/core';
import Header from "../components/Header";
import Footer from "../components/Footer";
import { DiagramSessionProvider } from "@/components/diagram/session/DiagramSessionProvider";

const FULL_WINDOW_PATHS = ["/diagram"];

// The colors of nautiluslive.org's stylesheet. The fixed shades are its own colors: 0 its light blue sections,
// 4 its dark mode links, 6 its links and buttons, 8 its button hover, 9 its dark blue bands; the rest are blends
const NAUTILUS_BLUE = [
  "#e0effa", "#a8def8", "#70ccf5", "#39baf2", "#01a9f0", "#1092d6", "#1f7bbd", "#225e9a", "#244078", "#152c5c",
] as const;

// Its dark mode grays, which lean navy: 0 its text, 9 its page background
const NAUTILUS_DARK = [
  "#e9f2fc", "#b8c3d6", "#8891a4", "#7b8495", "#5d6b89", "#333c4e", "#2a3140", "#202632", "#0b1832", "#060c19",
] as const;

const theme = createTheme({
  colors: {
    nautilus: NAUTILUS_BLUE,
    dark: NAUTILUS_DARK,
  },
  primaryColor: "nautilus",
  primaryShade: { light: 6, dark: 4 },
  fontFamily: 'var(--font-open-sans), "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  headings: {
    fontFamily: 'var(--font-lato), Helvetica, Arial, sans-serif',
    fontWeight: "700",
  },
  activeClassName: "",
  components: {
    ActionIcon: ActionIcon.extend({ defaultProps: { variant: "default" } }),
    Alert: Alert.extend({ defaultProps: { color: "red" } }),
  },
});

const resolver: CSSVariablesResolver = (theme) => ({
  variables: {},
  light: {
    '--mantine-color-text': '#052940',
    '--mantine-color-gray': '#052940',
    '--mantine-color-body': '#ffffff',
    '--background-color': '#ffffff',
    '--foreground-color': '#052940',
    '--mantine-color-secondary': theme.colors.nautilus[9],
    '--mantine-color-hover': theme.colors.nautilus[9],
  },
  dark: {
    '--mantine-color-text': theme.colors.dark[0],
    '--mantine-color-gray': theme.colors.dark[0],
    '--mantine-color-body': theme.colors.dark[9],
    '--background-color': theme.colors.dark[9],
    '--foreground-color': theme.colors.dark[0],
    '--mantine-color-secondary': theme.colors.nautilus[9],
    '--mantine-color-hover': theme.colors.nautilus[0],
  },
});

export default function AppProviders({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathWithoutTrailingSlash = usePathname().replace(/(.)\/$/, "$1");
  const isFullWindowPage = FULL_WINDOW_PATHS.includes(pathWithoutTrailingSlash);

  return (
    <MantineProvider theme={theme} cssVariablesResolver={resolver}>
      <DiagramSessionProvider>
        <Header />
        <div style={isFullWindowPage ? { flex: 1 } : { padding: '2% 5%', flex: 1 }}>
          {children}
        </div>
        {!isFullWindowPage && <Footer />}
      </DiagramSessionProvider>
    </MantineProvider>
  );
}
