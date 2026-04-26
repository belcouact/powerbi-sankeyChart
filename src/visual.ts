"use strict";

import powerbi from "powerbi-visuals-api";
import * as d3 from "d3";
import { sankey, sankeyLinkHorizontal, sankeyLeft, sankeyRight, sankeyCenter, sankeyJustify } from "d3-sankey";
import "./../style/visual.less";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import ISelectionId = powerbi.visuals.ISelectionId;
import DataView = powerbi.DataView;

interface SankeyNode {
    name: string;
    value: number;
    x0?: number;
    x1?: number;
    y0?: number;
    y1?: number;
    depth?: number;
    index?: number;
    sourceLinks?: any[];
    targetLinks?: any[];
    selectionId?: ISelectionId;
    color?: string;
}

interface SankeyLink {
    source: number | SankeyNode;
    target: number | SankeyNode;
    value: number;
    width?: number;
    y0?: number;
    y1?: number;
    index?: number;
    selectionId?: ISelectionId;
}

interface SankeyData {
    nodes: SankeyNode[];
    links: SankeyLink[];
}

interface StageInfo {
    name: string;
    nodes: SankeyNode[];
}

interface SankeySettings {
    nodes: {
        nodeBorderColor: string;
        nodeBorderWidth: number;
        nodeBorderRadius: number;
        nodeOpacity: number;
        nodePadding: number;
        nodeWidth: number;
    };
    links: {
        linkColorMode: string;
        linkColor: string;
        linkOpacity: number;
        linkMinThickness: number;
    };
    labels: {
        showNodeLabels: boolean;
        nodeLabelColor: string;
        nodeLabelFontSize: number;
        nodeLabelBold: boolean;
        nodeLabelPosition: string;
        showNodeValues: boolean;
        showLinkLabels: boolean;
        linkLabelColor: string;
        linkLabelFontSize: number;
        linkLabelBold: boolean;
        linkLabelFormat: string;
        valueFormat: string;
    };
    layout: {
        orientation: string;
        iterations: number;
        nodeAlignment: string;
    };
    background: {
        showBackground: boolean;
        backgroundColor: string;
        backgroundTransparency: number;
    };
    interactivity: {
        enableHoverEffect: boolean;
        enableSelection: boolean;
        enableDrag: boolean;
        enableZoom: boolean;
    };
    tooltip: {
        showTooltip: boolean;
        tooltipFontSize: number;
        tooltipBackgroundColor: string;
        tooltipTextColor: string;
    };
    stages: {
        showStageLabels: boolean;
        stageLabelColor: string;
        stageLabelFontSize: number;
    };
}

export class Visual implements IVisual {
    private target: HTMLElement;
    private svg: d3.Selection<SVGSVGElement, any, any, any>;
    private g: d3.Selection<SVGGElement, any, any, any>;
    private host: IVisualHost;
    private sankeyData: SankeyData;
    private settings: SankeySettings;
    private colorPalette: string[];
    private selectionManager: powerbi.extensibility.ISelectionManager;

    constructor(options: VisualConstructorOptions) {
        this.target = options.element;
        this.host = options.host;
        this.selectionManager = this.host.createSelectionManager();

        this.colorPalette = [
            "#1f77b4", "#ff7f0e", "#2ca02c", "#d62728",
            "#9467bd", "#8c564b", "#e377c2", "#7f7f7f",
            "#bcbd22", "#17becf", "#aec7e8", "#ffbb78",
            "#98df8a", "#ff9896", "#c5b0d5", "#c49c94"
        ];

        this.svg = d3.select(options.element)
            .append("svg")
            .attr("class", "sankey-svg")
            .attr("width", "100%")
            .attr("height", "100%");

        this.g = this.svg.append("g");
    }

    public update(options: VisualUpdateOptions) {
        if (!options.dataViews || !options.dataViews[0]) {
            this.g.selectAll("*").remove();
            return;
        }

        const dataView = options.dataViews[0];
        this.settings = this.parseSettings(dataView);
        this.sankeyData = this.extractData(dataView);

        if (!this.sankeyData || this.sankeyData.nodes.length === 0) {
            this.g.selectAll("*").remove();
            return;
        }

        this.render();
    }

