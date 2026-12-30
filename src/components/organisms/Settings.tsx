import {
	Box,
	Button,
	FormControlLabel,
	Stack,
	Switch,
	Typography,
} from '@mui/material';
import ContentCutOutlinedIcon from '@mui/icons-material/ContentCutOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MainSettings from './MainSettings';
import MarkerSettings from './MarkerSettings';
import PrinterCompensationPanel from '../molecules/PrinterCompensationPanel';
import { type ReactNode } from 'react';
import { HelpLabel } from '../atoms/FieldWithHelp';
import { useEnableCutAtom } from '../../store/atoms/enableCutAtom';
import { useCutRegionsAtom } from '../../store/atoms/cutRegionsAtom';
import { useI18n } from '../../i18n/useI18n';
import { accents, sectionCardSx, type AccentTone } from '../../theme/accents';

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

const Settings = () => {
	const { t } = useI18n();
	const [enableCut, setEnableCut] = useEnableCutAtom();
	const [cutRegions, setCutRegions] = useCutRegionsAtom();

	return (
		<Stack spacing={1.5}>
			<Section
				tone={accents.main}
				icon={<DescriptionOutlinedIcon sx={{ fontSize: 18 }} />}
				title={t('mainPdf')}
			>
				<MainSettings />
			</Section>
			<Section
				tone={accents.marker}
				icon={<LayersOutlinedIcon sx={{ fontSize: 18 }} />}
				title={t('markerPdf')}
			>
				<MarkerSettings />
			</Section>
			<Section
				tone={accents.cut}
				icon={<ContentCutOutlinedIcon sx={{ fontSize: 18 }} />}
				title={t('cut')}
			>
				<Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
					<FormControlLabel
						sx={{
							m: 0,
							ml: 0,
							'& .MuiSwitch-root': { ml: 0, mr: 1 },
						}}
						control={
							<Switch
								checked={enableCut}
								onChange={(_, checked) => setEnableCut(checked)}
								inputProps={{ 'aria-label': t('enableCut') }}
								sx={{
									'& .MuiSwitch-switchBase.Mui-checked': { color: accents.cut.accent },
									'& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
										bgcolor: accents.cut.accent,
									},
								}}
							/>
						}
						label={
							<HelpLabel
								label={t('enableCut')}
								help={t('enableCutHelp')}
							/>
						}
					/>
					<Button
						variant="outlined"
						size="small"
						disabled={cutRegions.length === 0}
						onClick={() => setCutRegions([])}
						sx={{
							flexShrink: 0,
							borderColor: accents.cut.accent,
							color: accents.cut.accent,
							'&:hover': {
								borderColor: accents.cut.accent,
								bgcolor: accents.cut.soft,
							},
						}}
					>
						{t('clearAll')}
					</Button>
				</Stack>
			</Section>
			<PrinterCompensationPanel />
		</Stack>
	);
};

export default Settings;
