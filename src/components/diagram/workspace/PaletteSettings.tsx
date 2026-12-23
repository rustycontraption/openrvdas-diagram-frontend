import { SegmentedControl, Text, Title } from "@mantine/core";
import { PALETTE_NAME_OPTIONS, isPaletteName, type PaletteName } from "@/components/diagram/model/palettes";

interface PaletteSettingsProps {
    paletteName: PaletteName;
    onPaletteNameChange: (paletteName: PaletteName) => void;
}

export function PaletteSettings({ paletteName, onPaletteNameChange }: PaletteSettingsProps) {
    return (
        <>
            <Title order={5}>Display</Title>
            <Text size="sm" fw={500}>Color scheme</Text>
            <SegmentedControl
                fullWidth
                data={PALETTE_NAME_OPTIONS}
                value={paletteName}
                onChange={(value) => { if (isPaletteName(value)) onPaletteNameChange(value); }}
            />
        </>
    );
}