    private parseSettings(dataView: DataView): SankeySettings {
        const defaultSettings: SankeySettings = {
            nodes: {
                nodeBorderColor: "#000000",
                nodeBorderWidth: 1,
                nodeBorderRadius: 2,
                nodeOpacity: 0.85,
                nodePadding: 20,
                nodeWidth: 20
            },
            links: {
                linkColorMode: "source",
                linkColor: "#999999",
                linkOpacity: 0.4,
                linkMinThickness: 1
            },
            labels: {
                showNodeLabels: true,
                nodeLabelColor: "#000000",
                nodeLabelFontSize: 12,
                nodeLabelBold: false,
                nodeLabelPosition: "auto",
                showNodeValues: true,
                showLinkLabels: false,
                linkLabelColor: "#333333",
                linkLabelFontSize: 10,
                linkLabelBold: false,
                linkLabelFormat: "value",
                valueFormat: "number"
            },
            layout: {
                orientation: "horizontal",
                iterations: 32,
                nodeAlignment: "justify"
            },
            background: {
                showBackground: false,
                backgroundColor: "#ffffff",
                backgroundTransparency: 0
            },
            interactivity: {
                enableHoverEffect: true,
                enableSelection: true,
                enableDrag: true,
                enableZoom: true
            },
            tooltip: {
                showTooltip: true,
                tooltipFontSize: 12,
                tooltipBackgroundColor: "#ffffff",
                tooltipTextColor: "#000000"
            },
            stages: {
                showStageLabels: false,
                stageLabelColor: "#666666",
                stageLabelFontSize: 11
            }
        };

        if (!dataView || !dataView.metadata || !dataView.metadata.objects) {
            return defaultSettings;
        }

        const objects = dataView.metadata.objects;

        const getBool = (obj: any, key: string, def: boolean): boolean => {
            if (obj && obj[key] !== undefined) return obj[key] as boolean;
            return def;
        };

        const getNum = (obj: any, key: string, def: number): number => {
            if (obj && obj[key] !== undefined) return obj[key] as number;
            return def;
        };

        const getColor = (obj: any, key: string, def: string): string => {
            if (obj && obj[key] && obj[key]["solid"]) return obj[key]["solid"]["color"];
            return def;
        };

        const getEnum = (obj: any, key: string, def: string): string => {
            if (obj && obj[key]) return obj[key];
            return def;
        };

        if (objects["nodes"]) {
            const o = objects["nodes"];
            defaultSettings.nodes.nodeBorderColor = getColor(o, "nodeBorderColor", defaultSettings.nodes.nodeBorderColor);
            defaultSettings.nodes.nodeBorderWidth = getNum(o, "nodeBorderWidth", defaultSettings.nodes.nodeBorderWidth);
            defaultSettings.nodes.nodeBorderRadius = getNum(o, "nodeBorderRadius", defaultSettings.nodes.nodeBorderRadius);
            defaultSettings.nodes.nodeOpacity = getNum(o, "nodeOpacity", defaultSettings.nodes.nodeOpacity);
            defaultSettings.nodes.nodePadding = getNum(o, "nodePadding", defaultSettings.nodes.nodePadding);
            defaultSettings.nodes.nodeWidth = getNum(o, "nodeWidth", defaultSettings.nodes.nodeWidth);
        }

        if (objects["links"]) {
            const o = objects["links"];
            defaultSettings.links.linkColorMode = getEnum(o, "linkColorMode", defaultSettings.links.linkColorMode);
            defaultSettings.links.linkColor = getColor(o, "linkColor", defaultSettings.links.linkColor);
            defaultSettings.links.linkOpacity = getNum(o, "linkOpacity", defaultSettings.links.linkOpacity);
            defaultSettings.links.linkMinThickness = getNum(o, "linkMinThickness", defaultSettings.links.linkMinThickness);
        }

        if (objects["labels"]) {
            const o = objects["labels"];
            defaultSettings.labels.showNodeLabels = getBool(o, "showNodeLabels", defaultSettings.labels.showNodeLabels);
            defaultSettings.labels.nodeLabelColor = getColor(o, "nodeLabelColor", defaultSettings.labels.nodeLabelColor);
            defaultSettings.labels.nodeLabelFontSize = getNum(o, "nodeLabelFontSize", defaultSettings.labels.nodeLabelFontSize);
            defaultSettings.labels.nodeLabelBold = getBool(o, "nodeLabelBold", defaultSettings.labels.nodeLabelBold);
            defaultSettings.labels.nodeLabelPosition = getEnum(o, "nodeLabelPosition", defaultSettings.labels.nodeLabelPosition);
            defaultSettings.labels.showNodeValues = getBool(o, "showNodeValues", defaultSettings.labels.showNodeValues);
            defaultSettings.labels.showLinkLabels = getBool(o, "showLinkLabels", defaultSettings.labels.showLinkLabels);
            defaultSettings.labels.linkLabelColor = getColor(o, "linkLabelColor", defaultSettings.labels.linkLabelColor);
            defaultSettings.labels.linkLabelFontSize = getNum(o, "linkLabelFontSize", defaultSettings.labels.linkLabelFontSize);
            defaultSettings.labels.linkLabelBold = getBool(o, "linkLabelBold", defaultSettings.labels.linkLabelBold);
            defaultSettings.labels.linkLabelFormat = getEnum(o, "linkLabelFormat", defaultSettings.labels.linkLabelFormat);
            defaultSettings.labels.valueFormat = getEnum(o, "valueFormat", defaultSettings.labels.valueFormat);
        }

        if (objects["layout"]) {
            const o = objects["layout"];
            defaultSettings.layout.orientation = getEnum(o, "orientation", defaultSettings.layout.orientation);
            defaultSettings.layout.iterations = getNum(o, "iterations", defaultSettings.layout.iterations);
            defaultSettings.layout.nodeAlignment = getEnum(o, "nodeAlignment", defaultSettings.layout.nodeAlignment);
        }

        if (objects["background"]) {
            const o = objects["background"];
            defaultSettings.background.showBackground = getBool(o, "showBackground", defaultSettings.background.showBackground);
            defaultSettings.background.backgroundColor = getColor(o, "backgroundColor", defaultSettings.background.backgroundColor);
            defaultSettings.background.backgroundTransparency = getNum(o, "backgroundTransparency", defaultSettings.background.backgroundTransparency);
        }

        if (objects["interactivity"]) {
            const o = objects["interactivity"];
            defaultSettings.interactivity.enableHoverEffect = getBool(o, "enableHoverEffect", defaultSettings.interactivity.enableHoverEffect);
            defaultSettings.interactivity.enableSelection = getBool(o, "enableSelection", defaultSettings.interactivity.enableSelection);
            defaultSettings.interactivity.enableDrag = getBool(o, "enableDrag", defaultSettings.interactivity.enableDrag);
            defaultSettings.interactivity.enableZoom = getBool(o, "enableZoom", defaultSettings.interactivity.enableZoom);
        }

        if (objects["tooltip"]) {
            const o = objects["tooltip"];
            defaultSettings.tooltip.showTooltip = getBool(o, "showTooltip", defaultSettings.tooltip.showTooltip);
            defaultSettings.tooltip.tooltipFontSize = getNum(o, "tooltipFontSize", defaultSettings.tooltip.tooltipFontSize);
            defaultSettings.tooltip.tooltipBackgroundColor = getColor(o, "tooltipBackgroundColor", defaultSettings.tooltip.tooltipBackgroundColor);
            defaultSettings.tooltip.tooltipTextColor = getColor(o, "tooltipTextColor", defaultSettings.tooltip.tooltipTextColor);
        }

        if (objects["stages"]) {
            const o = objects["stages"];
            defaultSettings.stages.showStageLabels = getBool(o, "showStageLabels", defaultSettings.stages.showStageLabels);
            defaultSettings.stages.stageLabelColor = getColor(o, "stageLabelColor", defaultSettings.stages.stageLabelColor);
            defaultSettings.stages.stageLabelFontSize = getNum(o, "stageLabelFontSize", defaultSettings.stages.stageLabelFontSize);
        }

        return defaultSettings;
    }

