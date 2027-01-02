import type {
	BoardRows,
	BoardCols,
	BoardVec3,
	BoardQuaternion,
	BoardFoldKind,
	BoardFoldCrease,
	BoardFoldPanel,
	BoardFoldFrame,
} from '../board/types';
import type { MessageKey } from '../i18n/messages';

type BoardFoldKinematicsParams = {
	rows: BoardRows;
	cols: BoardCols;
	cellWidthMm: number;
	cellHeightMm: number;
	boardThicknessMm: number;
	progress: number;
};

const IDENTITY_QUAT: BoardQuaternion = [0, 0, 0, 1];
const ZERO_OFFSET: BoardVec3 = [0, 0, 0];

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const smoothstep = (t: number): number => t * t * (3 - 2 * t);

const cellIdOf = (row: number, col: number): string => `${row}-${col}`;

/** Quaternion [x,y,z,w] for rotation about +Z by angleRad. */
const rotZ = (angleRad: number): BoardQuaternion => [
	0,
	0,
	Math.sin(angleRad / 2),
	Math.cos(angleRad / 2),
];

/** Quaternion [x,y,z,w] for rotation about +X by angleRad. */
const rotX = (angleRad: number): BoardQuaternion => [
	Math.sin(angleRad / 2),
	0,
	0,
	Math.cos(angleRad / 2),
];

type FoldTiming = {
	progress: number;
	thetaRow: number;
	thetaCol: number;
	rowAngleDeg: number;
	colAngleDeg: number;
	stage: BoardFoldFrame['stage'];
};

const computeFoldTiming = (
	rows: BoardRows,
	cols: BoardCols,
	progress: number
): FoldTiming => {
	const p = clamp01(progress);
	let t1 = 0;
	let t2 = 0;
	let stage: BoardFoldFrame['stage'] = 'flat';

	if (rows === 1 && cols === 1) {
		stage = 'flat';
	} else if (rows === 2 && cols === 1) {
		t1 = p;
		stage = p <= 0 ? 'flat' : p >= 1 ? 'folded' : 'rows';
	} else if (rows === 1 && cols >= 2) {
		t2 = p;
		stage = p <= 0 ? 'flat' : p >= 1 ? 'folded' : 'columns';
	} else {
		t1 = clamp01(p / 0.5);
		t2 = clamp01((p - 0.5) / 0.5);
		stage = p <= 0 ? 'flat' : p >= 1 ? 'folded' : p < 0.5 ? 'rows' : 'columns';
	}

	const s1 = smoothstep(t1);
	const s2 = smoothstep(t2);
	return {
		progress: p,
		thetaRow: s1 * Math.PI,
		thetaCol: s2 * Math.PI,
		rowAngleDeg: s1 * 180,
		colAngleDeg: s2 * 180,
		stage,
	};
};

const stackIndexFor = (rows: BoardRows, row: number, col: number): number => {
	if (rows === 1) return col;
	if (col % 2 === 0) return row === 0 ? 2 * col : 2 * col + 1;
	return row === 1 ? 2 * col : 2 * col + 1;
};

/**
 * Board fold kinematics for grids from 1×1 through 2×6.
 *
 * Coordinate system: 1 unit = 1 mm; +X = artwork right, +Y = artwork normal (up),
 * +Z = artwork down. Panel box = (cellWidthMm, boardThicknessMm, cellHeightMm).
 * cellId = `${row}-${col}` (0-indexed). Flat board at progress=0 is centered at
 * world (0,0,0). Panel (r,c) flat center:
 * x=(c+0.5)*W - cols*W/2, y=0, z=(r+0.5)*H - rows*H/2.
 *
 * TRANSFORM CONVENTION:
 * Each panel has a hinge Group at `position` relative to the PARENT'S HINGE Group
 * (not the parent's mesh), rotated by local `quaternion`. The panel BoxGeometry
 * mesh sits inside that hinge Group at `panelOffset`.
 * World composition: hingeWorld = parentHingeWorld * T(position) * R(quaternion);
 * meshCenter = hingeWorld * T(panelOffset).
 * Root parentId is null: the hinge is in world space.
 */
