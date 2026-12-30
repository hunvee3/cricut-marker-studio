import { Stack, TextField, Typography } from '@mui/material';
import OpenWithOutlinedIcon from '@mui/icons-material/OpenWithOutlined';
import { useEffect, useState } from 'react';
import FieldWithHelp from '../../atoms/FieldWithHelp';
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
import {
	normalizeDuplexMode,
	usesBackPages,
} from '../../../helpers/pairCardFaces';
import { useI18n } from '../../../i18n/useI18n';

const parseNumberField = (raw: string, fallback: number): number => {
	if (raw.trim() === '') return fallback;
	const n = Number(raw);
	return Number.isFinite(n) ? n : fallback;
};

const fieldKeyDown = (e: { key: string; target: EventTarget }) => {
	if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
};

const CardDuplexAlignPanel = ({ embedded = false }: { embedded?: boolean }) => {
	const { t } = useI18n();
	const [layout, setLayout] = useCardsLayoutAtom();
	const backsEnabled = usesBackPages(normalizeDuplexMode(layout.duplexMode));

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
			title={t('backAlignment')}
			embedded={embedded}
		>
			<Stack spacing={1.5}>
				{backsEnabled ? (
					<Typography variant="body2" color="text.secondary">
						{t('backAlignmentHelp')}
					</Typography>
				) : (
					<Typography variant="body2" color="text.secondary">
						{t('backAlignmentSingle')}
					</Typography>
				)}

				<Stack direction="row" spacing={1.5}>
					<FieldWithHelp
						label={t('scale')}
						help={t('scaleHelp')}
					>
						<TextField
							label={t('scale')}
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
					</FieldWithHelp>
					<FieldWithHelp
						label={t('rotationDeg')}
						help={t('backRotationHelp')}
					>
						<TextField
							label={t('rotationDeg')}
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
					</FieldWithHelp>
				</Stack>

				<Stack direction="row" spacing={1.5}>
					<FieldWithHelp
						label={t('offsetXMm')}
						help={t('offsetXMmHelp')}
					>
						<TextField
							label={t('offsetXMm')}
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
					</FieldWithHelp>
					<FieldWithHelp
						label={t('offsetYMm')}
						help={t('offsetYMmHelp')}
					>
						<TextField
							label={t('offsetYMm')}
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
					</FieldWithHelp>
				</Stack>
			</Stack>
		</CardsPanelSection>
	);
};

export default CardDuplexAlignPanel;