    private extractData(dataView: DataView): SankeyData {
        const nodes: SankeyNode[] = [];
        const links: SankeyLink[] = [];
        const nodeMap = new Map<string, number>();

        if (!dataView.table) {
            return { nodes: [], links: [] };
        }

        const rows = dataView.table.rows;
        const columns = dataView.table.columns;

        let sourceIndex = -1;
        let destIndex = -1;
        let weightIndex = -1;

        columns.forEach((col, i) => {
            if (col.roles && col.roles.source) sourceIndex = i;
            if (col.roles && col.roles.destination) destIndex = i;
            if (col.roles && col.roles.weight) weightIndex = i;
        });

        rows.forEach((row) => {
            const sourceName = String(row[sourceIndex] ?? "");
            const destName = String(row[destIndex] ?? "");
            const weight = Number(row[weightIndex]) || 0;

            if (!sourceName || !destName || weight <= 0) {
                return;
            }

            if (!nodeMap.has(sourceName)) {
                nodeMap.set(sourceName, nodes.length);
                nodes.push({
                    name: sourceName,
                    value: 0,
                    color: this.colorPalette[nodes.length % this.colorPalette.length],
                    selectionId: this.host.createSelectionIdBuilder()
                        .withCategory({ values: [sourceName] } as any, 0)
                        .createSelectionId()
                });
            }

            if (!nodeMap.has(destName)) {
                nodeMap.set(destName, nodes.length);
                nodes.push({
                    name: destName,
                    value: 0,
                    color: this.colorPalette[nodes.length % this.colorPalette.length],
                    selectionId: this.host.createSelectionIdBuilder()
                        .withCategory({ values: [destName] } as any, 0)
                        .createSelectionId()
                });
            }

            links.push({
                source: nodeMap.get(sourceName),
                target: nodeMap.get(destName),
                value: weight,
                selectionId: this.host.createSelectionIdBuilder()
                    .withCategory({ values: [`${sourceName}-${destName}`] } as any, 0)
                    .createSelectionId()
            });
        });

        links.forEach(link => {
            const sourceIdx = typeof link.source === "number" ? link.source : -1;
            const targetIdx = typeof link.target === "number" ? link.target : -1;
            if (sourceIdx >= 0 && sourceIdx < nodes.length) {
                nodes[sourceIdx].value += link.value;
            }
            if (targetIdx >= 0 && targetIdx < nodes.length) {
                nodes[targetIdx].value += link.value;
            }
        });

        return { nodes, links };
    }

