import {
	Box,
	FormControl,
	FormControlLabel,
	FormLabel,
	Radio,
	RadioGroup,
	Stack,
	Typography,
} from '@mui/material';
import FlipOutlinedIcon from '@mui/icons-material/FlipOutlined';
import { useEffect, useMemo } from 'react';
import { HelpLabel } from '../../atoms/FieldWithHelp';
import OptionHelp from '../../atoms/OptionHelp';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsDeckAtom } from '../../../store/atoms/cardsDeckAtom';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import type { DuplexMode } from '../../../cards/types';
import {
	assignSharedBackToCards,
	revokeCardImageUrls,
} from '../../../helpers/importCardImages';
import {
	normalizeDuplexMode,
	pairCardFaces,
} from '../../../helpers/pairCardFaces';
import { useI18n } from '../../../i18n/useI18n';
import type { MessageKey } from '../../../i18n/messages';

const DUPLEX_MODES: { value: DuplexMode; labelKey: MessageKey; helpKey: MessageKey }[] =
	[
		{ value: 'single', labelKey: 'singleSided', helpKey: 'singleSidedHelp' },
		{ value: 'same-back', labelKey: 'sameBack', helpKey: 'sameBackHelp' },
		{ value: 'different-backs', labelKey: 'differentBacks', helpKey: 'differentBacksHelp' },
	];

const CardDuplexPanel = ({ embedded = false }: { embedded?: boolean }) => {
	const { t } = useI18n();
	const [deck, setDeck] = useCardsDeckAtom();
	const [layout, setLayout] = useCardsLayoutAtom();
	const duplexMode = normalizeDuplexMode(layout.duplexMode);

	useEffect(() => {
		if (layout.duplexMode === duplexMode) return;
		setLayout((prev) => ({
			...prev,
			duplexMode: normalizeDuplexMode(prev.duplexMode),
		}));
	}, [duplexMode, layout.duplexMode, setLayout]);

	const pairing = useMemo(
		() => pairCardFaces(deck, duplexMode, layout.sharedBack),
		[deck, duplexMode, layout.sharedBack]
	);

	const handleMode = (mode: DuplexMode) => {
		if (
			mode === 'different-backs' &&
			duplexMode === 'same-back' &&
			layout.sharedBack
		) {
			const result = assignSharedBackToCards(deck, layout.sharedBack);
			revokeCardImageUrls(result.revokedUrls);
			setDeck(result.deck);
		}
		setLayout((prev) => ({ ...prev, duplexMode: mode }));
	};

	const frontLabel = t(
		pairing.frontCount === 1 ? 'printableFront' : 'printableFrontPlural',
		{ count: pairing.frontCount }
	);
	const backsLabel = pairing.usesBacks ? t('backsAreUsed') : t('noBackPages');

	return (
		<CardsPanelSection
			tone={accents.marker}
			icon={<FlipOutlinedIcon fontSize="small" />}
			title={t('sides')}
			embedded={embedded}
		>
			<Stack spacing={0.75}>
				<FormControl>
					<FormLabel
						id="cards-duplex-mode-label"
						sx={{
							mb: 0.5,
							fontWeight: 700,
							color: accents.marker.accent,
							'&.Mui-focused': { color: accents.marker.accent },
						}}
					>
						<HelpLabel
							label={t('duplexMode')}
							help={t('duplexModeHelp')}
						/>
					</FormLabel>
					<RadioGroup
						aria-labelledby="cards-duplex-mode-label"
						value={duplexMode}
						onChange={(_, value) => handleMode(value as DuplexMode)}
						sx={{
							display: 'grid',
							gridTemplateColumns: {
								xs: '1fr',
								sm: 'repeat(3, minmax(0, 1fr))',
							},
							gap: 0.75,
						}}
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
									<Box
										sx={{
											display: 'flex',
											alignItems: 'center',
											minWidth: 0,
										}}
									>
										<Typography variant="body2" sx={{ fontWeight: 600 }}>
											{t(mode.labelKey)}
										</Typography>
										<OptionHelp text={t(mode.helpKey)} label={t(mode.labelKey)} />
									</Box>
								}
								sx={{
									alignItems: 'center',
									mx: 0,
									mb: 0,
									px: 0.75,
									py: 0.5,
									borderRadius: 1,
									border: '1px solid',
									borderColor:
										duplexMode === mode.value
											? accents.marker.accent
											: 'divider',
									bgcolor:
										duplexMode === mode.value
											? accents.marker.soft
											: 'transparent',
								}}
							/>
						))}
					</RadioGroup>
				</FormControl>

				<Typography variant="body2" color="text.secondary">
					{frontLabel}. {backsLabel}
				</Typography>
			</Stack>
		</CardsPanelSection>
	);
};

export default CardDuplexPanel;
