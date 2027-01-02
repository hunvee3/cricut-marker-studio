import type { CardBleedMode, CardImageFit } from '../cards/types';
import type { PageSize } from '../helpers/pageSize';

// rows/cols are 0-indexed; 2D coordinates are mm with top-left origin, x right, y down; cell id = ${row}-${col}. 3D uses 1 unit = 1 mm, +X = artwork right, +Y = artwork normal, +Z = artwork down; panel = (cell.widthMm, boardThicknessMm, cell.heightMm).

export type BoardRows = 1 | 2;
export type BoardCols = 1 | 2 | 3 | 4 | 5 | 6;
export type BoardPageMode = 'single-cell' | 'joined-pair';
export type BoardOrientation = 'portrait' | 'landscape';
export type BoardSizingMode = 'max-fit' | 'custom';
export type BoardSize = { widthMm: number; heightMm: number };
export type BoardRect = BoardSize & { xMm: number; yMm: number };
export type BoardInsets = { top: number; right: number; bottom: number; left: number }; // mm

export type BoardSettings = {
	rows: BoardRows;
	cols: BoardCols;
	orientation: BoardOrientation;
	pageMode: BoardPageMode;
	sizingMode: BoardSizingMode;
	customWidthMm: number;   // unfolded target; used only in 'custom'
	customHeightMm: number;
	imageFit: CardImageFit;
	bleedMm: number;
	bleedMode: CardBleedMode;
	marginMm: number;
	gutterMm: number;
	boardThicknessMm: number;
};

// Mirrors CardImageAsset; BOARD-8 owns serialization + URL revoke.
export type BoardArtworkAsset = { id: string; fileName: string; url: string; file: File; widthPx?: number; heightPx?: number };

export type BoardCell = { id: string; row: number; col: number; boardRect: BoardRect };

export type BoardPageCell = {
	cellId: string;
	row: number;
	col: number;
	sourceRect: BoardRect;   // trim area on unfolded board
	pageRect: BoardRect;     // trim area on PDF page
	bleedMm: BoardInsets;    // 0 on inner seam of joined pair
};

export type BoardPageSpec = {
	pageIndex: number;       // 0-indexed; row-major
	label: string;           // 'R1 C2' or 'R1 C2 + R2 C2'
	mode: BoardPageMode;
	pageSize: PageSize;
	orientation: BoardOrientation;
	pageWidthMm: number;
	pageHeightMm: number;
	cells: BoardPageCell[];  // 1 cell, or 2 for joined pair
	trimRect: BoardRect;     // bounding box of cells + inner gutter
	bleedRect: BoardRect;
	outerBleedMm: BoardInsets;
	seam: null | {
		axis: 'horizontal' | 'vertical';
		kind: 'valley';
		gutterRect: BoardRect; // PDF page coordinates
	};
	fitsPage: boolean;
};

export type BoardGeometry = {
	rows: BoardRows;
	cols: BoardCols;
	cell: BoardSize;
	unfolded: BoardSize;
	folded: BoardSize & { thicknessMm: number };
	pageWidthMm: number;
	pageHeightMm: number;
	printableRect: BoardRect;
	cells: BoardCell[];
	pages: BoardPageSpec[];
	canUseJoinedPair: boolean;
	fitsPage: boolean;
	effectiveDpi: number | null; // null when no artwork
};

export type BoardVec3 = [number, number, number]; // [x,y,z] mm
export type BoardQuaternion = [number, number, number, number]; // [x,y,z,w]
export type BoardFoldKind = 'valley' | 'mountain';

export type BoardFoldCrease = {
	id: string;
	cellA: string;
	cellB: string;
	axis: 'horizontal' | 'vertical';
	kind: BoardFoldKind;
	stage: 1 | 2;
	x1Mm: number; y1Mm: number; x2Mm: number; y2Mm: number; // unfolded board
	angleDeg: number;        // current signed angle; 0 = flat
	targetAngleDeg: number;  // fully folded, ±180
};

export type BoardFoldPanel = {
	cellId: string;
	parentId: string | null;
	row: number;
	col: number;
	position: BoardVec3;       // hinge pivot relative to parent (world for root)
	quaternion: BoardQuaternion; // local rotation relative to parent
	panelOffset: BoardVec3;    // panel center relative to this pivot
	stackIndex: number;
};

export type BoardFoldFrame = {
	progress: number;          // 0 flat .. 1 fully folded
	stage: 'flat' | 'rows' | 'columns' | 'folded';
	panels: BoardFoldPanel[];  // parents before children
	creases: BoardFoldCrease[];
};
