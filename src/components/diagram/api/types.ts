export interface YamlFile {
    name: string;
    content: string;
}

export type GraphmlFormats = "generic" | "yed";

export interface DiagramRequest {
    configFiles: YamlFile[];
    templateFiles: YamlFile[];
    graphmlFormats: GraphmlFormats[];
}

export interface LoggerConfigLogger {
    source_file: string;
    template_source_file?: string;
    configs: Record<string, unknown>;
}

export interface LoggerConfigTemplate {
    source_file: string;
    definition: Record<string, unknown>;
}

export interface LoggerConfig {
    loggers: Record<string, LoggerConfigLogger>;
    templates: Record<string, LoggerConfigTemplate>;
}

export interface DiagramResult {
    dot: string;
    graphml: Record<GraphmlFormats, string>;
    loggerConfigs: LoggerConfig;
}
