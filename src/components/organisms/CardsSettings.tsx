import {
	Box,
	Button,
	DialogActions,
	DialogContent,
	DialogTitle,
	Tab,
	Tabs,
} from '@mui/material';
import { useState, type ReactNode } from 'react';
import AppDialog from '../molecules/AppDialog';
import CardSizePanel from './cards/CardSizePanel';
import CardPrintPanel from './cards/CardPrintPanel';
import CardCutMarksPanel from './cards/CardCutMarksPanel';
import CardDuplexAlignPanel from './cards/CardDuplexAlignPanel';
import CardImageCutterPanel from './cards/CardImageCutterPanel';
import { useI18n } from '../../i18n/useI18n';
import type { MessageKey } from '../../i18n/messages';
import { accents, sectionCardSx } from '../../theme/accents';

type CardsSectionTab = 'size' | 'print' | 'marks' | 'align' | 'cutter';

const TAB_TITLE_KEYS: Record<CardsSectionTab, MessageKey> = {
	size: 'sizeAndLayout',
	print: 'print',
	marks: 'cutMarks',
	align: 'alignment',
	cutter: 'imageCutter',
};

const TAB_TONES = {
	size: accents.main,
	print: accents.cut,
	marks: accents.cut,
	align: accents.printerEven,
	cutter: accents.marker,
} as const;

const CardsSettings = ({ actions }: { actions?: ReactNode }) => {
	const { t } = useI18n();
	const [tab, setTab] = useState<CardsSectionTab>('size');
	const [openTab, setOpenTab] = useState<CardsSectionTab | null>(null);

	const openSection = (next: CardsSectionTab) => {
		setTab(next);
		setOpenTab(next);
	};

	return (
		<>
			<Box
				sx={{
					...sectionCardSx(accents.main),
					p: { xs: 1, md: 1.25 },
					display: 'flex',
					flexDirection: { xs: 'column', md: 'row' },
					alignItems: { xs: 'stretch', md: 'center' },
					gap: { xs: 1, md: 1.5 },
					width: '100%',
					minWidth: 0,
					maxWidth: '100%',
				}}
			>
				<Tabs
					value={openTab ?? tab}
					onChange={(_, next: CardsSectionTab) => openSection(next)}
					variant="scrollable"
					allowScrollButtonsMobile
					aria-label={t('cardsConfiguration')}
					sx={{
						minHeight: 40,
						flex: 1,
						width: '100%',
						maxWidth: '100%',
						minWidth: 0,
						'& .MuiTabs-indicator': {
							height: 3,
							borderRadius: '3px 3px 0 0',
							bgcolor: accents.main.accent,
						},
						'& .MuiTab-root': {
							textTransform: 'none',
							fontWeight: 650,
							minHeight: 40,
							px: { xs: 1.25, sm: 1.5 },
							color: 'text.secondary',
							'&.Mui-selected': { color: accents.main.accent },
						},
					}}
				>
					<Tab label={t('size')} value="size" onClick={() => openSection('size')} />
					<Tab label={t('print')} value="print" onClick={() => openSection('print')} />
					<Tab label={t('cutMarks')} value="marks" onClick={() => openSection('marks')} />
					<Tab
						label={t('alignment')}
						value="align"
						onClick={() => openSection('align')}
					/>
					<Tab
						label={t('imageCutter')}
						value="cutter"
						onClick={() => openSection('cutter')}
					/>
				</Tabs>
				{actions && (
					<Box
						sx={{
							display: 'flex',
							flexDirection: { xs: 'column', sm: 'row' },
							alignItems: { xs: 'stretch', sm: 'center' },
							gap: 1,
							flexShrink: 0,
							width: { xs: '100%', md: 'auto' },
							minWidth: 0,
							pr: { md: 0.5 },
							'& .MuiButton-root': {
								width: { xs: '100%', sm: 'auto' },
							},
						}}
					>
						{actions}
					</Box>
				)}
			</Box>

			<AppDialog
				key={openTab ?? 'closed'}
				open={openTab !== null}
				onClose={() => setOpenTab(null)}
				invisibleBackdrop={openTab === 'print' || openTab === 'marks'}
				fullWidth
				tone={openTab ? TAB_TONES[openTab] : accents.main}
				maxWidth={openTab === 'size' || openTab === 'cutter' ? 'lg' : 'sm'}
				aria-labelledby="cards-config-dialog-title"
				PaperProps={{
					sx:
						openTab === 'size' || openTab === 'cutter'
							? {
									width: { xs: '100%', md: 'min(1120px, calc(100% - 48px))' },
									maxHeight: { xs: '100%', md: '92vh' },
								}
							: undefined,
				}}
			>
				<DialogTitle id="cards-config-dialog-title">
					{openTab ? t(TAB_TITLE_KEYS[openTab]) : t('configuration')}
				</DialogTitle>
				<DialogContent
					dividers
					sx={
						openTab === 'size' || openTab === 'cutter'
							? {
									display: 'flex',
									flexDirection: 'column',
									minHeight: { xs: 0, md: 560 },
								}
							: undefined
					}
				>
					{openTab === 'size' && <CardSizePanel embedded />}
					{openTab === 'print' && <CardPrintPanel embedded />}
					{openTab === 'marks' && <CardCutMarksPanel embedded />}
					{openTab === 'align' && <CardDuplexAlignPanel embedded />}
					{openTab === 'cutter' && <CardImageCutterPanel />}
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setOpenTab(null)}>{t('close')}</Button>
				</DialogActions>
			</AppDialog>
		</>
	);
};

export default CardsSettings;
