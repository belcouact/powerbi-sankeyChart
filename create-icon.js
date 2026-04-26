const fs = require('fs');
const { createCanvas } = require('canvas');

const canvas = createCanvas(128, 128);
const ctx = canvas.getContext('2d');

ctx.fillStyle = '#f0f4f8';
ctx.fillRect(0, 0, 128, 128);

const colors = ['#1f77b4', '#ff7f0e', '#2ca02c', '#d62728', '#9467bd', '#8c564b'];

ctx.fillStyle = colors[0];
ctx.fillRect(15, 20, 20, 30);
ctx.fillStyle = colors[1];
ctx.fillRect(15, 60, 20, 25);
ctx.fillStyle = colors[2];
ctx.fillRect(15, 95, 20, 20);

ctx.fillStyle = colors[3];
ctx.fillRect(95, 15, 20, 35);
ctx.fillStyle = colors[4];
ctx.fillRect(95, 60, 20, 25);
ctx.fillStyle = colors[5];
ctx.fillRect(95, 95, 20, 20);

ctx.lineWidth = 8;
ctx.strokeStyle = colors[0] + '99';
ctx.beginPath();
ctx.moveTo(35, 35);
ctx.quadraticCurveTo(60, 25, 95, 32);
ctx.stroke();

ctx.lineWidth = 6;
ctx.strokeStyle = colors[0] + '77';
ctx.beginPath();
ctx.moveTo(35, 40);
ctx.quadraticCurveTo(60, 50, 95, 72);
ctx.stroke();

ctx.lineWidth = 5;
ctx.strokeStyle = colors[1] + '99';
ctx.beginPath();
ctx.moveTo(35, 72);
ctx.quadraticCurveTo(60, 65, 95, 72);
ctx.stroke();

ctx.lineWidth = 4;
ctx.strokeStyle = colors[2] + '99';
ctx.beginPath();
ctx.moveTo(35, 105);
ctx.quadraticCurveTo(60, 100, 95, 105);
ctx.stroke();

ctx.fillStyle = '#333';
ctx.font = 'bold 10px Arial';
ctx.textAlign = 'center';
ctx.fillText('Sankey', 64, 122);

const buffer = canvas.toBuffer('image/png');
fs.writeFileSync('assets/icon.png', buffer);
console.log('Icon created successfully!');