    private detectStages(nodes: SankeyNode[], links: SankeyLink[]): StageInfo[] {
        const stages: StageInfo[] = [];
        const nodeDepths = new Map<string, number>();

        const getDepth = (nodeName: string): number => {
            if (nodeDepths.has(nodeName)) {
                return nodeDepths.get(nodeName);
            }

            let maxParentDepth = -1;
            links.forEach(link => {
                const targetName = typeof link.target === "number"
                    ? nodes[link.target].name
                    : (link.target as SankeyNode).name;
                const sourceName = typeof link.source === "number"
                    ? nodes[link.source].name
                    : (link.source as SankeyNode).name;

                if (targetName === nodeName) {
                    maxParentDepth = Math.max(maxParentDepth, getDepth(sourceName));
                }
            });

            const depth = maxParentDepth + 1;
            nodeDepths.set(nodeName, depth);
            return depth;
        };

        nodes.forEach(node => getDepth(node.name));

        const maxDepth = Math.max(...Array.from(nodeDepths.values()));
        for (let i = 0; i <= maxDepth; i++) {
            const stageNodes = nodes.filter(n => nodeDepths.get(n.name) === i);
            if (stageNodes.length > 0) {
                stages.push({
                    name: `Stage ${i + 1}`,
                    nodes: stageNodes
                });
            }
        }

        return stages;
    }