export const computeBoardFoldFrame = (
	params: BoardFoldKinematicsParams
): BoardFoldFrame => {
	const { rows, cols, cellWidthMm: W, cellHeightMm: H, boardThicknessMm: T } = params;
	const timing = computeFoldTiming(rows, cols, params.progress);
	const panels: BoardFoldPanel[] = [];
	const byId = new Map<string, BoardFoldPanel>();

	const root: BoardFoldPanel = {
		cellId: '0-0',
		parentId: null,
		row: 0,
		col: 0,
		position: [0.5 * W - (cols * W) / 2, 0, 0.5 * H - (rows * H) / 2],
		quaternion: IDENTITY_QUAT,
		panelOffset: ZERO_OFFSET,
		stackIndex: stackIndexFor(rows, 0, 0),
	};
	panels.push(root);
	byId.set(root.cellId, root);

	for (let c = 1; c < cols; c++) {
		const parent = byId.get(cellIdOf(0, c - 1));
		if (!parent) throw new Error(`missing parent 0-${c - 1}`);
		const odd = c % 2 === 1;
		const kind: BoardFoldKind = odd ? 'valley' : 'mountain';
		const position: BoardVec3 = odd
			? [
					parent.panelOffset[0] + W / 2,
					parent.panelOffset[1] + (rows - 0.5) * T,
					parent.panelOffset[2],
				]
			: [
					parent.panelOffset[0] + W / 2,
					parent.panelOffset[1] - 0.5 * T,
					parent.panelOffset[2],
				];
		const panelOffset: BoardVec3 = odd
			? [W / 2, -(rows - 0.5) * T, 0]
			: [W / 2, 0.5 * T, 0];
		const quaternion =
			kind === 'valley' ? rotZ(timing.thetaCol) : rotZ(-timing.thetaCol);
		const panel: BoardFoldPanel = {
			cellId: cellIdOf(0, c),
			parentId: parent.cellId,
			row: 0,
			col: c,
			position,
			quaternion,
			panelOffset,
			stackIndex: stackIndexFor(rows, 0, c),
		};
		panels.push(panel);
		byId.set(panel.cellId, panel);
	}

	if (rows === 2) {
		for (let c = 0; c < cols; c++) {
			const parent = byId.get(cellIdOf(0, c));
			if (!parent) throw new Error(`missing parent 0-${c}`);
			const panel: BoardFoldPanel = {
				cellId: cellIdOf(1, c),
				parentId: parent.cellId,
				row: 1,
				col: c,
				position: [
					parent.panelOffset[0],
					parent.panelOffset[1] + 0.5 * T,
					parent.panelOffset[2] + H / 2,
				],
				quaternion: rotX(-timing.thetaRow),
				panelOffset: [0, -0.5 * T, H / 2],
				stackIndex: stackIndexFor(rows, 1, c),
			};
			panels.push(panel);
			byId.set(panel.cellId, panel);
		}
	}

	return {
		progress: timing.progress,
		stage: timing.stage,
		panels,
		creases: getBoardFoldCreases(params),
	};
};

/**
 * Creases for the same fold frame as {@link computeBoardFoldFrame}.
 * `frame.creases` from computeBoardFoldFrame equals this result.
 */
export const getBoardFoldCreases = (
	params: BoardFoldKinematicsParams
): BoardFoldCrease[] => {
	const { rows, cols, cellWidthMm: W, cellHeightMm: H } = params;
	const { rowAngleDeg, colAngleDeg } = computeFoldTiming(rows, cols, params.progress);
	const creases: BoardFoldCrease[] = [];

	if (rows === 2) {
		for (let c = 0; c < cols; c++) {
			creases.push({
				id: `h-0-${c}`,
				cellA: `0-${c}`,
				cellB: `1-${c}`,
				axis: 'horizontal',
				kind: 'valley',
				stage: 1,
				x1Mm: c * W,
				y1Mm: H,
				x2Mm: (c + 1) * W,
				y2Mm: H,
				angleDeg: rowAngleDeg,
				targetAngleDeg: 180,
			});
		}
	}

	if (cols >= 2) {
		for (let c = 1; c < cols; c++) {
			const kind: BoardFoldKind = c % 2 === 1 ? 'valley' : 'mountain';
			creases.push({
				id: `v-${c - 1}-${c}`,
				cellA: `0-${c - 1}`,
				cellB: `0-${c}`,
				axis: 'vertical',
				kind,
				stage: 2,
				x1Mm: c * W,
				y1Mm: 0,
				x2Mm: c * W,
				y2Mm: rows * H,
				angleDeg: kind === 'valley' ? colAngleDeg : -colAngleDeg,
				targetAngleDeg: kind === 'valley' ? 180 : -180,
			});
		}
	}

	return creases;
};

const STAGE_LABEL_KEY: Record<BoardFoldFrame['stage'], MessageKey> = {
	flat: 'boardStageFlat',
	rows: 'boardStageHorizontal',
	columns: 'boardStageVertical',
	folded: 'boardStageFolded',
};

/** i18n key for a fold-frame stage label. */
export const getBoardFoldStageLabelKey = (
	stage: BoardFoldFrame['stage']
): MessageKey => STAGE_LABEL_KEY[stage];
