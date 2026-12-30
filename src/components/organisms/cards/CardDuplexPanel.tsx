import {
	Box,
	Button,
	FormControl,
	FormControlLabel,
	FormLabel,
	Radio,
	RadioGroup,
	Stack,
	Typography,
} from '@mui/material';
import FlipOutlinedIcon from '@mui/icons-material/FlipOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import { useMemo, useRef } from 'react';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsDeckAtom } from '../../../store/atoms/cardsDeckAtom';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import type { CardImageAsset, DuplexMode } from '../../../cards/types';
import {
	CARD_IMAGE_ACCEPT,
	createCardImageAsset,
	filterCardImageFiles,
	revokeCardImageUrls,
} from '../../../helpers/importCardImages';
import {
	modeUsesSharedBack,
	pairCardFaces,
} from '../../../helpers/pairCardFaces';

const THUMB_WIDTH = 36;
const THUMB_HEIGHT = 50;

const DUPLEX_MODES: { value: DuplexMode; label: string; explanation: string }[] =
	[
		{
			value: 'single',
			label: 'Single-sided',
			explanation: 'Print fronts only. No back pages.',
		},
		{
			value: 'same-back',
			label: 'Same back',
			explanation: 'Every front uses one shared back image.',
		},
		{
			value: 'different-backs',
			label: 'Different backs',
			explanation:
				'Each card uses its own back. Missing backs fall back to the shared back.',
		},
		{
			value: 'one-front-n-backs',
			label: 'One front, many backs',
			explanation:
				'Repeat the first front. Each card or copy supplies its own back.',
		},
		{
			value: 'n-fronts-one-back',
			label: 'Many fronts, one back',
			explanation: 'Each card keeps its front. All cards share one back.',
		},
	];

const SharedBackPreview = ({ asset }: { asset: CardImageAsset | null }) => {
	if (asset) {
		return (
			<Box
				component="img"
				src={asset.url}
				alt={asset.fileName}
				sx={{
					width: THUMB_WIDTH,
					height: THUMB_HEIGHT,
					objectFit: 'cover',
					borderRadius: 0.5,
					border: '1px solid',
					borderColor: 'divider',
					bgcolor: 'background.paper',
					flexShrink: 0,
				}}
			/>
		);
	}

	return (
		<Box
			aria-hidden
			sx={{
				width: THUMB_WIDTH,
				height: THUMB_HEIGHT,
				borderRadius: 0.5,
				border: '1px dashed',
				borderColor: 'divider',
				bgcolor: 'rgba(47, 111, 94, 0.06)',
				flexShrink: 0,
			}}
		/>
	);
};

const CardDuplexPanel = () => {
	const [deck] = useCardsDeckAtom();
	const [layout, setLayout] = useCardsLayoutAtom();
	const inputRef = useRef<HTMLInputElement>(null);

	const pairing = useMemo(
		() => pairCardFaces(deck, layout.duplexMode, layout.sharedBack),
		[deck, layout.duplexMode, layout.sharedBack]
	);

	const showSharedBack = modeUsesSharedBack(layout.duplexMode);

	const handleMode = (mode: DuplexMode) => {
		setLayout((prev) => ({ ...prev, duplexMode: mode }));
	};

	const handleSharedBackFile = (files: FileList | null) => {
		if (!files?.length) return;
		const { accepted } = filterCardImageFiles(files);
		const file = accepted[0];
		if (!file) return;
		const next = createCardImageAsset(file);
		if (layout.sharedBack?.url) revokeCardImageUrls([layout.sharedBack.url]);
		setLayout((prev) => ({ ...prev, sharedBack: next }));
	};

	const handleClearSharedBack = () => {
		if (layout.sharedBack?.url) revokeCardImageUrls([layout.sharedBack.url]);
		setLayout((prev) => ({ ...prev, sharedBack: null }));
	};

	const frontLabel = `${pairing.frontCount} printable front${
		pairing.frontCount === 1 ? '' : 's'
	}`;
	const backsLabel = pairing.usesBacks ? 'Backs are used.' : 'No back pages.';

	return (
		<CardsPanelSection
			tone={accents.marker}
			icon={<FlipOutlinedIcon fontSize="small" />}
			title="Sides"
		>
			<Stack spacing={1.25}>
				<FormControl>
					<FormLabel
						id="cards-duplex-mode-label"
						sx={{
							mb: 0.75,
							fontWeight: 700,
							color: accents.marker.accent,
							'&.Mui-focused': { color: accents.marker.accent },
						}}
					>
						Duplex mode
					</FormLabel>
					<RadioGroup
						aria-labelledby="cards-duplex-mode-label"
						value={layout.duplexMode}
						onChange={(_, value) => handleMode(value as DuplexMode)}
					>
						{DUPLEX_MODES.map((mode) => (
							<FormControlLabel
								key={mode.value}
								value={mode.value}
								control={
									<Radio
										size="small"
										sx={{
											color: accents.marker.accent,
											'&.Mui-checked': { color: accents.marker.accent },
										}}
									/>
								}
								label={
									<Box>
										<Typography variant="body2" sx={{ fontWeight: 600 }}>
											{mode.label}
										</Typography>
										<Typography variant="caption" color="text.secondary">
											{mode.explanation}
										</Typography>
									</Box>
								}
								sx={{ alignItems: 'flex-start', mx: 0, mb: 0.5 }}
							/>
						))}
					</RadioGroup>
				</FormControl>

				{showSharedBack && (
					<Stack spacing={1}>
						<Typography
							variant="subtitle2"
							sx={{ fontWeight: 700, color: accents.marker.accent }}
						>
							Shared back
						</Typography>
						<Stack direction="row" spacing={1} alignItems="center">
							<SharedBackPreview asset={layout.sharedBack} />
							<Box sx={{ minWidth: 0, flex: 1 }}>
								<Typography variant="body2" noWrap>
									{layout.sharedBack?.fileName ?? 'No shared back'}
								</Typography>
								<Typography variant="caption" color="text.secondary">
									Used by this mode when a card needs the shared image.
								</Typography>
							</Box>
						</Stack>
						<Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
							<Button
								variant="outlined"
								size="small"
								startIcon={<UploadFileOutlinedIcon />}
								onClick={() => inputRef.current?.click()}
								sx={{
									borderColor: accents.marker.accent,
									color: accents.marker.accent,
								}}
							>
								Choose image
							</Button>
							<Button
								variant="outlined"
								size="small"
								onClick={handleClearSharedBack}
								disabled={!layout.sharedBack}
							>
								Clear
							</Button>
						</Stack>
						<input
							ref={inputRef}
							type="file"
							hidden
							accept={CARD_IMAGE_ACCEPT}
							onChange={(event) => {
								handleSharedBackFile(event.target.files);
								event.target.value = '';
							}}
						/>
					</Stack>
				)}

				<Typography variant="body2" color="text.secondary">
					{frontLabel}. {backsLabel}
				</Typography>
			</Stack>
		</CardsPanelSection>
	);
};

export default CardDuplexPanel;