    private render() {
        const width = this.target.clientWidth;
        const height = this.target.clientHeight;
        const margin = { top: 10, right: 10, bottom: 30, left: 10 };

        this.svg.attr("width", width).attr("height", height);

        const stages = this.detectStages(this.sankeyData.nodes, this.sankeyData.links);

        const sankeyLayout = sankey()
            .nodeWidth(this.settings.nodes.nodeWidth)
            .nodePadding(this.settings.nodes.nodePadding)
            .extent([[margin.left, margin.top], [width - margin.right, height - margin.bottom]])
            .nodeAlign(this.getNodeAlignFunction())
            .iterations(this.settings.layout.iterations);

        const graph = sankeyLayout({
            nodes: this.sankeyData.nodes.map(d => Object.assign({}, d)),
            links: this.sankeyData.links.map(d => Object.assign({}, d))
        });

        this.g.selectAll("*").remove();

        if (this.settings.interactivity.enableZoom) {
            const zoom = d3.zoom<SVGSVGElement, any>()
                .scaleExtent([0.5, 5])
                .on("zoom", (event: any) => {
                    this.g.attr("transform", event.transform);
                });
            this.svg.call(zoom);
        }

        if (this.settings.background.showBackground) {
            this.g.append("rect")
                .attr("width", width)
                .attr("height", height)
                .attr("fill", this.settings.background.backgroundColor)
                .attr("opacity", 1 - (this.settings.background.backgroundTransparency / 100));
        }

        if (this.settings.links.linkColorMode === "gradient") {
            this.addGradientDefs(graph);
        }

        const linkGroup = this.g.append("g")
            .attr("class", "links");

        const link = linkGroup.selectAll("path")
            .data(graph.links)
            .enter()
            .append("path")
            .attr("class", "sankey-link")
            .attr("d", sankeyLinkHorizontal())
            .attr("fill", "none")
            .attr("stroke-width", (d: any) => Math.max(this.settings.links.linkMinThickness, d.width))
            .attr("stroke", (d: any) => this.getLinkColor(d))
            .attr("stroke-opacity", this.settings.links.linkOpacity);

        if (this.settings.links.linkColorMode === "gradient") {
            link.attr("stroke", (d: any) => `url(#gradient-${d.source.index}-${d.target.index})`);
        }

        link.on("mouseover", (event: MouseEvent, d: any) => {
            if (this.settings.interactivity.enableHoverEffect) {
                link.attr("stroke-opacity", (l: any) => l === d ? 0.8 : 0.1);
            }
            this.showTooltip(event, d, "link");
        })
        .on("mouseout", (event: MouseEvent, d: any) => {
            if (this.settings.interactivity.enableHoverEffect) {
                link.attr("stroke-opacity", this.settings.links.linkOpacity);
            }
            this.hideTooltip();
        })
        .on("click", (event: MouseEvent, d: any) => {
            if (this.settings.interactivity.enableSelection && d.selectionId) {
                event.stopPropagation();
                this.selectionManager.select(d.selectionId);
            }
        });

        const nodeGroup = this.g.append("g")
            .attr("class", "nodes");

        const node = nodeGroup.selectAll("g")
            .data(graph.nodes)
            .enter()
            .append("g")
            .attr("class", "sankey-node")
            .attr("transform", (d: any) => `translate(${d.x0},${d.y0})`);

        node.append("rect")
            .attr("height", (d: any) => Math.max(1, d.y1 - d.y0))
            .attr("width", (d: any) => d.x1 - d.x0)
            .attr("fill", (d: any) => d.color || this.getNodeColor(d.name))
            .attr("stroke", this.settings.nodes.nodeBorderColor)
            .attr("stroke-width", this.settings.nodes.nodeBorderWidth)
            .attr("rx", this.settings.nodes.nodeBorderRadius)
            .attr("opacity", this.settings.nodes.nodeOpacity);

        node.on("mouseover", (event: MouseEvent, d: any) => {
            if (this.settings.interactivity.enableHoverEffect) {
                const connectedLinks = new Set();
                graph.links.forEach((l: any, i: number) => {
                    if (l.source.index === d.index || l.target.index === d.index) {
                        connectedLinks.add(i);
                    }
                });
                link.attr("stroke-opacity", (l: any, i: number) =>
                    connectedLinks.has(i) ? 0.8 : 0.05
                );
            }
            this.showTooltip(event, d, "node");
        })
        .on("mouseout", (event: MouseEvent, d: any) => {
            if (this.settings.interactivity.enableHoverEffect) {
                link.attr("stroke-opacity", this.settings.links.linkOpacity);
            }
            this.hideTooltip();
        })
        .on("click", (event: MouseEvent, d: any) => {
            if (this.settings.interactivity.enableSelection && d.selectionId) {
                event.stopPropagation();
                this.selectionManager.select(d.selectionId);
            }
        });

        if (this.settings.interactivity.enableDrag) {
            node.call(d3.drag<SVGGElement, any>()
                .subject((d: any) => d)
                .on("start", function(event: any, d: any) {
                    this.parentNode.appendChild(this);
                })
                .on("drag", (event: any, d: any) => {
                    d.y0 = Math.max(margin.top, Math.min(height - margin.bottom - (d.y1 - d.y0), event.y));
                    d.y1 = d.y0 + (d.y1 - d.y0);
                    d3.select(event.sourceEvent?.target?.closest(".sankey-node"))
                        .attr("transform", `translate(${d.x0},${d.y0})`);
                    sankeyLayout.update(graph);
                    link.attr("d", sankeyLinkHorizontal());
                }));
        }

        if (this.settings.labels.showNodeLabels) {
            node.append("text")
                .attr("x", (d: any) => this.getNodeLabelX(d, width))
                .attr("y", (d: any) => (d.y1 - d.y0) / 2)
                .attr("dy", "0.35em")
                .attr("text-anchor", (d: any) => this.getNodeLabelAnchor(d, width))
                .attr("fill", this.settings.labels.nodeLabelColor)
                .attr("font-size", `${this.settings.labels.nodeLabelFontSize}px`)
                .attr("font-weight", this.settings.labels.nodeLabelBold ? "bold" : "normal")
                .text((d: any) => {
                    const name = d.name;
                    if (this.settings.labels.showNodeValues) {
                        return `${name}: ${this.formatValue(d.value)}`;
                    }
                    return name;
                });
        }

        if (this.settings.labels.showLinkLabels && graph.links.length < 50) {
            this.g.append("g")
                .attr("class", "link-labels")
                .selectAll("text")
                .data(graph.links)
                .enter()
                .append("text")
                .attr("x", (d: any) => (d.source.x1 + d.target.x0) / 2)
                .attr("y", (d: any) => (d.y0 + d.y1) / 2)
                .attr("text-anchor", "middle")
                .attr("fill", this.settings.labels.linkLabelColor)
                .attr("font-size", `${this.settings.labels.linkLabelFontSize}px`)
                .attr("font-weight", this.settings.labels.linkLabelBold ? "bold" : "normal")
                .text((d: any) => this.formatLinkLabel(d, graph));
        }

        if (this.settings.stages.showStageLabels && stages.length > 1) {
            this.addStageLabels(stages, width, height);
        }
    }

