const path = require('path');
const webpack = require('webpack');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const PowerBICustomVisualsWebpackPlugin = require('powerbi-visuals-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

module.exports = {
    mode: 'production',
    entry: './src/visual.ts',
    output: {
        path: path.resolve(__dirname, 'dist'),
        filename: 'visual.js',
        libraryTarget: 'var',
        library: 'CustomVisual'
    },
    resolve: {
        extensions: ['.ts', '.tsx', '.js', '.jsx']
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: 'ts-loader',
                exclude: /node_modules/
            },
            {
                test: /\.less$/,
                use: [
                    MiniCssExtractPlugin.loader,
                    'css-loader',
                    'less-loader'
                ]
            }
        ]
    },
    plugins: [
        new CopyWebpackPlugin({
            patterns: [
                { from: 'pbiviz.json', to: '.' },
                { from: 'capabilities.json', to: '.' },
                { from: 'assets/*', to: '.' }
            ]
        }),
        new MiniCssExtractPlugin({
            filename: 'visual.css'
        }),
        new PowerBICustomVisualsWebpackPlugin({
            assets: {
                icon: 'assets/icon.png'
            },
            apiVersion: '5.7.0',
            capabilities: 'capabilities.json',
            pbiviz: 'pbiviz.json',
            style: 'style/visual.less',
            stringResources: []
        })
    ],
    externals: {
        'powerbi-visuals-api': 'powerbi'
    }
};
