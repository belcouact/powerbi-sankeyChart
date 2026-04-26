# Sankey Diagram Custom Visual for Power BI

An advanced Sankey Diagram custom visual built on Microsoft's official Sankey visual approach with enhanced features.

## Features

### Basic Features
- Source → Destination flow visualization
- Weight-based link thickness
- Node and link labels
- Customizable colors and styling
- Hover effects and tooltips
- Cross-filtering support

### Advanced Features
- Multi-stage flow support
- Gradient link coloring
- Draggable nodes
- Multiple label formats (value, percentage, both)
- Configurable layout algorithms
- Node alignment options
- Background customization

## Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Power BI Desktop

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start development server:**
   ```bash
   npm start
   ```

3. **Enable custom visual debugging in Power BI Desktop:**
   - Go to File → Options and settings → Options
   - Under Security, check "Enable custom visual debugging"
   - Restart Power BI Desktop

4. **Import the visual:**
   - In Power BI Desktop, go to Visualizations pane
   - Click "..." → "Import from marketplace"
   - Select "Import from URL" and enter: `http://localhost:8080/assets`

## Development

### Project Structure
```
heatmap/
├── src/
│   └── visual.ts           # Main visual implementation
├── style/
│   └── visual.less         # Styles
├── assets/
│   └── icon.png            # Visual icon
├── capabilities.json       # Data roles and formatting options
├── pbiviz.json            # Visual metadata
├── package.json           # Dependencies
├── tsconfig.json          # TypeScript configuration
└── webpack.config.js      # Build configuration
```

### Building for Production

```bash
npm run package
```

The packaged `.pbiviz` file will be in the `dist/` folder.

### Data Format

The visual expects three data fields:

| Field | Type | Description |
|-------|------|-------------|
| Source | Grouping | Starting node name |
| Destination | Grouping | Ending node name |
| Weight | Measure | Flow value |

#### Example Data:
| Source | Destination | Weight |
|--------|-------------|--------|
| A | B | 100 |
| A | C | 150 |
| B | D | 80 |
| B | E | 20 |
| C | D | 100 |
| C | E | 50 |

## Formatting Options

### Nodes
- Node color, border, opacity
- Node width and padding
- Border radius

### Links
- Color mode (source, target, gradient, custom)
- Opacity
- Minimum thickness

### Labels
- Show/hide node and link labels
- Font size and color
- Label position
- Format (value, percentage, both)

### Layout
- Orientation (horizontal/vertical)
- Layout iterations
- Node alignment

### Interactivity
- Hover effects
- Selection support
- Tooltips

## Technologies Used

- **D3.js** - SVG rendering
- **d3-sankey** - Sankey layout algorithm
- **TypeScript** - Type-safe development
- **Power BI Visuals SDK** - Custom visual framework
- **Webpack** - Build tooling

## License

MIT

## Author

Alex Luo (aluo@wlgore.com)
