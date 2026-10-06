import * as pdfjsLib from "pdfjs-dist";
import type { RenderParameters } from "pdfjs-dist/types/src/display/api";

// Detect visible pixels from rendering
export async function detectVisibleContentBoundingBoxes(buffer:ArrayBuffer) {
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const boxes = [];

    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 }); // higher resolution

        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const context = canvas.getContext("2d");

        const renderContext = {
            canvasContext: context,
            viewport: viewport,
        } as RenderParameters;

        await page.render(renderContext).promise;

        const imageData = context?.getImageData(0, 0, canvas.width, canvas.height);
        if(!imageData) {
            boxes.push(null);
            continue;
        }
        const { data, width, height } = imageData;

        let minX = width, minY = height, maxX = 0, maxY = 0;
        let hasContent = false;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const idx = (y * width + x) * 4;
                const r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];

                const isNotWhite = (r + g + b < 750) && a > 0;

                if (isNotWhite) {
                    hasContent = true;
                    minX = Math.min(minX, x);
                    maxX = Math.max(maxX, x);
                    minY = Math.min(minY, y);
                    maxY = Math.max(maxY, y);
                }
            }
        }

        if (!hasContent) {
            boxes.push(null);
            continue;
        }

        // Convert back to PDF points
        const scale = 1 / 2; // because we used scale: 2
        boxes.push({
            minX: minX * scale,
            minY: (height - maxY) * scale, // invert Y
            maxX: maxX * scale,
            maxY: (height - minY) * scale,
        });
    }

    return boxes;
}
