import {
	Alert,
	Box,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import StraightenOutlinedIcon from '@mui/icons-material/StraightenOutlined';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSetAtom } from 'jotai';
import FieldWithHelp from '../atoms/FieldWithHelp';
import PdfPickerInput from '../molecules/PdfPickerInput';
import { documentPathsAtom } from '../../store/atoms/projectAtoms';
import { accents, sectionCardSx, type AccentTone } from '../../theme/accents';
import { useBookletSourcePdfAtom } from '../../store/atoms/bookletSourcePdfAtom';
import { useBookletContentHeightMmAtom } from '../../store/atoms/bookletContentHeightMmAtom';
import { useBookletGapMmAtom } from '../../store/atoms/bookletGapMmAtom';
import { loadBookletSourceMeta } from '../../helpers/loadBookletSourceMeta';
import { computeBookletLayout } from '../../helpers/computeBookletLayout';
import { usePageSizeAtom } from '../../store/atoms/preferencesAtom';
import { useI18n } from '../../i18n/useI18n';

const Section = ({
	tone,
	icon,
	title,
	children,
}: {
	tone: AccentTone;
	icon: ReactNode;
	title: string;
	children: ReactNode;
}) => (
	<Box sx={sectionCardSx(tone)}>
		<Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25, pl: 0.5 }}>
			<Box
				sx={{
					width: 28,
					height: 28,
					borderRadius: 1,
					display: 'grid',
					placeItems: 'center',
					bgcolor: tone.soft,
					color: tone.accent,
				}}
			>
				{icon}
			</Box>
			<Typography variant="subtitle1" sx={{ fontWeight: 700, color: tone.accent }}>
				{title}
			</Typography>
		</Stack>
		<Box sx={{ pl: 0.5 }}>{children}</Box>
	</Box>
);

const parseMmField = (raw: string, fallback: number): number => {
	if (raw.trim() === '') return fallback;
	const n = Number(raw);
	return Number.isFinite(n) ? n : fallback;
};

const BookletSettings = () => {
	const { t } = useI18n();
	const [source, setSource] = useBookletSourcePdfAtom();
	const [contentHeightMm, setContentHeightMm] = useBookletContentHeightMmAtom();
	const [gapMm, setGapMm] = useBookletGapMmAtom();
	const [pageSize] = usePageSizeAtom();
	const [heightDraft, setHeightDraft] = useState(String(contentHeightMm));
	const [gapDraft, setGapDraft] = useState(String(gapMm));
	const [loadError, setLoadError] = useState<string | null>(null);
	const setPaths = useSetAtom(documentPathsAtom);

	useEffect(() => {
		setHeightDraft(String(contentHeightMm));
	}, [contentHeightMm]);

	useEffect(() => {
		setGapDraft(String(gapMm));
	}, [gapMm]);

	const layout = useMemo(() => {
		if (!source) return null;
		return computeBookletLayout({
			contentHeightMm,
			gapMm,
			sourcePageWidthPt: source.pageWidthPt,
			sourcePageHeightPt: source.pageHeightPt,
			pageSize,
		});
	}, [source, contentHeightMm, gapMm, pageSize]);

	const handleFile = async (file: File, path: string | null) => {
		setLoadError(null);
		try {
			const meta = await loadBookletSourceMeta(file);
			if (source?.url) {
				URL.revokeObjectURL(source.url);
			}
			setSource({
				file,
				url: URL.createObjectURL(file),
				pageCount: meta.pageCount,
				pageWidthPt: meta.pageWidthPt,
				pageHeightPt: meta.pageHeightPt,
			});
			setPaths((prev) => ({ ...prev, booklet: path }));
		} catch (error) {
			console.error(error);
			setLoadError(
				error instanceof Error
					? error.message
					: t('couldNotLoadPdfChooseValid')
			);
		}
	};
	const commitHeight = () => {
		const next = parseMmField(heightDraft, contentHeightMm);
		setContentHeightMm(next);
		setHeightDraft(String(next));
	};

	const commitGap = () => {
		const next = parseMmField(gapDraft, gapMm);
		setGapMm(next);
		setGapDraft(String(next));
	};

	return (
		<Stack spacing={1.5}>
			<Section
				tone={accents.main}
				icon={<DescriptionOutlinedIcon sx={{ fontSize: 18 }} />}
				title={t('sourcePdf')}
			>
				<PdfPickerInput
					buttonText={source ? t('replace') : t('chooseFileButton')}
					inputLabel={t('bookletDocument')}
					help={t('bookletDocumentHelp')}
					onFile={handleFile}
				/>
				<Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
					{source
						? `${source.file.name} · ${t(source.pageCount === 1 ? 'pageCount' : 'pageCountPlural', { count: source.pageCount })}`
						: t('noDocumentSelected')}
				</Typography>
				{loadError && (
					<Alert severity="error" sx={{ mt: 1.25 }}>
						{loadError}
					</Alert>
				)}
			</Section>

			<Section
				tone={accents.marker}
				icon={<StraightenOutlinedIcon sx={{ fontSize: 18 }} />}
				title={t('layout')}
			>
				<Stack spacing={1.5}>
					<FieldWithHelp
						label={t('contentHeight')}
						help={t('contentHeightHelp', { pageSize })}
					>
						<TextField
							label={t('contentHeight')}
							type="number"
							size="small"
							fullWidth
							value={heightDraft}
							onChange={(e) => setHeightDraft(e.target.value)}
							onBlur={commitHeight}
							inputProps={{ step: 0.1 }}
						/>
					</FieldWithHelp>
					<FieldWithHelp
						label={t('interPageGap')}
						help={t('interPageGapHelp')}
					>
						<TextField
							label={t('interPageGap')}
							type="number"
							size="small"
							fullWidth
							value={gapDraft}
							onChange={(e) => setGapDraft(e.target.value)}
							onBlur={commitGap}
							inputProps={{ step: 0.1 }}
						/>
					</FieldWithHelp>
					{layout?.layoutClamped && (
						<Alert severity="warning">{t('layoutAdjustedA4', { pageSize })}</Alert>
					)}
				</Stack>
			</Section>

		</Stack>
	);
};

export default BookletSettings;