    private addGradientDefs(graph: any) {
        const defs = this.g.append("defs");

        graph.links.forEach((link: any) => {
            const gradientId = `gradient-${link.source.index}-${link.target.index}`;
            const gradient = defs.append("linearGradient")
                .attr("id", gradientId)
                .attr("gradientUnits", "userSpaceOnUse")
                .attr("x1", link.source.x1)
                .attr("x2", link.target.x0);

            gradient.append("stop")
                .attr("offset", "0%")
                .attr("stop-color", link.source.color || this.getNodeColor(link.source.name));

            gradient.append("stop")
                .attr("offset", "100%")
                .attr("stop-color", link.target.color || this.getNodeColor(link.target.name));
        });
    }

    private addStageLabels(stages: StageInfo[], width: number, height: number) {
        const stageGroup = this.g.append("g")
            .attr("class", "stage-labels");

        stages.forEach((stage, i) => {
            const x = stage.nodes.length > 0
                ? (stage.nodes[0].x0 + (stage.nodes[0].x1 || 0)) / 2
                : (width / (stages.length + 1)) * (i + 1);

            stageGroup.append("text")
                .attr("x", x)
                .attr("y", height - 5)
                .attr("text-anchor", "middle")
                .attr("fill", this.settings.stages.stageLabelColor)
                .attr("font-size", `${this.settings.stages.stageLabelFontSize}px`)
                .attr("font-weight", "bold")
                .text(stage.name);
        });
    }

