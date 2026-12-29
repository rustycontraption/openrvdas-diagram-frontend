import { useState, type Dispatch, type SetStateAction } from "react";
import { Button, Checkbox, Combobox, Group, Input, Pill, PillsInput, ScrollArea, Text, Title, useCombobox } from "@mantine/core";
import type { DiagramNode, NodeType } from "@/components/diagram/model/nodesAndEdges";
import { useDiagram } from "@/components/diagram/session/DiagramSessionProvider";

// Long node lists scroll inside the dropdown instead of running off the screen
const FILTER_DROPDOWN_MAXIMUM_HEIGHT = 200;

interface SharedFilterProps {
    filterNodeIds: string[];
    onToggleNode: (nodeId: string) => void;
    onRemoveNode: (nodeId: string) => void;
}

interface FilterComboboxProps extends SharedFilterProps {
    optionNodes: DiagramNode[];
}

interface NodeFiltersProps {
    filterNodeIds: string[];
    setFilterNodeIds: Dispatch<SetStateAction<string[]>>;
}

function FilterCombobox({ optionNodes, filterNodeIds, onToggleNode, onRemoveNode }: FilterComboboxProps) {
    const [search, setSearch] = useState("");
    const combobox = useCombobox({
        onDropdownOpen: () => {
            combobox.updateSelectedOptionIndex("active");
            combobox.focusSearchInput();
        },
        onDropdownClose: () => {
            combobox.resetSelectedOption();
            setSearch("");
        },
    });

    const nodesInFilter = optionNodes.filter((node) => filterNodeIds.includes(node.id));
    const normalizedSearch = search.trim().toLowerCase();
    const matchingNodes = optionNodes.filter((node) => node.label.toLowerCase().includes(normalizedSearch));

    const filterPills = nodesInFilter.map((node) => (
        <Pill key={node.id} withRemoveButton onRemove={() => onRemoveNode(node.id)}>
            {node.label}
        </Pill>
    ));

    const nodeOptions = matchingNodes.map((node) => (
        <Combobox.Option value={node.id} key={node.id} active={filterNodeIds.includes(node.id)}>
            <Group gap="sm">
                <Checkbox
                    checked={filterNodeIds.includes(node.id)}
                    onChange={() => { }}
                    aria-hidden
                    tabIndex={-1}
                    style={{ pointerEvents: 'none' }}
                />
                <span>{node.label}</span>
            </Group>
        </Combobox.Option>
    ));

    return (
        <Combobox store={combobox} onOptionSubmit={onToggleNode} withinPortal={false} width="max-content">
            <Combobox.DropdownTarget>
                <PillsInput pointer onClick={() => combobox.toggleDropdown()}>
                    <Pill.Group>
                        {filterPills.length > 0
                            ? filterPills
                            : <Input.Placeholder>Pick one or more values</Input.Placeholder>}
                    </Pill.Group>
                </PillsInput>
            </Combobox.DropdownTarget>
            <Combobox.Dropdown>
                <Combobox.Search
                    value={search}
                    onChange={(event) => setSearch(event.currentTarget.value)}
                    placeholder="Search"
                    onKeyDown={(event) => {
                        if (event.key === "Backspace" && search === "" && nodesInFilter.length > 0) {
                            event.preventDefault();
                            onRemoveNode(nodesInFilter[nodesInFilter.length - 1].id);
                        }
                    }}
                />
                <Combobox.Options>
                    <ScrollArea.Autosize mah={FILTER_DROPDOWN_MAXIMUM_HEIGHT} type="auto">
                        {nodeOptions.length > 0 ? nodeOptions : <Combobox.Empty>Nothing found</Combobox.Empty>}
                    </ScrollArea.Autosize>
                </Combobox.Options>
            </Combobox.Dropdown>
        </Combobox>
    );
}

// One filter box per node type; all of them add to and remove from the same filterNodeIds
export function NodeFilters({ filterNodeIds, setFilterNodeIds }: NodeFiltersProps) {
    const { nodes } = useDiagram();

    function nodesOfType(nodeType: NodeType): DiagramNode[] {
        return nodes.filter((node) => node.nodeType === nodeType);
    }

    function handleToggleNode(nodeId: string) {
        setFilterNodeIds((previousFilterNodeIds) => previousFilterNodeIds.includes(nodeId)
            ? previousFilterNodeIds.filter((filterNodeId) => filterNodeId !== nodeId)
            : [...previousFilterNodeIds, nodeId]);
    }

    function handleRemoveNode(nodeId: string) {
        setFilterNodeIds((previousFilterNodeIds) =>
            previousFilterNodeIds.filter((filterNodeId) => filterNodeId !== nodeId));
    }

    function handleClearFilters() {
        setFilterNodeIds([]);
    }

    const sharedFilterProps = { filterNodeIds, onToggleNode: handleToggleNode, onRemoveNode: handleRemoveNode };

    return (
        <>
            <Group justify="space-between">
                <Title order={5}>Filter</Title>
                <Button
                    variant="subtle"
                    size="compact-xs"
                    onClick={handleClearFilters}
                    disabled={filterNodeIds.length === 0}
                >
                    Clear all
                </Button>
            </Group>
            <Group gap="xs">
                <Text size="sm">Sources:</Text>
                <FilterCombobox optionNodes={nodesOfType("source")} {...sharedFilterProps} />
            </Group>
            <Group gap="xs">
                <Text size="sm">Loggers:</Text>
                <FilterCombobox optionNodes={nodesOfType("logger")} {...sharedFilterProps} />
            </Group>
            <Group gap="xs">
                <Text size="sm">Destinations:</Text>
                <FilterCombobox optionNodes={nodesOfType("destination")} {...sharedFilterProps} />
            </Group>
        </>
    );
}
