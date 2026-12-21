import { Code, Modal, Stack, Text } from "@mantine/core";
import { stringify } from "yaml";
import { useDiagram } from "@/components/diagram/session/DiagramSessionProvider";
import { stringifyNumber } from "yaml/util";

interface NodeInfoModalProps {
    nodeId: string | null;
    onClose: () => void;
}

export function NodeInfoModal({ nodeId, onClose }: NodeInfoModalProps) {
    const { nodes, loggerConfigs } = useDiagram();
    const node = nodes.find((diagramNode) => diagramNode.id === nodeId) ?? null;
    const loggerConfig = node ? loggerConfigs.loggers[node.id] : undefined;
    const templateName = loggerConfig?.configs.logger_template;
    const templateConfig = typeof templateName === "string" ? loggerConfigs.templates[templateName] : undefined;
    return (
        <Modal opened={node !== null} onClose={onClose} title={node?.label}>
            {node && (
                <Stack gap="xs">
                    <Text size="sm">Type: {node.nodeType}</Text>
                    <Text size="sm">ID: <Code>{node.id}</Code></Text>
                    {loggerConfig && <Text>{stringify(loggerConfig.source_file)}</Text>}
                    {loggerConfig && <Code block>
                        {stringify(loggerConfig.configs)}
                        {stringify(loggerConfig.template_source_file)}
                    </Code>}
                    {templateConfig && <Text>{stringify(templateName)} ({stringify(templateConfig.source_file)})</Text>}
                    {templateConfig && <Code block>
                        {stringify(templateConfig.definition)}
                    </Code>}
                </Stack>
            )}
        </Modal>
    );
}