    private getLinkColor(d: any): string {
        switch (this.settings.links.linkColorMode) {
            case "source":
                return d.source.color || this.getNodeColor(d.source.name);
            case "target":
                return d.target.color || this.getNodeColor(d.target.name);
            case "custom":
                return this.settings.links.linkColor;
            default:
                return d.source.color || this.getNodeColor(d.source.name);
        }
    }

    private getNodeAlignFunction(): any {
        switch (this.settings.layout.nodeAlignment) {
            case "left":
                return sankeyLeft;
            case "right":
                return sankeyRight;
            case "center":
                return sankeyCenter;
            default:
                return sankeyJustify;
        }
    }

    private getNodeLabelX(d: any, width: number): number {
        switch (this.settings.labels.nodeLabelPosition) {
            case "left":
                return -6;
            case "right":
                return (d.x1 - d.x0) + 6;
            case "center":
                return (d.x1 - d.x0) / 2;
            case "auto":
            default:
                return d.x0 < width / 2 ? (d.x1 - d.x0) + 6 : -6;
        }
    }

    private getNodeLabelAnchor(d: any, width: number): string {
        switch (this.settings.labels.nodeLabelPosition) {
            case "left":
                return "end";
            case "right":
                return "start";
            case "center":
                return "middle";
            case "auto":
            default:
                return d.x0 < width / 2 ? "start" : "end";
        }
    }

    private formatLinkLabel(d: any, graph: any): string {
        const total = graph.nodes.reduce((sum: number, n: any) => sum + n.value, 0);
        const percentage = ((d.value / total) * 100).toFixed(1);

        switch (this.settings.labels.linkLabelFormat) {
            case "percentage":
                return `${percentage}%`;
            case "both":
                return `${this.formatValue(d.value)} (${percentage}%)`;
            case "value":
            default:
                return this.formatValue(d.value);
        }
    }

    private formatValue(value: number): string {
        if (this.settings.labels.valueFormat === "currency") {
            return `$${value.toLocaleString()}`;
        }
        if (this.settings.labels.valueFormat === "compact") {
            if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
            if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
            return value.toString();
        }
        return value.toLocaleString();
    }

    private getNodeColor(nodeName: string): string {
        let hash = 0;
        for (let i = 0; i < nodeName.length; i++) {
            hash = nodeName.charCodeAt(i) + ((hash << 5) - hash);
        }
        return this.colorPalette[Math.abs(hash) % this.colorPalette.length];
    }

    private showTooltip(event: MouseEvent, data: any, type: string) {
        if (!this.settings.tooltip.showTooltip) return;

        let dataItems: any[] = [];

        if (type === "node") {
            const inflow = data.targetLinks?.reduce((sum: number, l: any) => sum + l.value, 0) || 0;
            const outflow = data.sourceLinks?.reduce((sum: number, l: any) => sum + l.value, 0) || 0;

            dataItems = [
                { displayName: "Node", value: data.name },
                { displayName: "Total Value", value: this.formatValue(data.value) },
                { displayName: "Inflow", value: this.formatValue(inflow) },
                { displayName: "Outflow", value: this.formatValue(outflow) }
            ];
        } else {
            dataItems = [
                { displayName: "Flow", value: `${data.source.name} → ${data.target.name}` },
                { displayName: "Value", value: this.formatValue(data.value) },
                { displayName: "Percentage", value: `${((data.value / data.source.value) * 100).toFixed(1)}%` }
            ];
        }

        this.host.tooltipService.show({
            coordinates: [event.clientX, event.clientY],
            isTouchEvent: false,
            dataItems: dataItems,
            identities: []
        });
    }

    private hideTooltip() {
        this.host.tooltipService.hide({
            isTouchEvent: false,
            immediately: true
        });
    }
}
