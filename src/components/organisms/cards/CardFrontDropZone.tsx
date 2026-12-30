import { Box, Button, Typography } from '@mui/material';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import { useRef, type DragEvent } from 'react';
import { accents } from '../../../theme/accents';
import { CARD_IMAGE_ACCEPT } from '../../../helpers/importCardImages';
import { useI18n } from '../../../i18n/useI18n';

const CardFrontDropZone = ({
	variant,
	active,
	matchHeight,
	onActiveChange,
	onFiles,
}: {
	variant: 'empty' | 'card';
	active: boolean;
	matchHeight?: number;
	onActiveChange: (active: boolean) => void;
	onFiles: (files: FileList | File[]) => void;
}) => {
	const { t } = useI18n();
	const inputRef = useRef<HTMLInputElement>(null);
	const tone = accents.marker;
	const compact = variant === 'card';

	const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		event.stopPropagation();
		event.dataTransfer.dropEffect = 'copy';
		onActiveChange(true);
	};

	const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
		const related = event.relatedTarget;
		if (related instanceof Node && event.currentTarget.contains(related)) return;
		onActiveChange(false);
	};

	const handleDrop = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		event.stopPropagation();
		onActiveChange(false);
		if (event.dataTransfer.files.length > 0) onFiles(event.dataTransfer.files);
	};

	return (
		<Box
			onDragEnter={handleDragOver}
			onDragOver={handleDragOver}
			onDragLeave={handleDragLeave}
			onDrop={handleDrop}
			sx={{
				p: compact ? 0.75 : 1.5,
				borderRadius: 1,
				border: '1px dashed',
				borderColor: active ? tone.accent : 'divider',
				bgcolor: active ? tone.soft : 'rgba(27, 58, 75, 0.03)',
				minWidth: 0,
				minHeight: compact ? matchHeight : { xs: 160, md: 200 },
				height: compact && matchHeight ? matchHeight : 'auto',
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				justifyContent: 'center',
				textAlign: 'center',
				gap: compact ? 0.5 : 0.75,
			}}
		>
			<Typography
				variant={compact ? 'body2' : 'subtitle2'}
				sx={{ fontWeight: 700, color: tone.accent }}
			>
				{compact ? t('addFronts') : t('dropFrontImages')}
			</Typography>
			<Typography variant="caption" color="text.secondary">
				{compact ? t('dropOrChooseFiles') : t('dropFrontHint')}
			</Typography>
			<Button
				variant="outlined"
				size="small"
				startIcon={<UploadFileOutlinedIcon />}
				onClick={() => inputRef.current?.click()}
			>
				{t('chooseFiles')}
			</Button>
			<input
				ref={inputRef}
				type="file"
				hidden
				multiple
				accept={CARD_IMAGE_ACCEPT}
				onChange={(event) => {
					if (event.target.files?.length) onFiles(event.target.files);
					event.target.value = '';
				}}
			/>
		</Box>
	);
};

export default CardFrontDropZone;
