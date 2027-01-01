import { Box, Typography } from '@mui/material';
import { useState } from 'react';
import BookletSettings from './BookletSettings';
import BookletSheetPreview from '../molecules/BookletSheetPreview';
import GeneratePanel from '../molecules/GeneratePanel';
import { accents, sectionCardSx } from '../../theme/accents';
import { useBookletSourcePdfAtom } from '../../store/atoms/bookletSourcePdfAtom';
import { useBookletContentHeightMmAtom } from '../../store/atoms/bookletContentHeightMmAtom';
import { useBookletGapMmAtom } from '../../store/atoms/bookletGapMmAtom';
import generateBooklet from '../../helpers/generateBooklet';
import { usePageSizeAtom, useTargetDpiAtom } from '../../store/atoms/preferencesAtom';
import { useI18n } from '../../i18n/useI18n';

const BookletWorkspace = () => {
	const { t } = useI18n();
	const [source] = useBookletSourcePdfAtom();
	const [contentHeightMm] = useBookletContentHeightMmAtom();
	const [gapMm] = useBookletGapMmAtom();
	const [pageSize] = usePageSizeAtom();
	const [targetDpi] = useTargetDpiAtom();
	const [loading, setLoading] = useState(false);
	const [progress, setProgress] = useState(0);
	const ready = Boolean(source);

	const handleGenerate = async () => {
		if (!source) return;
		setLoading(true);
		setProgress(4);
		try {
			const outputUrl = await generateBooklet(
				source,
				contentHeightMm,
				gapMm,
				setProgress,
				pageSize,
				targetDpi
			);
			window.open(outputUrl, '_blank');
		} catch (error) {
			console.error(error);
			alert(
				error instanceof Error
					? error.message
					: t('bookletGenerationFailed')
			);
		} finally {
			setLoading(false);
			setProgress(0);
		}
	};

	return (
		<Box
			sx={{
				display: 'grid',
				gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 340px) minmax(0, 1fr)' },
				gridTemplateAreas: {
					xs: `"actions" "settings" "preview"`,
					md: `"actions actions" "settings preview"`,
				},
				gap: { xs: 2, md: 3 },
				alignItems: 'stretch',
				width: '100%',
			}}
		>
			<Box sx={{ gridArea: 'actions', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', minWidth: 0 }}>
				<GeneratePanel
					label={t('generateBooklet')}
					loading={loading}
					progress={progress}
					ready={ready}
					onGenerate={handleGenerate}
					bare
					compact
				/>
			</Box>
			<Box sx={{ minWidth: 0, gridArea: 'settings' }}>
				<BookletSettings />
			</Box>
			<Box
				sx={{
					...sectionCardSx(accents.preview),
					p: { xs: 1.5, sm: 2, md: 3 },
					minHeight: { xs: 280, md: 420 },
					display: 'flex',
					flexDirection: 'column',
					minWidth: 0,
					gridArea: 'preview',
				}}
			>
				<Typography
					variant="h6"
					sx={{
						mb: 1.5,
						pl: 0.5,
						color: accents.preview.accent,
						fontWeight: 700,
						fontSize: { xs: '1.1rem', md: '1.25rem' },
					}}
				>
					{t('sheetPreview')}
				</Typography>
				<Box
					sx={{
						pl: { xs: 0, sm: 0.5 },
						flex: 1,
						minHeight: 0,
						minWidth: 0,
						width: '100%',
						display: 'flex',
						flexDirection: 'column',
					}}
				>
					<BookletSheetPreview />
				</Box>
			</Box>
		</Box>
	);
};

export default BookletWorkspace;
