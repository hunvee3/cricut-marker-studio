import { Stack, TextField, Typography } from '@mui/material';
import OpenWithOutlinedIcon from '@mui/icons-material/OpenWithOutlined';
import { useEffect, useState } from 'react';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import { DEFAULT_CARDS_LAYOUT } from '../../../cards/defaults';
import {
	MAX_BACK_SCALE,
	MIN_BACK_SCALE,
	clampBackOffsetMm,
	clampBackRotationDeg,
	clampBackScale,
} from '../../../helpers/applyBackTransform';
import { usesBackPages } from '../../../helpers/pairCardFaces';

const parseNumberField = (raw: string, fallback: number): number => {
	if (raw.trim() === '') return fallback;
	const n = Number(raw);
	return Number.isFinite(n) ? n : fallback;
};

const fieldKeyDown = (e: { key: string; target: EventTarget }) => {
	if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
};

const CardDuplexAlignPanel = () => {
	const [layout, setLayout] = useCardsLayoutAtom();
	const backsEnabled = usesBackPages(layout.duplexMode);

	const [scaleDraft, setScaleDraft] = useState(
		String(clampBackScale(layout.backScale))
	);
	const [rotationDraft, setRotationDraft] = useState(
		String(clampBackRotationDeg(layout.backRotationDeg))
	);
	const [offsetXDraft, setOffsetXDraft] = useState(
		String(clampBackOffsetMm(layout.backOffsetXMm, DEFAULT_CARDS_LAYOUT.backOffsetXMm))
	);
	const [offsetYDraft, setOffsetYDraft] = useState(
		String(clampBackOffsetMm(layout.backOffsetYMm, DEFAULT_CARDS_LAYOUT.backOffsetYMm))
	);

	useEffect(() => {
		setScaleDraft(String(clampBackScale(layout.backScale)));
	}, [layout.backScale]);

	useEffect(() => {
		setRotationDraft(String(clampBackRotationDeg(layout.backRotationDeg)));
	}, [layout.backRotationDeg]);

	useEffect(() => {
		setOffsetXDraft(
			String(
				clampBackOffsetMm(
					layout.backOffsetXMm,
					DEFAULT_CARDS_LAYOUT.backOffsetXMm
				)
			)
		);
	}, [layout.backOffsetXMm]);

	useEffect(() => {
		setOffsetYDraft(
			String(
				clampBackOffsetMm(
					layout.backOffsetYMm,
					DEFAULT_CARDS_LAYOUT.backOffsetYMm
				)
			)
		);
	}, [layout.backOffsetYMm]);

	const commitScale = () => {
		const fallback = clampBackScale(layout.backScale);
		const next = clampBackScale(parseNumberField(scaleDraft, fallback), fallback);
		setScaleDraft(String(next));
		setLayout((prev) => ({ ...prev, backScale: next }));
	};

	const commitRotation = () => {
		const fallback = clampBackRotationDeg(layout.backRotationDeg);
		const next = clampBackRotationDeg(
			parseNumberField(rotationDraft, fallback),
			fallback
		);
		setRotationDraft(String(next));
		setLayout((prev) => ({ ...prev, backRotationDeg: next }));
	};

	const commitOffsetX = () => {
		const fallback = clampBackOffsetMm(
			layout.backOffsetXMm,
			DEFAULT_CARDS_LAYOUT.backOffsetXMm
		);
		const next = clampBackOffsetMm(
			parseNumberField(offsetXDraft, fallback),
			fallback
		);
		setOffsetXDraft(String(next));
		setLayout((prev) => ({ ...prev, backOffsetXMm: next }));
	};

	const commitOffsetY = () => {
		const fallback = clampBackOffsetMm(
			layout.backOffsetYMm,
			DEFAULT_CARDS_LAYOUT.backOffsetYMm
		);
		const next = clampBackOffsetMm(
			parseNumberField(offsetYDraft, fallback),
			fallback
		);
		setOffsetYDraft(String(next));
		setLayout((prev) => ({ ...prev, backOffsetYMm: next }));
	};

	return (
		<CardsPanelSection
			tone={accents.printerEven}
			icon={<OpenWithOutlinedIcon fontSize="small" />}
			title="Back alignment"
		>
			<Stack spacing={1.5}>
				{backsEnabled ? (
					<Typography variant="body2" color="text.secondary">
						Nudge backs so they line up after a long-edge flip. Scale is around
						each slot centre. Positive X moves right; positive Y moves down.
					</Typography>
				) : (
					<Typography variant="body2" color="text.secondary">
						Single-sided mode prints fronts only. Choose a duplex mode in Sides
						to scale, rotate, or shift backs.
					</Typography>
				)}

				<Stack direction="row" spacing={1.5}>
					<TextField
						label="Scale"
						type="number"
						size="small"
						fullWidth
						disabled={!backsEnabled}
						value={scaleDraft}
						onChange={(e) => setScaleDraft(e.target.value)}
						onBlur={commitScale}
						inputProps={{
							step: 0.01,
							min: MIN_BACK_SCALE,
							max: MAX_BACK_SCALE,
							onKeyDown: fieldKeyDown,
						}}
					/>
					<TextField
						label="Rotation (°)"
						type="number"
						size="small"
						fullWidth
						disabled={!backsEnabled}
						value={rotationDraft}
						onChange={(e) => setRotationDraft(e.target.value)}
						onBlur={commitRotation}
						inputProps={{
							step: 0.1,
							onKeyDown: fieldKeyDown,
						}}
					/>
				</Stack>

				<Stack direction="row" spacing={1.5}>
					<TextField
						label="Offset X (mm)"
						type="number"
						size="small"
						fullWidth
						disabled={!backsEnabled}
						value={offsetXDraft}
						onChange={(e) => setOffsetXDraft(e.target.value)}
						onBlur={commitOffsetX}
						inputProps={{
							step: 0.1,
							onKeyDown: fieldKeyDown,
						}}
					/>
					<TextField
						label="Offset Y (mm)"
						type="number"
						size="small"
						fullWidth
						disabled={!backsEnabled}
						value={offsetYDraft}
						onChange={(e) => setOffsetYDraft(e.target.value)}
						onBlur={commitOffsetY}
						inputProps={{
							step: 0.1,
							onKeyDown: fieldKeyDown,
						}}
					/>
				</Stack>
			</Stack>
		</CardsPanelSection>
	);
};

export default CardDuplexAlignPanel;
