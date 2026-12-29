'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Container, Divider, FileInput, Stack, Text } from "@mantine/core";
import classes from "@/components/Page.module.css";
import { toDisplayedError, type DisplayedError } from "@/components/diagram/api/errors";
import { useDiagramSession } from "@/components/diagram/session/DiagramSessionProvider";

const YAML_FILE_TYPES = ".yml,.yaml";
const SAMPLE_CONFIG_PATHS = ["/samples/configs/sample_navigation.yaml", "/samples/configs/sample_meteorology.yaml"];
const SAMPLE_TEMPLATE_PATHS = ["/samples/templates/sample_logger_templates.yaml"];

async function fetchSampleFile(path: string): Promise<File> {
    const response = await fetch(path);
    return new File([await response.text()], path.split("/").pop()!);
}

export default function Home() {
    const router = useRouter();
    const { configFiles, templateFiles, setConfigFiles, setTemplateFiles, generateDiagram } = useDiagramSession();
    const [isGenerating, setIsGenerating] = useState(false);
    const [isGeneratingSample, setIsGeneratingSample] = useState(false);
    const [displayedError, setDisplayedError] = useState<DisplayedError | null>(null);

    async function generateAndOpenDiagram() {
        setDisplayedError(null);
        setIsGenerating(true);
        try {
            await generateDiagram(configFiles, templateFiles);
            router.push("/diagram");
        } catch (error) {
            setDisplayedError(toDisplayedError(error));
        } finally {
            setIsGenerating(false);
        }
    }

    async function generateAndOpenSampleDiagram() {
        setDisplayedError(null);
        setIsGeneratingSample(true);
        try {
            const sampleConfigFiles = await Promise.all(SAMPLE_CONFIG_PATHS.map(fetchSampleFile));
            const sampleTemplateFiles = await Promise.all(SAMPLE_TEMPLATE_PATHS.map(fetchSampleFile));
            await generateDiagram(sampleConfigFiles, sampleTemplateFiles);
            router.push("/diagram");
        } catch (error) {
            setDisplayedError(toDisplayedError(error));
        } finally {
            setIsGeneratingSample(false);
        }
    }

    return (
        <div>
            <div style={{ height: 10 }}></div>
            <Container className={classes.content} size="xl">
                <Stack w="100%" maw={640}>
                    <FileInput
                        label="Logger config files"
                        description="The OpenRVDAS config YAMLs to diagram"
                        placeholder="Choose .yml or .yaml files"
                        accept={YAML_FILE_TYPES}
                        multiple
                        clearable
                        withAsterisk
                        value={configFiles}
                        onChange={(files) => { setConfigFiles(files); setDisplayedError(null); }}
                    />
                    <FileInput
                        label="Logger template files"
                        description="Any template YAMLs the configs include"
                        placeholder="Choose .yml or .yaml files"
                        accept={YAML_FILE_TYPES}
                        multiple
                        clearable
                        value={templateFiles}
                        onChange={(files) => { setTemplateFiles(files); setDisplayedError(null); }}
                    />
                    <Button onClick={generateAndOpenDiagram} loading={isGenerating} disabled={configFiles.length === 0 || isGeneratingSample}>
                        Generate diagram
                    </Button>
                    {displayedError && (
                        <Alert title="Diagram could not be generated">
                            <pre>{displayedError.message}</pre>
                            {displayedError.referenceId && (
                                <Text size="xs" mt="xs">Reference ID: {displayedError.referenceId}</Text>
                            )}
                        </Alert>
                    )}
                    <Divider label="or" />
                    <Text size="sm" c="dimmed">Don&apos;t have config files? Try this tool with a sample OpenRVDAS cruise configuration.</Text>
                    <Button variant="subtle" onClick={generateAndOpenSampleDiagram} loading={isGeneratingSample} disabled={isGenerating}>
                        View a sample diagram
                    </Button>
                </Stack>
            </Container>
        </div>
    )
}
