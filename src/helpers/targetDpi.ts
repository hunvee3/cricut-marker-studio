export const TARGET_DPI_OPTIONS = [150, 300, 600] as const;
export type TargetDpi = (typeof TARGET_DPI_OPTIONS)[number]; // 150 | 300 | 600
export const DEFAULT_TARGET_DPI: TargetDpi = 300;

export function isTargetDpi(value: unknown): value is TargetDpi {
	return value === 150 || value === 300 || value === 600;
}

export function normalizeTargetDpi(value: unknown): TargetDpi {
	if (isTargetDpi(value)) return value;
	if (value === '150' || value === '300' || value === '600') {
		const parsed = Number(value);
		if (isTargetDpi(parsed)) return parsed;
	}
	return DEFAULT_TARGET_DPI;
}
