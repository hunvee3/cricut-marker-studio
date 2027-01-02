import { Dialog, type DialogProps, IconButton } from '@mui/material';
import {
	useEffect,
	useRef,
	useState,
	type PointerEvent as ReactPointerEvent,
} from 'react';
import { accents, cardSurfaceSx, type AccentTone } from '../../theme/accents';
import CloseIcon from '@mui/icons-material/Close';
import { useI18n } from '../../i18n/useI18n';

type AppDialogProps = DialogProps & {
	tone?: AccentTone;
	invisibleBackdrop?: boolean;
};

const KEEP_VISIBLE_PX = 56;

type Offset = { x: number; y: number };

type DragSession = {
	pointerId: number;
	startX: number;
	startY: number;
	originX: number;
	originY: number;
	paperLeft: number;
	paperTop: number;
	paperWidth: number;
};

const clamp = (value: number, min: number, max: number) =>
	Math.min(max, Math.max(min, value));

const clampOffset = (next: Offset, session: DragSession): Offset => {
	const left = session.paperLeft + (next.x - session.originX);
	const top = session.paperTop + (next.y - session.originY);
	const minLeft = KEEP_VISIBLE_PX - session.paperWidth;
	const maxLeft = window.innerWidth - KEEP_VISIBLE_PX;
	const minTop = 0;
	const maxTop = window.innerHeight - KEEP_VISIBLE_PX;
	return {
		x: session.originX + (clamp(left, minLeft, maxLeft) - session.paperLeft),
		y: session.originY + (clamp(top, minTop, maxTop) - session.paperTop),
	};
};

const mergeSx = (
	base: DialogProps['sx'],
	extra: DialogProps['sx']
): DialogProps['sx'] => {
	const extras = Array.isArray(extra) ? extra : extra ? [extra] : [];
	const bases = Array.isArray(base) ? base : base ? [base] : [];
	return [...bases, ...extras];
};

const invisibleBackdropSlot = (
	slotProps: DialogProps['slotProps']
): DialogProps['slotProps'] => {
	const backdrop = slotProps?.backdrop;
	if (typeof backdrop === 'function') {
		return {
			...slotProps,
			backdrop: (ownerState) => ({
				...backdrop(ownerState),
				invisible: true,
			}),
		};
	}
	return {
		...slotProps,
		backdrop: {
			...backdrop,
			invisible: true,
		},
	};
};

/**
 * Draggable window with a transparent backdrop for color sampling.
 * Default visible backdrop shows normally. Optional invisibleBackdrop prop keeps the existing transparent backdrop so color pickers can inspect/sample the canvas.
 * Clicking outside still closes through MUI's backdrop.
 */
const AppDialog = ({
	open,
	PaperProps,
	slotProps,
	children,
	tone = accents.main,
	invisibleBackdrop = false,
	onClose,
	...props
}: AppDialogProps) => {
	const { t } = useI18n();
	const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
	const offsetRef = useRef(offset);
	const dragRef = useRef<DragSession | null>(null);
	offsetRef.current = offset;

	useEffect(() => {
		if (!open) return;
		setOffset({ x: 0, y: 0 });
		dragRef.current = null;
	}, [open]);

	const handlePaperPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
		PaperProps?.onPointerDown?.(event);
		if (event.button !== 0 || event.defaultPrevented) return;
		const target = event.target;
		if (!(target instanceof Element)) return;
		if (!target.closest('.MuiDialogTitle-root')) return;
		if (target.closest('button, a, input, textarea, select')) return;

		const paper = event.currentTarget;
		const rect = paper.getBoundingClientRect();
		dragRef.current = {
			pointerId: event.pointerId,
			startX: event.clientX,
			startY: event.clientY,
			originX: offsetRef.current.x,
			originY: offsetRef.current.y,
			paperLeft: rect.left,
			paperTop: rect.top,
			paperWidth: rect.width,
		};
		paper.setPointerCapture(event.pointerId);
		event.preventDefault();
	};

	const handlePaperPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
		PaperProps?.onPointerMove?.(event);
		const session = dragRef.current;
		if (!session || session.pointerId !== event.pointerId) return;
		setOffset(
			clampOffset(
				{
					x: session.originX + (event.clientX - session.startX),
					y: session.originY + (event.clientY - session.startY),
				},
				session
			)
		);
	};

	const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
		const session = dragRef.current;
		if (!session || session.pointerId !== event.pointerId) return;
		dragRef.current = null;
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
	};

	return (
		<Dialog
			{...props}
			open={open}
			onClose={onClose}
			disableEnforceFocus
			slotProps={invisibleBackdrop ? invisibleBackdropSlot(slotProps) : slotProps}
			PaperProps={{
				...PaperProps,
				onPointerDown: handlePaperPointerDown,
				onPointerMove: handlePaperPointerMove,
				onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => {
					PaperProps?.onPointerUp?.(event);
					endDrag(event);
				},
				onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => {
					PaperProps?.onPointerCancel?.(event);
					endDrag(event);
				},
				sx: mergeSx(
					{
						position: 'relative',
						left: offset.x,
						top: offset.y,
						...cardSurfaceSx(tone),
						'& .MuiDialogTitle-root': {
							cursor: 'move',
							userSelect: 'none',
							touchAction: 'none',
							...(onClose ? { pr: 7 } : {}),
						},
					},
					PaperProps?.sx
				),
			}}
		>
			{onClose && (
				<IconButton
					type="button"
					aria-label={t('close')}
					onClick={(e) => onClose(e, 'escapeKeyDown')}
					sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1, color: 'text.secondary' }}
				>
					<CloseIcon />
				</IconButton>
			)}
			{children}
		</Dialog>
	);
};

export default AppDialog;
